import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Play, RotateCcw, Trash2 } from 'lucide-react';
import { compareAStarAndDijkstra } from '../algorithms/astar';
import { CELESTIAL_BODIES, createDefaultGrid, getBodyById } from '../data/spaceCatalog';
import { CellType, GridConfig, HeuristicType, PathComparisonResult } from '../types/mission';
import { ScientificNotice } from './ScientificNotice';

interface AStarViewProps {
  initialOriginId?: string;
  initialDestId?: string;
}

const BRUSH_OPTIONS: { id: CellType; label: string; swatch: string; desc: string }[] = [
  { id: 'obstacle', label: 'Asteroid', swatch: 'bg-slate-500', desc: 'Impassable barrier' },
  { id: 'nebula', label: 'Nebula', swatch: 'bg-purple-500/80', desc: 'High drag cost' },
  { id: 'gravity-well', label: 'Gravity Well', swatch: 'bg-amber-500/80', desc: 'Orbital penalty' },
  { id: 'radiation', label: 'Radiation', swatch: 'bg-rose-500/80', desc: 'Shielding penalty' },
  { id: 'empty', label: 'Clear Space', swatch: 'bg-[#0c1428] border border-slate-700', desc: 'Erase cell' },
];

export function AStarView({ initialOriginId = 'earth', initialDestId = 'mars' }: AStarViewProps) {
  const [originId, setOriginId] = useState(initialOriginId);
  const [destId, setDestId] = useState(initialDestId);
  const [grid, setGrid] = useState<GridConfig>(() => createDefaultGrid(initialOriginId, initialDestId));
  const [brush, setBrush] = useState<CellType>('obstacle');
  const [isPainting, setIsPainting] = useState(false);
  const [viewMode, setViewMode] = useState<'astar' | 'dijkstra'>('astar');
  const [comparison, setComparison] = useState<PathComparisonResult>(() =>
    compareAStarAndDijkstra(createDefaultGrid(initialOriginId, initialDestId))
  );
  const [animStep, setAnimStep] = useState<number>(Infinity);
  const timerRef = useRef<number | null>(null);

  const stopAnim = () => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
  };

  useEffect(() => () => stopAnim(), []);

  const runSearch = (cfg: GridConfig, animate = true) => {
    stopAnim();
    const res = compareAStarAndDijkstra(cfg);
    setComparison(res);
    const activeExploredLen =
      viewMode === 'astar' ? res.astar.exploredOrder.length : res.dijkstra.exploredOrder.length;
    if (animate && activeExploredLen > 0) {
      setAnimStep(0);
      let step = 0;
      const stride = Math.max(1, Math.ceil(activeExploredLen / 55));
      timerRef.current = window.setInterval(() => {
        step += stride;
        if (step >= activeExploredLen) {
          setAnimStep(Infinity);
          stopAnim();
        } else {
          setAnimStep(step);
        }
      }, 22);
    } else {
      setAnimStep(Infinity);
    }
  };

  const handleChangeEndpoints = (newOrigin: string, newDest: string) => {
    setOriginId(newOrigin);
    setDestId(newDest);
    const originBody = getBodyById(newOrigin);
    const destBody = getBodyById(newDest);
    setGrid((prev) => {
      const nextCells = prev.cells.map((row) => [...row]);
      nextCells[originBody.gridCoord.y][originBody.gridCoord.x] = 'empty';
      nextCells[destBody.gridCoord.y][destBody.gridCoord.x] = 'empty';
      const next = {
        ...prev,
        start: { ...originBody.gridCoord },
        goal: { ...destBody.gridCoord },
        cells: nextCells,
      };
      runSearch(next, false);
      return next;
    });
  };

  const paintCell = (x: number, y: number) => {
    if ((x === grid.start.x && y === grid.start.y) || (x === grid.goal.x && y === grid.goal.y)) {
      return;
    }
    setGrid((prev) => {
      if (prev.cells[y][x] === brush) return prev;
      const nextCells = prev.cells.map((r, ri) => (ri === y ? r.map((c, ci) => (ci === x ? brush : c)) : r));
      return { ...prev, cells: nextCells };
    });
  };

  const handleClearObstacles = () => {
    stopAnim();
    setGrid((prev) => {
      const cells = Array.from({ length: prev.rows }, () =>
        Array.from({ length: prev.cols }, () => 'empty' as CellType)
      );
      const next = { ...prev, cells };
      runSearch(next, false);
      return next;
    });
  };

  const handleResetPreset = () => {
    stopAnim();
    const fresh = createDefaultGrid(originId, destId);
    setGrid(fresh);
    runSearch(fresh, false);
  };

  const activeResult = viewMode === 'astar' ? comparison.astar : comparison.dijkstra;

  // Build fast lookup sets for rendering grid states
  const exploredSet = useMemo(() => {
    const set = new Set<string>();
    const limit = Math.min(activeResult.exploredOrder.length, animStep);
    for (let i = 0; i < limit; i++) {
      const p = activeResult.exploredOrder[i];
      set.add(`${p.x},${p.y}`);
    }
    return set;
  }, [activeResult.exploredOrder, animStep]);

  const showPath = animStep >= activeResult.exploredOrder.length;
  const pathSet = useMemo(() => {
    const set = new Set<string>();
    if (!showPath) return set;
    for (const p of activeResult.path) {
      set.add(`${p.x},${p.y}`);
    }
    return set;
  }, [activeResult.path, showPath]);

  const planetLabels = useMemo(() => {
    const map = new Map<string, string>();
    for (const b of CELESTIAL_BODIES) {
      map.set(`${b.gridCoord.x},${b.gridCoord.y}`, b.name.slice(0, 3));
    }
    return map;
  }, []);

  const compareChartData = [
    {
      metric: 'Nodes Explored',
      AStar: comparison.astar.nodesExplored,
      Dijkstra: comparison.dijkstra.nodesExplored,
    },
    {
      metric: 'Peak Frontier',
      AStar: comparison.astar.frontierPeak,
      Dijkstra: comparison.dijkstra.frontierPeak,
    },
    {
      metric: 'Path Cost',
      AStar: comparison.astar.found ? comparison.astar.totalCost : 0,
      Dijkstra: comparison.dijkstra.found ? comparison.dijkstra.totalCost : 0,
    },
  ];

  return (
    <div
      className="space-y-6"
      onMouseUp={() => setIsPainting(false)}
      onMouseLeave={() => setIsPainting(false)}
    >
      {/* Top Controls Bar */}
      <div className="rounded-xl border border-slate-800/90 bg-[#0b1224] p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="font-display text-lg font-semibold text-slate-100">
              A* Search vs Dijkstra Pathfinding Grid
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Click or drag on the 24×16 grid to paint obstacles and weighted hazard zones, then run both algorithms.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => runSearch(grid, true)}
              className="flex items-center gap-1.5 rounded-lg bg-cyan-500 px-3.5 py-2 text-xs font-semibold text-slate-950 hover:bg-cyan-400 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Play className="w-3.5 h-3.5" />
              Run &amp; Animate Search
            </button>
            <button
              type="button"
              onClick={handleResetPreset}
              className="flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800/70 px-3 py-2 text-xs font-medium text-slate-200 hover:bg-slate-700 transition-colors cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Preset Hazards
            </button>
            <button
              type="button"
              onClick={handleClearObstacles}
              className="flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800/40 px-3 py-2 text-xs font-medium text-slate-300 hover:text-slate-100 hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Clear Grid
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-3 pt-2 border-t border-slate-800/80 text-xs">
          <label className="space-y-1">
            <span className="text-slate-400">Starting Planet</span>
            <select
              value={originId}
              onChange={(e) => handleChangeEndpoints(e.target.value, destId)}
              className="w-full rounded-lg border border-slate-700 bg-[#080d1a] px-2.5 py-2 text-slate-100 focus:border-cyan-500 outline-none"
            >
              {CELESTIAL_BODIES.map((b) => (
                <option key={b.id} value={b.id}>{b.name} ({b.gridCoord.x},{b.gridCoord.y})</option>
              ))}
            </select>
          </label>

          <label className="space-y-1">
            <span className="text-slate-400">Destination Planet</span>
            <select
              value={destId}
              onChange={(e) => handleChangeEndpoints(originId, e.target.value)}
              className="w-full rounded-lg border border-slate-700 bg-[#080d1a] px-2.5 py-2 text-slate-100 focus:border-cyan-500 outline-none"
            >
              {CELESTIAL_BODIES.map((b) => (
                <option key={b.id} value={b.id}>{b.name} ({b.gridCoord.x},{b.gridCoord.y})</option>
              ))}
            </select>
          </label>

          <label className="space-y-1">
            <span className="text-slate-400">A* Heuristic Function</span>
            <select
              value={grid.heuristic}
              onChange={(e) => {
                const h = e.target.value as HeuristicType;
                const next = { ...grid, heuristic: h };
                setGrid(next);
                runSearch(next, false);
              }}
              className="w-full rounded-lg border border-slate-700 bg-[#080d1a] px-2.5 py-2 text-slate-100 focus:border-cyan-500 outline-none"
            >
              <option value="octile">Octile (Admissible 8-way)</option>
              <option value="euclidean">Euclidean (Straight-line)</option>
              <option value="manhattan">Manhattan (4-way grid)</option>
            </select>
          </label>

          <label className="space-y-1">
            <span className="text-slate-400">Movement Cost (Base)</span>
            <div className="flex items-center gap-2">
              <input
                type="number"
                min={0.5}
                max={5}
                step={0.5}
                value={grid.cardinalCost}
                onChange={(e) => {
                  const val = Math.max(0.5, Math.min(5, Number(e.target.value) || 1));
                  const next = {
                    ...grid,
                    cardinalCost: val,
                    diagonalCost: Number((val * Math.SQRT2).toFixed(3)),
                  };
                  setGrid(next);
                  runSearch(next, false);
                }}
                className="w-full rounded-lg border border-slate-700 bg-[#080d1a] px-2.5 py-2 font-mono tabular-nums text-slate-100 focus:border-cyan-500 outline-none"
              />
            </div>
          </label>

          <div className="space-y-1">
            <span className="text-slate-400 block">Movement &amp; Overlay</span>
            <div className="flex gap-1.5">
              <button
                type="button"
                onClick={() => {
                  const next = { ...grid, allowDiagonal: !grid.allowDiagonal };
                  setGrid(next);
                  runSearch(next, false);
                }}
                className="flex-1 rounded-lg border border-slate-700 bg-[#080d1a] px-2 py-2 text-[11px] font-medium text-slate-200 hover:bg-slate-800 cursor-pointer whitespace-nowrap"
              >
                {grid.allowDiagonal ? '8-Way' : '4-Way'}
              </button>
              <button
                type="button"
                onClick={() => setViewMode((m) => (m === 'astar' ? 'dijkstra' : 'astar'))}
                className={`flex-1 rounded-lg border px-2 py-2 text-[11px] font-medium cursor-pointer whitespace-nowrap ${
                  viewMode === 'astar'
                    ? 'border-cyan-500/40 bg-cyan-500/15 text-cyan-300'
                    : 'border-purple-500/40 bg-purple-500/15 text-purple-300'
                }`}
              >
                View: {viewMode === 'astar' ? 'A*' : 'Dijkstra'}
              </button>
            </div>
          </div>
        </div>

        {/* Paint Brush Selector */}
        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-800/80">
          <span className="text-xs text-slate-400 mr-1">Paint Tool:</span>
          {BRUSH_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setBrush(opt.id)}
              className={`flex items-center gap-2 rounded-lg border px-2.5 py-1.5 text-xs transition-colors cursor-pointer whitespace-nowrap ${
                brush === opt.id
                  ? 'border-cyan-500/50 bg-cyan-500/12 text-slate-100'
                  : 'border-slate-800 bg-[#080d1a] text-slate-400 hover:text-slate-200'
              }`}
              title={opt.desc}
            >
              <span className={`w-3 h-3 rounded-sm ${opt.swatch}`} />
              <span>{opt.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Interactive Grid + Comparison Sidebar */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        <div className="xl:col-span-8 rounded-xl border border-slate-800/90 bg-[#0b1224] p-4 overflow-x-auto">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3 text-xs">
            <div className="text-slate-300">
              Showing <span className="font-semibold text-slate-100">{viewMode === 'astar' ? 'A* Search' : "Dijkstra's Algorithm"}</span>
              {' '}· {activeResult.found ? `Optimal path cost ${activeResult.totalCost}` : 'No valid path exists — clear an obstacle'}
            </div>
            <div className="flex items-center gap-3 text-[11px] text-slate-400">
              <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-sm bg-emerald-500 inline-block" /> Start</span>
              <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-sm bg-rose-500 inline-block" /> Goal</span>
              <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-sm bg-cyan-500/35 inline-block" /> Explored</span>
              <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-sm bg-cyan-400 inline-block" /> Path</span>
            </div>
          </div>

          <div
            className="grid gap-[2px] select-none min-w-[560px]"
            style={{ gridTemplateColumns: `repeat(${grid.cols}, minmax(0, 1fr))` }}
          >
            {grid.cells.map((row, y) =>
              row.map((cell, x) => {
                const key = `${x},${y}`;
                const isStart = x === grid.start.x && y === grid.start.y;
                const isGoal = x === grid.goal.x && y === grid.goal.y;
                const isPath = pathSet.has(key);
                const isExplored = exploredSet.has(key);
                const planetTag = planetLabels.get(key);

                let bg = 'bg-[#081022] hover:bg-[#11203f]';
                if (cell === 'obstacle') bg = 'bg-slate-600/90';
                else if (cell === 'nebula') bg = 'bg-purple-900/75';
                else if (cell === 'gravity-well') bg = 'bg-amber-900/70';
                else if (cell === 'radiation') bg = 'bg-rose-950/85';

                if (isExplored && !isPath && !isStart && !isGoal) {
                  bg = viewMode === 'astar' ? 'bg-cyan-500/30' : 'bg-purple-500/30';
                }
                if (isPath && !isStart && !isGoal) {
                  bg = viewMode === 'astar' ? 'bg-cyan-400' : 'bg-purple-400';
                }
                if (isStart) bg = 'bg-emerald-500 text-slate-950 font-bold';
                if (isGoal) bg = 'bg-rose-500 text-white font-bold';

                return (
                  <button
                    key={key}
                    type="button"
                    aria-label={`Grid cell ${x}, ${y} ${cell}`}
                    onMouseDown={() => {
                      setIsPainting(true);
                      paintCell(x, y);
                    }}
                    onMouseEnter={() => {
                      if (isPainting) paintCell(x, y);
                    }}
                    className={`aspect-square rounded-[3px] text-[8px] font-mono leading-none flex items-center justify-center transition-colors cursor-crosshair ${bg}`}
                  >
                    {isStart ? 'S' : isGoal ? 'G' : planetTag ? (
                      <span className={isPath ? 'text-slate-950 font-bold' : 'text-slate-300/70'}>
                        {planetTag}
                      </span>
                    ) : null}
                  </button>
                );
              })
            )}
          </div>

          <div className="mt-3 text-[11px] text-slate-400 flex flex-wrap gap-x-4 gap-y-1">
            <span>Empty: <strong className="font-mono text-slate-200">{grid.cardinalCost}×</strong></span>
            <span>Nebula: <strong className="font-mono text-purple-300">{grid.nebulaCost}×</strong></span>
            <span>Gravity Well: <strong className="font-mono text-amber-300">{grid.gravityCost}×</strong></span>
            <span>Radiation: <strong className="font-mono text-rose-300">{grid.radiationCost}×</strong></span>
          </div>
        </div>

        {/* Comparison Metrics & Chart */}
        <div className="xl:col-span-4 space-y-4">
          <div className="rounded-xl border border-slate-800/90 bg-[#0b1224] p-4 space-y-3">
            <h3 className="font-display text-sm font-semibold text-slate-100">
              Algorithm Comparison Metrics
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="border-b border-slate-800 text-slate-400">
                  <tr>
                    <th className="py-2 text-left font-medium">Metric</th>
                    <th className="py-2 text-right font-medium text-cyan-400">A*</th>
                    <th className="py-2 text-right font-medium text-purple-400">Dijkstra</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70 font-mono tabular-nums">
                  <tr>
                    <td className="py-2 font-sans text-slate-300">Path Cost</td>
                    <td className="py-2 text-right text-slate-100">{comparison.astar.found ? comparison.astar.totalCost : '—'}</td>
                    <td className="py-2 text-right text-slate-100">{comparison.dijkstra.found ? comparison.dijkstra.totalCost : '—'}</td>
                  </tr>
                  <tr>
                    <td className="py-2 font-sans text-slate-300">Nodes Explored</td>
                    <td className="py-2 text-right text-cyan-300">{comparison.astar.nodesExplored}</td>
                    <td className="py-2 text-right text-purple-300">{comparison.dijkstra.nodesExplored}</td>
                  </tr>
                  <tr>
                    <td className="py-2 font-sans text-slate-300">Peak Frontier</td>
                    <td className="py-2 text-right text-slate-200">{comparison.astar.frontierPeak}</td>
                    <td className="py-2 text-right text-slate-200">{comparison.dijkstra.frontierPeak}</td>
                  </tr>
                  <tr>
                    <td className="py-2 font-sans text-slate-300">Path Length (cells)</td>
                    <td className="py-2 text-right text-slate-200">{comparison.astar.pathLength}</td>
                    <td className="py-2 text-right text-slate-200">{comparison.dijkstra.pathLength}</td>
                  </tr>
                  <tr>
                    <td className="py-2 font-sans text-slate-300">Execution Time</td>
                    <td className="py-2 text-right text-slate-200">{comparison.astar.executionTimeMs} ms</td>
                    <td className="py-2 text-right text-slate-200">{comparison.dijkstra.executionTimeMs} ms</td>
                  </tr>
                  <tr>
                    <td className="py-2 font-sans text-slate-300">Fuel Estimate</td>
                    <td className="py-2 text-right text-slate-200">{comparison.astar.fuelEstimateKg.toLocaleString()} kg</td>
                    <td className="py-2 text-right text-slate-200">{comparison.dijkstra.fuelEstimateKg.toLocaleString()} kg</td>
                  </tr>
                </tbody>
              </table>
            </div>
            <div className="pt-2 border-t border-slate-800/80 text-xs text-slate-300">
              A* explored <span className="font-mono font-semibold text-emerald-400">{comparison.nodesSavedPct}% fewer nodes</span> ({comparison.nodesSaved} saved) while guaranteeing the same optimal cost.
            </div>
          </div>

          <div className="rounded-xl border border-slate-800/90 bg-[#0b1224] p-4">
            <h3 className="font-display text-sm font-semibold text-slate-100 mb-3">
              Search Effort Comparison
            </h3>
            <div className="h-52 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={compareChartData} margin={{ top: 4, right: 8, left: -16, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                  <XAxis dataKey="metric" tick={{ fill: '#94a3b8', fontSize: 10 }} />
                  <YAxis tick={{ fill: '#94a3b8', fontSize: 10 }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#090e1c',
                      borderColor: '#334155',
                      borderRadius: '8px',
                      fontSize: '12px',
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: '11px' }} />
                  <Bar dataKey="AStar" name="A* Search" fill="#22d3ee" radius={[3, 3, 0, 0]} />
                  <Bar dataKey="Dijkstra" name="Dijkstra" fill="#a855f7" radius={[3, 3, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </div>

      <ScientificNotice compact />
    </div>
  );
}
