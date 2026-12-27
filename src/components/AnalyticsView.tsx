import { useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Download } from 'lucide-react';
import {
  CELESTIAL_BODIES,
  estimateInterplanetaryDistance,
  getBodyById,
  getSpacecraftById,
  SPACECRAFT_FLEET,
} from '../data/spaceCatalog';
import { MissionRecord } from '../types/mission';
import { exportMissionsCSV } from '../utils/exportUtils';
import { ScientificNotice } from './ScientificNotice';

interface AnalyticsViewProps {
  missions: MissionRecord[];
  activeMission: MissionRecord;
  onSelectMission: (mission: MissionRecord) => void;
}

export function AnalyticsView({
  missions,
  activeMission,
  onSelectMission,
}: AnalyticsViewProps) {
  const [estOrigin, setEstOrigin] = useState('earth');
  const [estDest, setEstDest] = useState('mars');
  const [estPayloadKg, setEstPayloadKg] = useState(4000);
  const [estReservePct, setEstReservePct] = useState(15);
  const [propellantPricePerKg, setPropellantPricePerKg] = useState(2200); // USD/kg simulated

  const searchStatsData = missions.map((m) => ({
    name: m.name.split(' ').slice(0, 2).join(' '),
    AStarNodes: m.astar.nodesExplored,
    DijkstraNodes: m.dijkstra.nodesExplored,
    nodesSaved: Math.max(0, m.dijkstra.nodesExplored - m.astar.nodesExplored),
  }));

  const execTimeData = missions.map((m) => ({
    name: m.name.split(' ').slice(0, 2).join(' '),
    AStarMs: m.astar.executionTimeMs,
    DijkstraMs: m.dijkstra.executionTimeMs,
    GAMs: m.ga.executionTimeMs,
    CSPMs: m.csp.executionTimeMs,
  }));

  const fuelDurationData = missions.map((m) => ({
    name: m.name.split(' ').slice(0, 2).join(' '),
    fuelTons: Number((m.estimatedFuelKg / 1000).toFixed(1)),
    durationDays: m.estimatedDurationDays,
    costMusd: m.estimatedCostMusd,
  }));

  // Real stacked cost composition per mission matching GA pricing formula
  const costBreakdownData = missions.map((m) => {
    const craft = getSpacecraftById(m.spacecraftId);
    const launch = craft.launchCostMusd;
    const propellant = Number((m.estimatedFuelKg * 0.0022).toFixed(1));
    const operations = Number((m.estimatedDurationDays * craft.dailyOpsCostMusd).toFixed(1));
    const tracking = m.ga.bestIndividual.genes.waypointIds.length * 24;
    return {
      name: m.name.split(' ').slice(0, 2).join(' '),
      launch,
      propellant,
      operations,
      tracking,
    };
  });

  // Interactive What-If Fleet Fuel & Cost Estimator
  const estDist = Math.max(0.384, estimateInterplanetaryDistance(estOrigin, estDest));
  const estOriginBody = getBodyById(estOrigin);
  const estDestBody = getBodyById(estDest);
  const baseDeltaV = Math.max(2.4, Math.abs(estDestBody.baseDeltaVKms - estOriginBody.baseDeltaVKms) + 3.2);

  const fleetEstimates = SPACECRAFT_FLEET.filter((s) => s.available).map((craft) => {
    const payloadFactor = 0.88 + (estPayloadKg / Math.max(1000, craft.payloadCapacityKg)) * 0.28;
    const rawFuel = (baseDeltaV * 1650 + estDist * 22.5) * (1 / craft.fuelEfficiency) * payloadFactor;
    const totalFuelKg = Math.round(rawFuel * (1 + estReservePct / 100));
    const estDays = Number((Math.pow(estDist + 4, 0.72) * 3.15 / craft.cruiseSpeedIndex).toFixed(1));
    const propellantCostMusd = Number(((totalFuelKg * propellantPricePerKg) / 1_000_000).toFixed(1));
    const opsCostMusd = Number((estDays * craft.dailyOpsCostMusd).toFixed(1));
    const totalCostMusd = Number((craft.launchCostMusd + propellantCostMusd + opsCostMusd).toFixed(1));
    const withinCapacity = totalFuelKg <= craft.maxFuelKg && estPayloadKg <= craft.payloadCapacityKg && estDist <= craft.maxRangeMkm;
    return {
      id: craft.id,
      name: craft.name.split(' ').slice(0, 2).join(' '),
      fullName: craft.name,
      fuelTons: Number((totalFuelKg / 1000).toFixed(1)),
      totalFuelKg,
      estDays,
      launchMusd: craft.launchCostMusd,
      propellantMusd: propellantCostMusd,
      opsMusd: opsCostMusd,
      totalCostMusd,
      withinCapacity,
    };
  });

  const avgNodesSavedPct =
    missions.length > 0
      ? (
          missions.reduce((sum, m) => {
            const d = m.dijkstra.nodesExplored;
            const a = m.astar.nodesExplored;
            return sum + (d > 0 ? ((d - a) / d) * 100 : 0);
          }, 0) / missions.length
        ).toFixed(1)
      : '0.0';

  const avgGaGain =
    missions.length > 0
      ? (missions.reduce((sum, m) => sum + m.ga.improvementPct, 0) / missions.length).toFixed(1)
      : '0.0';

  const feasibleRate =
    missions.length > 0
      ? ((missions.filter((m) => m.csp.feasible).length / missions.length) * 100).toFixed(0)
      : '0';

  const totalPruned = missions.reduce((sum, m) => sum + m.csp.domainsPruned, 0);

  return (
    <div className="space-y-6">
      {/* Header + CSV Download */}
      <div className="rounded-xl border border-slate-800/90 bg-[#0b1224] p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-lg font-semibold text-slate-100">
            Data Science Analytics &amp; Benchmarks
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Live visualizations aggregated directly from executed A*, Dijkstra, Genetic Algorithm, and CSP runs.
          </p>
        </div>
        <button
          type="button"
          onClick={() => exportMissionsCSV(missions)}
          className="flex items-center gap-2 rounded-lg bg-cyan-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-cyan-400 transition-colors cursor-pointer whitespace-nowrap"
        >
          <Download className="w-3.5 h-3.5" />
          Download CSV Dataset ({missions.length} rows)
        </button>
      </div>

      {/* Summary Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="rounded-xl border border-slate-800/90 bg-[#0b1224] px-4 py-3.5">
          <div className="text-[11px] text-slate-400">Avg Search Nodes Saved (A* vs Dijkstra)</div>
          <div className="font-mono tabular-nums text-2xl font-semibold text-cyan-300 mt-1">
            {avgNodesSavedPct}%
          </div>
        </div>
        <div className="rounded-xl border border-slate-800/90 bg-[#0b1224] px-4 py-3.5">
          <div className="text-[11px] text-slate-400">Avg GA Fitness Improvement</div>
          <div className="font-mono tabular-nums text-2xl font-semibold text-purple-300 mt-1">
            +{avgGaGain}%
          </div>
        </div>
        <div className="rounded-xl border border-slate-800/90 bg-[#0b1224] px-4 py-3.5">
          <div className="text-[11px] text-slate-400">CSP Feasibility Rate</div>
          <div className="font-mono tabular-nums text-2xl font-semibold text-emerald-400 mt-1">
            {feasibleRate}%
          </div>
        </div>
        <div className="rounded-xl border border-slate-800/90 bg-[#0b1224] px-4 py-3.5">
          <div className="text-[11px] text-slate-400">Total CSP Domains Pruned</div>
          <div className="font-mono tabular-nums text-2xl font-semibold text-slate-100 mt-1">
            {totalPruned}
          </div>
        </div>
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
        {/* Search Node Statistics */}
        <div className="rounded-xl border border-slate-800/90 bg-[#0b1224] p-5">
          <h3 className="font-display text-sm font-semibold text-slate-100">
            Search Node Statistics (A* vs Dijkstra)
          </h3>
          <p className="text-[11px] text-slate-400 mb-3">
            Heuristic-guided pruning lowers explored graph nodes while preserving optimal cost
          </p>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={searchStatsData} margin={{ top: 8, right: 8, left: -12, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="name" tick={{ fill: '#94a3b8', fontSize: 10 }} />
                <YAxis tick={{ fill: '#94a3b8', fontSize: 10 }} />
                <Tooltip contentStyle={{ backgroundColor: '#090e1c', borderColor: '#334155', borderRadius: '8px', fontSize: '12px' }} />
                <Legend wrapperStyle={{ fontSize: '11px' }} />
                <Bar dataKey="AStarNodes" name="A* Nodes" fill="#22d3ee" radius={[3, 3, 0, 0]} />
                <Bar dataKey="DijkstraNodes" name="Dijkstra Nodes" fill="#a855f7" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Fuel & Mission Duration Analysis */}
        <div className="rounded-xl border border-slate-800/90 bg-[#0b1224] p-5">
          <h3 className="font-display text-sm font-semibold text-slate-100">
            Fuel Consumption &amp; Mission Duration Analysis
          </h3>
          <p className="text-[11px] text-slate-400 mb-3">
            Simulated propellant mass (metric tons) against transit duration (days)
          </p>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={fuelDurationData} margin={{ top: 8, right: 12, left: -12, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="name" tick={{ fill: '#94a3b8', fontSize: 10 }} />
                <YAxis yAxisId="left" tick={{ fill: '#94a3b8', fontSize: 10 }} />
                <YAxis yAxisId="right" orientation="right" tick={{ fill: '#94a3b8', fontSize: 10 }} />
                <Tooltip contentStyle={{ backgroundColor: '#090e1c', borderColor: '#334155', borderRadius: '8px', fontSize: '12px' }} />
                <Legend wrapperStyle={{ fontSize: '11px' }} />
                <Line yAxisId="left" type="monotone" dataKey="fuelTons" name="Fuel (tons)" stroke="#22d3ee" strokeWidth={2} />
                <Line yAxisId="right" type="monotone" dataKey="durationDays" name="Duration (days)" stroke="#f59e0b" strokeWidth={2} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Execution Time Comparison */}
        <div className="rounded-xl border border-slate-800/90 bg-[#0b1224] p-5">
          <h3 className="font-display text-sm font-semibold text-slate-100">
            Execution Time Comparison (ms)
          </h3>
          <p className="text-[11px] text-slate-400 mb-3">
            Client-side runtime measured via performance.now() for each optimization module
          </p>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={execTimeData} margin={{ top: 8, right: 8, left: -12, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="name" tick={{ fill: '#94a3b8', fontSize: 10 }} />
                <YAxis tick={{ fill: '#94a3b8', fontSize: 10 }} />
                <Tooltip contentStyle={{ backgroundColor: '#090e1c', borderColor: '#334155', borderRadius: '8px', fontSize: '12px' }} />
                <Legend wrapperStyle={{ fontSize: '11px' }} />
                <Bar dataKey="GAMs" name="GA (ms)" fill="#a855f7" radius={[3, 3, 0, 0]} />
                <Bar dataKey="AStarMs" name="A* (ms)" fill="#22d3ee" radius={[3, 3, 0, 0]} />
                <Bar dataKey="DijkstraMs" name="Dijkstra (ms)" fill="#f59e0b" radius={[3, 3, 0, 0]} />
                <Bar dataKey="CSPMs" name="CSP (ms)" fill="#10b981" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Selected Mission GA Convergence Curve */}
        <div className="rounded-xl border border-slate-800/90 bg-[#0b1224] p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <div>
              <h3 className="font-display text-sm font-semibold text-slate-100">
                Fitness Convergence: {activeMission.name}
              </h3>
              <p className="text-[11px] text-slate-400">
                Seed {activeMission.seed} · {activeMission.ga.config.generations} generations · {activeMission.ga.config.selectionMethod}
              </p>
            </div>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={activeMission.ga.history} margin={{ top: 8, right: 8, left: -12, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="generation" tick={{ fill: '#94a3b8', fontSize: 10 }} />
                <YAxis tick={{ fill: '#94a3b8', fontSize: 10 }} />
                <Tooltip contentStyle={{ backgroundColor: '#090e1c', borderColor: '#334155', borderRadius: '8px', fontSize: '12px' }} />
                <Legend wrapperStyle={{ fontSize: '11px' }} />
                <Area type="monotone" dataKey="bestFitness" name="Best Fitness" stroke="#a855f7" fill="#a855f7" fillOpacity={0.18} strokeWidth={2} />
                <Area type="monotone" dataKey="avgFitness" name="Avg Fitness" stroke="#22d3ee" fill="#22d3ee" fillOpacity={0.08} strokeWidth={1.6} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Fuel Consumption Cost Breakdown & Interactive What-If Estimator */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <div className="xl:col-span-6 rounded-xl border border-slate-800/90 bg-[#0b1224] p-5">
          <h3 className="font-display text-sm font-semibold text-slate-100">
            Mission Cost Composition Breakdown ($M USD)
          </h3>
          <p className="text-[11px] text-slate-400 mb-3">
            Stacked cost allocation across launch, propellant, daily operations, and waypoint tracking
          </p>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={costBreakdownData} margin={{ top: 8, right: 8, left: -8, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="name" tick={{ fill: '#94a3b8', fontSize: 10 }} />
                <YAxis tick={{ fill: '#94a3b8', fontSize: 10 }} />
                <Tooltip contentStyle={{ backgroundColor: '#090e1c', borderColor: '#334155', borderRadius: '8px', fontSize: '12px' }} />
                <Legend wrapperStyle={{ fontSize: '11px' }} />
                <Bar dataKey="launch" stackId="a" name="Launch ($M)" fill="#3b82f6" />
                <Bar dataKey="propellant" stackId="a" name="Propellant ($M)" fill="#22d3ee" />
                <Bar dataKey="operations" stackId="a" name="Operations ($M)" fill="#a855f7" />
                <Bar dataKey="tracking" stackId="a" name="Waypoints ($M)" fill="#f59e0b" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="xl:col-span-6 rounded-xl border border-slate-800/90 bg-[#0b1224] p-5 space-y-4">
          <div>
            <h3 className="font-display text-sm font-semibold text-slate-100">
              Interactive Fuel &amp; Mission Cost Estimator
            </h3>
            <p className="text-[11px] text-slate-400">
              Compare simulated propellant demand and total cost across the flight-ready fleet
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 text-xs">
            <label className="space-y-1">
              <span className="text-slate-400 text-[11px]">From</span>
              <select
                value={estOrigin}
                onChange={(e) => setEstOrigin(e.target.value)}
                className="w-full rounded-lg border border-slate-700 bg-[#080d1a] px-2 py-1.5 text-slate-100 outline-none"
              >
                {CELESTIAL_BODIES.map((b) => (
                  <option key={b.id} value={b.id}>{b.name}</option>
                ))}
              </select>
            </label>
            <label className="space-y-1">
              <span className="text-slate-400 text-[11px]">To</span>
              <select
                value={estDest}
                onChange={(e) => setEstDest(e.target.value)}
                className="w-full rounded-lg border border-slate-700 bg-[#080d1a] px-2 py-1.5 text-slate-100 outline-none"
              >
                {CELESTIAL_BODIES.map((b) => (
                  <option key={b.id} value={b.id}>{b.name}</option>
                ))}
              </select>
            </label>
            <label className="space-y-1">
              <span className="text-slate-400 text-[11px]">Payload (kg)</span>
              <input
                type="number"
                min={200}
                step={500}
                value={estPayloadKg}
                onChange={(e) => setEstPayloadKg(Math.max(100, Number(e.target.value) || 0))}
                className="w-full rounded-lg border border-slate-700 bg-[#080d1a] px-2 py-1.5 font-mono tabular-nums text-slate-100 outline-none"
              />
            </label>
            <label className="space-y-1">
              <span className="text-slate-400 text-[11px]">Reserve (%)</span>
              <input
                type="number"
                min={5}
                max={40}
                value={estReservePct}
                onChange={(e) => setEstReservePct(Math.max(0, Math.min(50, Number(e.target.value) || 0)))}
                className="w-full rounded-lg border border-slate-700 bg-[#080d1a] px-2 py-1.5 font-mono tabular-nums text-slate-100 outline-none"
              />
            </label>
            <label className="space-y-1">
              <span className="text-slate-400 text-[11px]">Fuel ($/kg)</span>
              <input
                type="number"
                min={500}
                step={200}
                value={propellantPricePerKg}
                onChange={(e) => setPropellantPricePerKg(Math.max(100, Number(e.target.value) || 0))}
                className="w-full rounded-lg border border-slate-700 bg-[#080d1a] px-2 py-1.5 font-mono tabular-nums text-slate-100 outline-none"
              />
            </label>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="border-b border-slate-800 text-slate-400">
                <tr>
                  <th className="py-2 pr-2 font-medium">Spacecraft</th>
                  <th className="py-2 px-2 font-medium text-right">Fuel (t)</th>
                  <th className="py-2 px-2 font-medium text-right">Duration</th>
                  <th className="py-2 px-2 font-medium text-right">Total ($M)</th>
                  <th className="py-2 pl-2 font-medium text-right">Fit</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70 font-mono tabular-nums">
                {fleetEstimates.map((row) => (
                  <tr key={row.id} className="hover:bg-slate-800/40">
                    <td className="py-2 pr-2 font-sans font-medium text-slate-100 whitespace-nowrap">{row.fullName}</td>
                    <td className="py-2 px-2 text-right text-cyan-300">{row.fuelTons} t</td>
                    <td className="py-2 px-2 text-right text-slate-300">{row.estDays} d</td>
                    <td className="py-2 px-2 text-right text-slate-100">${row.totalCostMusd}M</td>
                    <td className={`py-2 pl-2 text-right font-sans font-medium ${row.withinCapacity ? 'text-emerald-400' : 'text-rose-400'}`}>
                      {row.withinCapacity ? 'Capable' : 'Exceeds Limit'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Full Simulation Dataset Table */}
      <div className="rounded-xl border border-slate-800/90 bg-[#0b1224] p-5">
        <h3 className="font-display text-sm font-semibold text-slate-100 mb-3">
          Simulation Dataset Preview (Click Row to Update Convergence Chart)
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="border-b border-slate-800 text-slate-400">
              <tr>
                <th className="py-2 pr-2 font-medium">Mission</th>
                <th className="py-2 px-2 font-medium">Route</th>
                <th className="py-2 px-2 font-medium text-right">Seed</th>
                <th className="py-2 px-2 font-medium text-right">A* / Dijk Nodes</th>
                <th className="py-2 px-2 font-medium text-right">GA Score</th>
                <th className="py-2 px-2 font-medium text-right">Fuel (kg)</th>
                <th className="py-2 px-2 font-medium text-right">Duration</th>
                <th className="py-2 pl-2 font-medium text-right">CSP</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {missions.map((m) => (
                <tr
                  key={m.id}
                  onClick={() => onSelectMission(m)}
                  className={`cursor-pointer transition-colors ${
                    m.id === activeMission.id ? 'bg-cyan-500/10' : 'hover:bg-slate-800/40'
                  }`}
                >
                  <td className="py-2.5 pr-2 font-medium text-slate-100 whitespace-nowrap">{m.name}</td>
                  <td className="py-2.5 px-2 text-slate-400 whitespace-nowrap">
                    {getBodyById(m.originId).name} → {getBodyById(m.destinationId).name}
                  </td>
                  <td className="py-2.5 px-2 text-right font-mono tabular-nums text-slate-300">{m.seed}</td>
                  <td className="py-2.5 px-2 text-right font-mono tabular-nums text-cyan-300">
                    {m.astar.nodesExplored} / {m.dijkstra.nodesExplored}
                  </td>
                  <td className="py-2.5 px-2 text-right font-mono tabular-nums text-purple-300">{m.optimizationScore}</td>
                  <td className="py-2.5 px-2 text-right font-mono tabular-nums text-slate-200">{m.estimatedFuelKg.toLocaleString()}</td>
                  <td className="py-2.5 px-2 text-right font-mono tabular-nums text-slate-200">{m.estimatedDurationDays} d</td>
                  <td className={`py-2.5 pl-2 text-right font-medium ${m.csp.feasible ? 'text-emerald-400' : 'text-rose-400'}`}>
                    {m.csp.feasible ? 'Feasible' : 'Infeasible'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <ScientificNotice compact />
    </div>
  );
}
