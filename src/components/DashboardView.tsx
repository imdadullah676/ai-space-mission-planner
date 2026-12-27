import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ArrowRight, FileText, Orbit, Sparkles, Trash2 } from 'lucide-react';
import { getBodyById } from '../data/spaceCatalog';
import { MissionRecord, NavigationTab } from '../types/mission';
import { ScientificNotice } from './ScientificNotice';
import { SolarSystem3D } from './SolarSystem3D';

interface DashboardViewProps {
  missions: MissionRecord[];
  activeMission: MissionRecord;
  onSelectMission: (mission: MissionRecord) => void;
  onDeleteMission?: (missionId: string) => void;
  onNavigate: (tab: NavigationTab) => void;
}

export function DashboardView({
  missions,
  activeMission,
  onSelectMission,
  onDeleteMission,
  onNavigate,
}: DashboardViewProps) {
  const totalMissions = missions.length;
  const activeCount = missions.filter((m) => m.status === 'Active').length;
  const completedCount = missions.filter((m) => m.status === 'Completed').length;
  const totalFuelKg = missions.reduce((sum, m) => sum + m.estimatedFuelKg, 0);
  const avgDurationDays =
    totalMissions > 0
      ? missions.reduce((sum, m) => sum + m.estimatedDurationDays, 0) / totalMissions
      : 0;
  const avgScore =
    totalMissions > 0
      ? missions.reduce((sum, m) => sum + m.optimizationScore, 0) / totalMissions
      : 0;

  const chartData = missions.slice(0, 7).map((m) => ({
    name: m.name.split(' ').slice(0, 2).join(' '),
    fuelTons: Number((m.estimatedFuelKg / 1000).toFixed(1)),
    score: m.optimizationScore,
    duration: m.estimatedDurationDays,
  }));

  const kpis = [
    {
      label: 'Total Missions',
      value: String(totalMissions),
      unit: 'runs',
      detail: 'Simulated datasets saved locally',
    },
    {
      label: 'Active Missions',
      value: String(activeCount),
      unit: 'in flight',
      detail: 'Feasible trajectories active',
    },
    {
      label: 'Completed Simulations',
      value: String(completedCount),
      unit: 'archived',
      detail: 'Verified A*, GA & CSP runs',
    },
    {
      label: 'Fuel Consumption',
      value: `${(totalFuelKg / 1000).toFixed(1)}`,
      unit: 't total',
      detail: `${Math.round(totalFuelKg / Math.max(1, totalMissions)).toLocaleString()} kg avg / mission`,
    },
    {
      label: 'Estimated Duration',
      value: avgDurationDays.toFixed(1),
      unit: 'days avg',
      detail: `Selected: ${activeMission.estimatedDurationDays} d`,
    },
    {
      label: 'Optimization Score',
      value: avgScore.toFixed(1),
      unit: '/ 100',
      detail: `Selected: ${activeMission.optimizationScore} / 100`,
    },
  ];

  const statusTextColor: Record<MissionRecord['status'], string> = {
    Active: 'text-cyan-400',
    Completed: 'text-emerald-400',
    Planned: 'text-purple-400',
    Infeasible: 'text-rose-400',
  };

  return (
    <div className="space-y-6">
      {/* Top 6 KPI Strip */}
      <section aria-label="Mission summary metrics" className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3.5">
        {kpis.map((kpi) => (
          <div
            key={kpi.label}
            className="rounded-xl border border-slate-800/90 bg-[#0b1224] px-4 py-3.5 flex flex-col justify-between"
          >
            <div className="text-[11px] font-medium text-slate-400 tracking-wide">
              {kpi.label}
            </div>
            <div className="mt-2 flex items-baseline gap-1.5">
              <span className="font-mono tabular-nums text-2xl font-semibold text-slate-100">
                {kpi.value}
              </span>
              <span className="font-mono text-[11px] text-slate-400">
                {kpi.unit}
              </span>
            </div>
            <div className="mt-1.5 text-[11px] text-slate-500 truncate">
              {kpi.detail}
            </div>
          </div>
        ))}
      </section>

      {/* Main Focal Anchor: 3D Solar System + Selected Mission Telemetry */}
      <section className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-stretch">
        <div className="xl:col-span-8 flex flex-col gap-2">
          <div className="flex items-center justify-between text-xs px-0.5">
            <span className="text-slate-400">
              Showing <span className="text-slate-200 font-medium">{activeMission.name}</span> trajectory in 3D
            </span>
            <button
              type="button"
              onClick={() => onNavigate('solar-system')}
              className="text-cyan-400 hover:text-cyan-300 font-medium cursor-pointer whitespace-nowrap"
            >
              Open Full-Screen 3D Explorer →
            </button>
          </div>
          <SolarSystem3D
            originId={activeMission.originId}
            destinationId={activeMission.destinationId}
            waypointIds={activeMission.ga.bestIndividual.genes.waypointIds}
            heightClass="h-[440px] xl:h-[510px]"
          />
        </div>

        <div className="xl:col-span-4 rounded-xl border border-slate-800/90 bg-[#0b1224] p-5 flex flex-col justify-between gap-5">
          <div className="space-y-4">
            <div>
              <div className="text-xs text-slate-400">
                Selected Simulated Mission · Seed {activeMission.seed}
              </div>
              <h2 className="mt-1 font-display text-xl font-semibold text-slate-100">
                {activeMission.name}
              </h2>
              <div className="mt-1 text-xs text-slate-400 flex items-center gap-1.5">
                <span>{getBodyById(activeMission.originId).name}</span>
                <span aria-hidden="true">→</span>
                <span>{getBodyById(activeMission.destinationId).name}</span>
                <span aria-hidden="true">·</span>
                <span className={statusTextColor[activeMission.status]}>{activeMission.status}</span>
              </div>
            </div>

            {/* Algorithm Pipeline Summary */}
            <div className="divide-y divide-slate-800/90 border-y border-slate-800/90 text-xs">
              <div className="py-3 flex items-center justify-between gap-3">
                <div>
                  <div className="font-medium text-slate-200">A* Pathfinding</div>
                  <div className="text-[11px] text-slate-400">
                    {activeMission.astar.nodesExplored} nodes explored vs {activeMission.dijkstra.nodesExplored} Dijkstra
                  </div>
                </div>
                <div className="font-mono tabular-nums text-right text-cyan-300 font-medium">
                  {activeMission.astar.totalCost} cost
                </div>
              </div>

              <div className="py-3 flex items-center justify-between gap-3">
                <div>
                  <div className="font-medium text-slate-200">Genetic Algorithm</div>
                  <div className="text-[11px] text-slate-400">
                    +{activeMission.ga.improvementPct}% fitness gain over {activeMission.ga.config.generations} gen
                  </div>
                </div>
                <div className="font-mono tabular-nums text-right text-purple-300 font-medium">
                  {activeMission.ga.bestIndividual.fitness} fit
                </div>
              </div>

              <div className="py-3 flex items-center justify-between gap-3">
                <div>
                  <div className="font-medium text-slate-200">CSP Validation</div>
                  <div className="text-[11px] text-slate-400">
                    {activeMission.csp.validAssignments.length} valid assignments found
                  </div>
                </div>
                <div className={`font-mono text-right font-medium ${activeMission.csp.feasible ? 'text-emerald-400' : 'text-rose-400'}`}>
                  {activeMission.csp.feasible ? 'Feasible' : 'Infeasible'}
                </div>
              </div>

              <div className="py-3 flex items-center justify-between gap-3">
                <div>
                  <div className="font-medium text-slate-200">Assigned Spacecraft</div>
                  <div className="text-[11px] text-slate-400">
                    {activeMission.estimatedFuelKg.toLocaleString()} kg fuel · ${activeMission.estimatedCostMusd}M
                  </div>
                </div>
                <div className="text-right text-slate-200 font-medium">
                  {activeMission.spacecraftName}
                </div>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => onNavigate('planner')}
              className="flex items-center justify-center gap-1.5 rounded-lg bg-cyan-500 px-3.5 py-2.5 text-xs font-semibold text-slate-950 hover:bg-cyan-400 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Orbit className="w-3.5 h-3.5" />
              Plan New Mission
            </button>
            <button
              type="button"
              onClick={() => onNavigate('assistant')}
              className="flex items-center justify-center gap-1.5 rounded-lg border border-purple-500/40 bg-purple-500/15 px-3.5 py-2.5 text-xs font-medium text-purple-200 hover:bg-purple-500/25 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Sparkles className="w-3.5 h-3.5" />
              Ask AI Advisor
            </button>
            <button
              type="button"
              onClick={() => onNavigate('reports')}
              className="col-span-2 flex items-center justify-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800/70 px-3.5 py-2 text-xs font-medium text-slate-100 hover:bg-slate-700 transition-colors cursor-pointer whitespace-nowrap"
            >
              <FileText className="w-3.5 h-3.5" />
              Open Full PDF / CSV Report
            </button>
          </div>
        </div>
      </section>

      {/* Bottom Split: Mission Statistics Chart + Quick Module Launch */}
      <section className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <div className="xl:col-span-7 rounded-xl border border-slate-800/90 bg-[#0b1224] p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div>
              <h3 className="font-display text-base font-semibold text-slate-100">
                Mission Optimization &amp; Fuel Statistics
              </h3>
              <p className="text-xs text-slate-400">
                Simulated propellant mass (metric tons) vs Genetic Algorithm score
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('analytics')}
              className="flex items-center gap-1 text-xs font-medium text-cyan-400 hover:text-cyan-300 cursor-pointer whitespace-nowrap"
            >
              Full Analytics <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 8, right: 12, left: -12, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="name" tick={{ fill: '#94a3b8', fontSize: 11 }} axisLine={{ stroke: '#334155' }} />
                <YAxis tick={{ fill: '#94a3b8', fontSize: 11 }} axisLine={{ stroke: '#334155' }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#090e1c',
                    borderColor: '#334155',
                    borderRadius: '8px',
                    fontSize: '12px',
                    color: '#e2e8f0',
                  }}
                />
                <Bar dataKey="fuelTons" name="Fuel (tons)" fill="#22d3ee" radius={[4, 4, 0, 0]} />
                <Bar dataKey="score" name="Optimization Score" fill="#a855f7" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Recent Mission History */}
        <div className="xl:col-span-5 rounded-xl border border-slate-800/90 bg-[#0b1224] p-5 flex flex-col">
          <div className="mb-3">
            <h3 className="font-display text-base font-semibold text-slate-100">
              Recent Mission History
            </h3>
            <p className="text-xs text-slate-400">
              Click a row to visualize its trajectory in the 3D Solar System
            </p>
          </div>
          <div className="overflow-x-auto flex-1">
            <table className="w-full text-xs text-left">
              <thead className="border-b border-slate-800 text-slate-400">
                <tr>
                  <th className="py-2 pr-2 font-medium">Mission</th>
                  <th className="py-2 px-2 font-medium">Route</th>
                  <th className="py-2 px-2 font-medium text-right">Score</th>
                  <th className="py-2 px-2 font-medium text-right">Status</th>
                  {missions.length > 1 && onDeleteMission && <th className="py-2 pl-1 w-6" aria-label="Remove" />}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {missions.slice(0, 6).map((m) => {
                  const isSelected = m.id === activeMission.id;
                  return (
                    <tr
                      key={m.id}
                      onClick={() => onSelectMission(m)}
                      className={`cursor-pointer transition-colors ${
                        isSelected ? 'bg-cyan-500/10' : 'hover:bg-slate-800/50'
                      }`}
                    >
                      <td className="py-2.5 pr-2 font-medium text-slate-100 truncate max-w-[140px]">
                        {m.name}
                      </td>
                      <td className="py-2.5 px-2 text-slate-400 whitespace-nowrap">
                        {getBodyById(m.originId).name} → {getBodyById(m.destinationId).name}
                      </td>
                      <td className="py-2.5 px-2 text-right font-mono tabular-nums text-purple-300">
                        {m.optimizationScore}
                      </td>
                      <td className={`py-2.5 px-2 text-right font-medium ${statusTextColor[m.status]}`}>
                        {m.status}
                      </td>
                      {missions.length > 1 && onDeleteMission && (
                        <td className="py-2.5 pl-1 text-right">
                          <button
                            type="button"
                            title="Delete mission"
                            onClick={(e) => {
                              e.stopPropagation();
                              onDeleteMission(m.id);
                            }}
                            className="p-1 text-slate-500 hover:text-rose-400 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <ScientificNotice />
    </div>
  );
}
