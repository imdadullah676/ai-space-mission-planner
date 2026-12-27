import { Download, FileSpreadsheet, FileText, Printer } from 'lucide-react';
import { getBodyById, SCIENTIFIC_ASSUMPTIONS } from '../data/spaceCatalog';
import { MissionRecord } from '../types/mission';
import {
  exportMissionPDFReport,
  exportMissionsCSV,
  exportSingleMissionGACSV,
} from '../utils/exportUtils';

interface ReportsViewProps {
  missions: MissionRecord[];
  activeMission: MissionRecord;
  onSelectMission: (mission: MissionRecord) => void;
}

export function ReportsView({
  missions,
  activeMission,
  onSelectMission,
}: ReportsViewProps) {
  const origin = getBodyById(activeMission.originId);
  const dest = getBodyById(activeMission.destinationId);
  const waypoints = activeMission.ga.bestIndividual.genes.waypointIds.map(
    (id) => getBodyById(id).name
  );

  return (
    <div className="space-y-6">
      {/* Toolbar */}
      <div className="no-print rounded-xl border border-slate-800/90 bg-[#0b1224] p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <label className="text-xs text-slate-400" htmlFor="report-mission-select">
            Select Mission Report:
          </label>
          <select
            id="report-mission-select"
            value={activeMission.id}
            onChange={(e) => {
              const found = missions.find((m) => m.id === e.target.value);
              if (found) onSelectMission(found);
            }}
            className="rounded-lg border border-slate-700 bg-[#080d1a] px-3 py-2 text-xs text-slate-100 outline-none focus:border-cyan-500"
          >
            {missions.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name} ({m.id}) — {m.status}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => exportMissionPDFReport(activeMission)}
            className="flex items-center gap-1.5 rounded-lg bg-cyan-500 px-3.5 py-2 text-xs font-semibold text-slate-950 hover:bg-cyan-400 transition-colors cursor-pointer whitespace-nowrap"
          >
            <FileText className="w-3.5 h-3.5" />
            Export PDF Report
          </button>
          <button
            type="button"
            onClick={() => exportSingleMissionGACSV(activeMission)}
            className="flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800/80 px-3 py-2 text-xs font-medium text-slate-100 hover:bg-slate-700 transition-colors cursor-pointer whitespace-nowrap"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            Export GA CSV
          </button>
          <button
            type="button"
            onClick={() => exportMissionsCSV(missions)}
            className="flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800/50 px-3 py-2 text-xs font-medium text-slate-200 hover:bg-slate-700 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            All Runs CSV
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="flex items-center gap-1.5 rounded-lg border border-slate-700 bg-transparent px-3 py-2 text-xs font-medium text-slate-300 hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Printer className="w-3.5 h-3.5" />
            Print
          </button>
        </div>
      </div>

      {/* Report Document Sheet */}
      <article className="rounded-xl border border-slate-800/90 bg-[#0b1224] p-6 lg:p-8 space-y-6">
        <header className="border-b border-slate-800 pb-5 flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="text-xs text-cyan-400 font-medium">
              Technical Optimization Report · BS Data Science Final Year Project
            </div>
            <h2 className="mt-1 font-display text-2xl font-bold text-slate-100">
              {activeMission.name}
            </h2>
            <p className="text-xs text-slate-400 mt-1 font-mono tabular-nums">
              ID: {activeMission.id} · Seed: {activeMission.seed} · Generated: {new Date(activeMission.createdAt).toLocaleDateString()}
            </p>
          </div>
          <div className="text-right">
            <div className="text-[11px] text-slate-400">Overall Optimization Score</div>
            <div className="font-mono tabular-nums text-3xl font-bold text-purple-300">
              {activeMission.optimizationScore}
              <span className="text-sm text-slate-500 font-normal"> / 100</span>
            </div>
            <div className={`text-xs font-medium mt-0.5 ${activeMission.csp.feasible ? 'text-emerald-400' : 'text-rose-400'}`}>
              {activeMission.csp.feasible ? 'Feasible Mission Plan' : 'Infeasible (Constraint Conflict)'}
            </div>
          </div>
        </header>

        {/* Section 1: Mission Overview */}
        <section className="space-y-3">
          <h3 className="font-display text-base font-semibold text-slate-100">
            01. Mission Overview
          </h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 rounded-lg border border-slate-800 bg-[#080d1a] p-4 text-xs">
            <div>
              <div className="text-slate-400">Departure / Destination</div>
              <div className="font-medium text-slate-100 mt-1">{origin.name} → {dest.name}</div>
            </div>
            <div>
              <div className="text-slate-400">Selected Spacecraft</div>
              <div className="font-medium text-slate-100 mt-1">{activeMission.spacecraftName}</div>
            </div>
            <div>
              <div className="text-slate-400">Estimated Fuel</div>
              <div className="font-mono tabular-nums font-medium text-cyan-300 mt-1">
                {activeMission.estimatedFuelKg.toLocaleString()} kg
              </div>
              <div className="text-[11px] text-slate-500">Limit {activeMission.availableFuelKg.toLocaleString()} kg</div>
            </div>
            <div>
              <div className="text-slate-400">Duration &amp; Cost</div>
              <div className="font-mono tabular-nums font-medium text-slate-100 mt-1">
                {activeMission.estimatedDurationDays} d · ${activeMission.estimatedCostMusd}M
              </div>
              <div className="text-[11px] text-slate-500">Max {activeMission.maxDurationDays} d / ${activeMission.maxBudgetMusd}M</div>
            </div>
          </div>
        </section>

        {/* Section 2: Pathfinding */}
        <section className="space-y-3">
          <h3 className="font-display text-base font-semibold text-slate-100">
            02. Pathfinding Comparison (A* Search vs Dijkstra)
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left border border-slate-800">
              <thead className="bg-[#080d1a] border-b border-slate-800 text-slate-400">
                <tr>
                  <th className="py-2.5 px-3 font-medium">Algorithm</th>
                  <th className="py-2.5 px-3 font-medium">Heuristic</th>
                  <th className="py-2.5 px-3 font-medium text-right">Path Cost</th>
                  <th className="py-2.5 px-3 font-medium text-right">Path Cells</th>
                  <th className="py-2.5 px-3 font-medium text-right">Nodes Explored</th>
                  <th className="py-2.5 px-3 font-medium text-right">Peak Frontier</th>
                  <th className="py-2.5 px-3 font-medium text-right">Time (ms)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800 font-mono tabular-nums">
                <tr>
                  <td className="py-2.5 px-3 font-sans font-medium text-cyan-300">A* Search</td>
                  <td className="py-2.5 px-3 text-slate-300">{activeMission.astar.heuristicUsed}</td>
                  <td className="py-2.5 px-3 text-right text-slate-100">{activeMission.astar.totalCost}</td>
                  <td className="py-2.5 px-3 text-right text-slate-200">{activeMission.astar.pathLength}</td>
                  <td className="py-2.5 px-3 text-right text-cyan-300">{activeMission.astar.nodesExplored}</td>
                  <td className="py-2.5 px-3 text-right text-slate-200">{activeMission.astar.frontierPeak}</td>
                  <td className="py-2.5 px-3 text-right text-slate-200">{activeMission.astar.executionTimeMs}</td>
                </tr>
                <tr>
                  <td className="py-2.5 px-3 font-sans font-medium text-purple-300">Dijkstra</td>
                  <td className="py-2.5 px-3 text-slate-400">none</td>
                  <td className="py-2.5 px-3 text-right text-slate-100">{activeMission.dijkstra.totalCost}</td>
                  <td className="py-2.5 px-3 text-right text-slate-200">{activeMission.dijkstra.pathLength}</td>
                  <td className="py-2.5 px-3 text-right text-purple-300">{activeMission.dijkstra.nodesExplored}</td>
                  <td className="py-2.5 px-3 text-right text-slate-200">{activeMission.dijkstra.frontierPeak}</td>
                  <td className="py-2.5 px-3 text-right text-slate-200">{activeMission.dijkstra.executionTimeMs}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        {/* Section 3: Genetic Algorithm */}
        <section className="space-y-3">
          <h3 className="font-display text-base font-semibold text-slate-100">
            03. Genetic Algorithm Optimization Summary
          </h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 rounded-lg border border-slate-800 bg-[#080d1a] p-4 text-xs">
            <div>
              <div className="text-slate-400">Best Fitness / Gain</div>
              <div className="font-mono tabular-nums font-medium text-purple-300 mt-1">
                {activeMission.ga.bestIndividual.fitness} (+{activeMission.ga.improvementPct}%)
              </div>
            </div>
            <div>
              <div className="text-slate-400">Population / Generations</div>
              <div className="font-mono tabular-nums font-medium text-slate-100 mt-1">
                {activeMission.ga.config.populationSize} / {activeMission.ga.config.generations}
              </div>
            </div>
            <div>
              <div className="text-slate-400">Selection / Convergence</div>
              <div className="font-medium text-slate-100 mt-1">
                {activeMission.ga.config.selectionMethod} · Gen {activeMission.ga.convergenceGeneration}
              </div>
            </div>
            <div>
              <div className="text-slate-400">Optimized Waypoints</div>
              <div className="font-medium text-slate-100 mt-1">
                {waypoints.length > 0 ? waypoints.join(' → ') : 'Direct Transfer'}
              </div>
            </div>
          </div>
        </section>

        {/* Section 4: CSP Validation */}
        <section className="space-y-3">
          <h3 className="font-display text-base font-semibold text-slate-100">
            04. Constraint Satisfaction Problem (CSP) Validation
          </h3>
          <p className="text-xs text-slate-300 leading-relaxed">
            {activeMission.csp.summary} Search visited{' '}
            <span className="font-mono">{activeMission.csp.nodesVisited}</span> nodes with{' '}
            <span className="font-mono">{activeMission.csp.backtracks}</span> backtracks and pruned{' '}
            <span className="font-mono">{activeMission.csp.domainsPruned}</span> of{' '}
            <span className="font-mono">{activeMission.csp.initialDomainSize}</span> candidate assignments.
          </p>
        </section>

        {/* Section 5: Scientific Assumptions */}
        <section className="space-y-3 pt-4 border-t border-slate-800">
          <h3 className="font-display text-sm font-semibold text-slate-200">
            05. Scientific Scope &amp; Assumptions
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs text-slate-400">
            {SCIENTIFIC_ASSUMPTIONS.map((item) => (
              <div key={item.title}>
                <span className="font-semibold text-slate-200">{item.title}:</span>{' '}
                {item.detail}
              </div>
            ))}
          </div>
        </section>
      </article>
    </div>
  );
}
