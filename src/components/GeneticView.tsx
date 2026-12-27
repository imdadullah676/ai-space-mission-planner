import { useState } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Play, RefreshCw } from 'lucide-react';
import { runGeneticAlgorithm } from '../algorithms/geneticAlgorithm';
import { CELESTIAL_BODIES, getBodyById, SPACECRAFT_FLEET } from '../data/spaceCatalog';
import { GAConfig, GAResult, SelectionMethod } from '../types/mission';
import { ScientificNotice } from './ScientificNotice';

const INITIAL_GA_CONFIG: GAConfig = {
  populationSize: 64,
  generations: 50,
  mutationRate: 0.16,
  crossoverRate: 0.82,
  elitismCount: 3,
  selectionMethod: 'tournament',
  seed: 2026,
  originId: 'earth',
  destinationId: 'mars',
  spacecraftId: 'ares-cargo',
  objectives: {
    fuelWeight: 0.35,
    durationWeight: 0.25,
    costWeight: 0.2,
    routeWeight: 0.2,
  },
  availableFuelKg: 75000,
  maxBudgetMusd: 1200,
  maxDurationDays: 380,
  pathBaseCost: 14.5,
};

export function GeneticView() {
  const [config, setConfig] = useState<GAConfig>(INITIAL_GA_CONFIG);
  const [result, setResult] = useState<GAResult>(() => runGeneticAlgorithm(INITIAL_GA_CONFIG));
  const [showAllGenerations, setShowAllGenerations] = useState(false);

  const handleRun = (nextCfg?: GAConfig) => {
    const cfg = nextCfg ?? config;
    setResult(runGeneticAlgorithm(cfg));
  };

  const handleRandomSeed = () => {
    const nextSeed = Math.floor(Math.random() * 8999 + 1000);
    const nextCfg = { ...config, seed: nextSeed };
    setConfig(nextCfg);
    handleRun(nextCfg);
  };

  const best = result.bestIndividual;
  const waypointNames = best.genes.waypointIds.map((id) => getBodyById(id).name);
  const visibleHistory = showAllGenerations
    ? result.history
    : result.history.filter((_, idx) => idx === 0 || idx === result.history.length - 1 || idx % 5 === 0);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* Configuration Panel */}
        <div className="xl:col-span-4 rounded-xl border border-slate-800/90 bg-[#0b1224] p-5 space-y-4 text-xs">
          <div>
            <h2 className="font-display text-lg font-semibold text-slate-100">
              Genetic Algorithm Controls
            </h2>
            <p className="text-slate-400 mt-0.5">
              Configure evolutionary hyperparameters and multi-objective fitness weights.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <label className="space-y-1">
              <span className="text-slate-400">Origin</span>
              <select
                value={config.originId}
                onChange={(e) => setConfig({ ...config, originId: e.target.value })}
                className="w-full rounded-lg border border-slate-700 bg-[#080d1a] px-2.5 py-2 text-slate-100 outline-none focus:border-purple-500"
              >
                {CELESTIAL_BODIES.map((b) => (
                  <option key={b.id} value={b.id}>{b.name}</option>
                ))}
              </select>
            </label>
            <label className="space-y-1">
              <span className="text-slate-400">Destination</span>
              <select
                value={config.destinationId}
                onChange={(e) => setConfig({ ...config, destinationId: e.target.value })}
                className="w-full rounded-lg border border-slate-700 bg-[#080d1a] px-2.5 py-2 text-slate-100 outline-none focus:border-purple-500"
              >
                {CELESTIAL_BODIES.map((b) => (
                  <option key={b.id} value={b.id}>{b.name}</option>
                ))}
              </select>
            </label>
          </div>

          <label className="block space-y-1">
            <span className="text-slate-400">Spacecraft Platform</span>
            <select
              value={config.spacecraftId}
              onChange={(e) => setConfig({ ...config, spacecraftId: e.target.value })}
              className="w-full rounded-lg border border-slate-700 bg-[#080d1a] px-2.5 py-2 text-slate-100 outline-none focus:border-purple-500"
            >
              {SPACECRAFT_FLEET.filter((s) => s.available).map((s) => (
                <option key={s.id} value={s.id}>{s.name} ({s.propulsion})</option>
              ))}
            </select>
          </label>

          <div className="space-y-3 pt-2 border-t border-slate-800/80">
            <div>
              <div className="flex justify-between mb-1">
                <span className="text-slate-300">Population Size</span>
                <span className="font-mono tabular-nums text-purple-300">{config.populationSize}</span>
              </div>
              <input
                type="range"
                min={20}
                max={160}
                step={4}
                value={config.populationSize}
                onChange={(e) => setConfig({ ...config, populationSize: Number(e.target.value) })}
                className="space-slider purple w-full"
              />
            </div>

            <div>
              <div className="flex justify-between mb-1">
                <span className="text-slate-300">Generations</span>
                <span className="font-mono tabular-nums text-purple-300">{config.generations}</span>
              </div>
              <input
                type="range"
                min={10}
                max={120}
                step={5}
                value={config.generations}
                onChange={(e) => setConfig({ ...config, generations: Number(e.target.value) })}
                className="space-slider purple w-full"
              />
            </div>

            <div>
              <div className="flex justify-between mb-1">
                <span className="text-slate-300">Mutation Rate</span>
                <span className="font-mono tabular-nums text-purple-300">{Math.round(config.mutationRate * 100)}%</span>
              </div>
              <input
                type="range"
                min={0.02}
                max={0.5}
                step={0.02}
                value={config.mutationRate}
                onChange={(e) => setConfig({ ...config, mutationRate: Number(e.target.value) })}
                className="space-slider purple w-full"
              />
            </div>

            <div>
              <div className="flex justify-between mb-1">
                <span className="text-slate-300">Crossover Rate</span>
                <span className="font-mono tabular-nums text-purple-300">{Math.round(config.crossoverRate * 100)}%</span>
              </div>
              <input
                type="range"
                min={0.4}
                max={0.98}
                step={0.02}
                value={config.crossoverRate}
                onChange={(e) => setConfig({ ...config, crossoverRate: Number(e.target.value) })}
                className="space-slider purple w-full"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 pt-2 border-t border-slate-800/80">
            <label className="space-y-1">
              <span className="text-slate-400">Selection Method</span>
              <select
                value={config.selectionMethod}
                onChange={(e) => setConfig({ ...config, selectionMethod: e.target.value as SelectionMethod })}
                className="w-full rounded-lg border border-slate-700 bg-[#080d1a] px-2.5 py-2 text-slate-100 outline-none focus:border-purple-500"
              >
                <option value="tournament">Tournament (k=4)</option>
                <option value="roulette">Roulette Wheel</option>
                <option value="rank">Rank-Based</option>
              </select>
            </label>

            <label className="space-y-1">
              <span className="text-slate-400">Random Seed</span>
              <div className="flex gap-1.5">
                <input
                  type="number"
                  value={config.seed}
                  onChange={(e) => setConfig({ ...config, seed: Number(e.target.value) || 1 })}
                  className="w-full rounded-lg border border-slate-700 bg-[#080d1a] px-2 py-2 font-mono tabular-nums text-slate-100 outline-none focus:border-purple-500"
                />
                <button
                  type="button"
                  onClick={handleRandomSeed}
                  title="Generate new random seed"
                  className="rounded-lg border border-slate-700 bg-slate-800 px-2 text-slate-300 hover:text-white cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                </button>
              </div>
            </label>
          </div>

          {/* Objective Weights */}
          <div className="pt-2 border-t border-slate-800/80 space-y-2">
            <div className="font-medium text-slate-200">Fitness Function Objective Weights</div>
            <div className="grid grid-cols-2 gap-2.5">
              {(
                [
                  ['fuelWeight', 'Minimize Fuel'],
                  ['durationWeight', 'Minimize Duration'],
                  ['costWeight', 'Minimize Cost'],
                  ['routeWeight', 'Optimize Route'],
                ] as const
              ).map(([key, label]) => (
                <label key={key} className="space-y-1">
                  <div className="flex justify-between text-[11px]">
                    <span className="text-slate-400">{label}</span>
                    <span className="font-mono tabular-nums text-slate-200">{config.objectives[key].toFixed(2)}</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={config.objectives[key]}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        objectives: { ...config.objectives, [key]: Number(e.target.value) },
                      })
                    }
                    className="space-slider w-full"
                  />
                </label>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={() => handleRun()}
            className="w-full flex items-center justify-center gap-2 rounded-lg bg-purple-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-purple-500 transition-colors cursor-pointer"
          >
            <Play className="w-3.5 h-3.5" />
            Run Genetic Optimization
          </button>
        </div>

        {/* Results & Graphs */}
        <div className="xl:col-span-8 space-y-5">
          {/* Best Solution Summary Strip */}
          <div className="rounded-xl border border-slate-800/90 bg-[#0b1224] p-5">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
              <div>
                <h3 className="font-display text-base font-semibold text-slate-100">
                  Best Evolved Mission Solution
                </h3>
                <p className="text-xs text-slate-400">
                  Converged at generation {result.convergenceGeneration} · {result.evaluationsCount.toLocaleString()} fitness evaluations · {result.executionTimeMs} ms
                </p>
              </div>
              <span className={`text-xs font-medium ${best.metrics.feasible ? 'text-emerald-400' : 'text-amber-400'}`}>
                {best.metrics.feasible ? 'Within Limits' : 'Penalty Applied (Exceeds Limit)'}
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pb-4 border-b border-slate-800/80">
              <div>
                <div className="text-[11px] text-slate-400">Best Fitness</div>
                <div className="font-mono tabular-nums text-xl font-semibold text-purple-300 mt-0.5">
                  {best.fitness}
                </div>
                <div className="text-[11px] text-emerald-400 font-mono">+{result.improvementPct}% vs Gen 0</div>
              </div>
              <div>
                <div className="text-[11px] text-slate-400">Estimated Fuel</div>
                <div className="font-mono tabular-nums text-xl font-semibold text-slate-100 mt-0.5">
                  {best.metrics.fuelConsumptionKg.toLocaleString()} <span className="text-xs text-slate-400">kg</span>
                </div>
                <div className="text-[11px] text-slate-400">Reserve {Math.round(best.genes.fuelMarginPct * 100)}%</div>
              </div>
              <div>
                <div className="text-[11px] text-slate-400">Duration</div>
                <div className="font-mono tabular-nums text-xl font-semibold text-slate-100 mt-0.5">
                  {best.metrics.durationDays} <span className="text-xs text-slate-400">days</span>
                </div>
                <div className="text-[11px] text-slate-400">Throttle {best.genes.cruiseThrottle}×</div>
              </div>
              <div>
                <div className="text-[11px] text-slate-400">Estimated Cost</div>
                <div className="font-mono tabular-nums text-xl font-semibold text-cyan-300 mt-0.5">
                  ${best.metrics.estimatedCostMusd}M
                </div>
                <div className="text-[11px] text-slate-400">Score {best.metrics.optimizationScore}/100</div>
              </div>
            </div>

            <div className="pt-3 flex flex-wrap gap-x-6 gap-y-2 text-xs text-slate-300">
              <span>
                Route:{' '}
                <strong className="text-slate-100">
                  {getBodyById(result.config.originId).name}
                  {waypointNames.length > 0 ? ` → ${waypointNames.join(' → ')}` : ''}
                  {` → ${getBodyById(result.config.destinationId).name}`}
                </strong>
              </span>
              <span>
                Transfer Profile:{' '}
                <strong className="font-mono text-slate-100">
                  {best.genes.trajectoryCurve < 0.35 ? 'Hohmann-like (Eco)' : best.genes.trajectoryCurve > 0.68 ? 'High-Energy Fast' : 'Balanced Curve'}
                </strong>
              </span>
              <span>
                Launch Offset:{' '}
                <strong className="font-mono text-slate-100">+{best.genes.launchWindowOffsetDays} days</strong>
              </span>
            </div>
          </div>

          {/* Fitness Convergence Graph */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <div className="rounded-xl border border-slate-800/90 bg-[#0b1224] p-5">
              <h3 className="font-display text-sm font-semibold text-slate-100 mb-3">
                Fitness Improvement Over Generations
              </h3>
              <div className="h-60 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={result.history} margin={{ top: 8, right: 8, left: -14, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                    <XAxis dataKey="generation" tick={{ fill: '#94a3b8', fontSize: 10 }} />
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
                    <Area
                      type="monotone"
                      dataKey="bestFitness"
                      name="Best Fitness"
                      stroke="#a855f7"
                      fill="#a855f7"
                      fillOpacity={0.18}
                      strokeWidth={2}
                    />
                    <Area
                      type="monotone"
                      dataKey="avgFitness"
                      name="Average Fitness"
                      stroke="#22d3ee"
                      fill="#22d3ee"
                      fillOpacity={0.08}
                      strokeWidth={1.6}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="rounded-xl border border-slate-800/90 bg-[#0b1224] p-5">
              <h3 className="font-display text-sm font-semibold text-slate-100 mb-3">
                Fuel &amp; Duration Convergence
              </h3>
              <div className="h-60 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={result.history} margin={{ top: 8, right: 8, left: -10, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                    <XAxis dataKey="generation" tick={{ fill: '#94a3b8', fontSize: 10 }} />
                    <YAxis yAxisId="left" tick={{ fill: '#94a3b8', fontSize: 10 }} />
                    <YAxis yAxisId="right" orientation="right" tick={{ fill: '#94a3b8', fontSize: 10 }} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#090e1c',
                        borderColor: '#334155',
                        borderRadius: '8px',
                        fontSize: '12px',
                      }}
                    />
                    <Legend wrapperStyle={{ fontSize: '11px' }} />
                    <Line
                      yAxisId="left"
                      type="monotone"
                      dataKey="bestFuelKg"
                      name="Best Fuel (kg)"
                      stroke="#22d3ee"
                      dot={false}
                      strokeWidth={2}
                    />
                    <Line
                      yAxisId="right"
                      type="monotone"
                      dataKey="bestDurationDays"
                      name="Duration (days)"
                      stroke="#f59e0b"
                      dot={false}
                      strokeWidth={2}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Generation-by-Generation Table */}
          <div className="rounded-xl border border-slate-800/90 bg-[#0b1224] p-5">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <div>
                <h3 className="font-display text-sm font-semibold text-slate-100">
                  Generation-by-Generation Results
                </h3>
                <p className="text-[11px] text-slate-400">
                  Seed {result.config.seed} ensures exact reproducibility across evaluation runs.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowAllGenerations((v) => !v)}
                className="text-xs font-medium text-cyan-400 hover:text-cyan-300 cursor-pointer"
              >
                {showAllGenerations ? 'Show Sampled (Every 5)' : `Show All (${result.history.length})`}
              </button>
            </div>
            <div className="overflow-x-auto max-h-72">
              <table className="w-full text-xs text-left">
                <thead className="sticky top-0 bg-[#0b1224] border-b border-slate-800 text-slate-400">
                  <tr>
                    <th className="py-2 pr-3 font-medium">Gen</th>
                    <th className="py-2 px-2 font-medium text-right">Best Fit</th>
                    <th className="py-2 px-2 font-medium text-right">Avg Fit</th>
                    <th className="py-2 px-2 font-medium text-right">Diversity</th>
                    <th className="py-2 px-2 font-medium text-right">Fuel (kg)</th>
                    <th className="py-2 px-2 font-medium text-right">Duration</th>
                    <th className="py-2 pl-2 font-medium text-right">Cost ($M)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70 font-mono tabular-nums">
                  {visibleHistory.map((row) => (
                    <tr key={row.generation} className="hover:bg-slate-800/40">
                      <td className="py-2 pr-3 text-slate-300">{row.generation}</td>
                      <td className="py-2 px-2 text-right text-purple-300 font-medium">{row.bestFitness}</td>
                      <td className="py-2 px-2 text-right text-cyan-300">{row.avgFitness}</td>
                      <td className="py-2 px-2 text-right text-slate-400">{row.diversity}</td>
                      <td className="py-2 px-2 text-right text-slate-200">{row.bestFuelKg.toLocaleString()}</td>
                      <td className="py-2 px-2 text-right text-slate-200">{row.bestDurationDays} d</td>
                      <td className="py-2 pl-2 text-right text-slate-200">${row.bestCostMusd}M</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>

      <ScientificNotice compact />
    </div>
  );
}
