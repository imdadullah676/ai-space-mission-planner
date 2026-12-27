import { useEffect, useState } from 'react';
import { CheckCircle2, Compass, FileText, XCircle } from 'lucide-react';
import { executeFullMissionPlan } from '../algorithms/missionPipeline';
import { CELESTIAL_BODIES, getBodyById, SPACECRAFT_FLEET } from '../data/spaceCatalog';
import { MissionPlanInput, MissionRecord, NavigationTab } from '../types/mission';
import { ScientificNotice } from './ScientificNotice';
import { SolarSystem3D } from './SolarSystem3D';

interface PlannerViewProps {
  initialOriginId?: string;
  initialDestId?: string;
  onChangeRoute?: (originId: string, destinationId: string) => void;
  onMissionCreated: (mission: MissionRecord) => void;
  onNavigate: (tab: NavigationTab) => void;
}

export function PlannerView({
  initialOriginId = 'earth',
  initialDestId = 'mars',
  onChangeRoute,
  onMissionCreated,
  onNavigate,
}: PlannerViewProps) {
  const [form, setForm] = useState<MissionPlanInput>({
    name: `${getBodyById(initialOriginId).name} to ${getBodyById(initialDestId).name} Mission`,
    originId: initialOriginId,
    destinationId: initialDestId,
    spacecraftId: 'ares-cargo',
    availableFuelKg: 78000,
    maxBudgetMusd: 1350,
    maxDurationDays: 390,
    requiredPayloadKg: 10000,
    requiredCrew: 2,
    seed: 2027,
    objectives: {
      fuelWeight: 0.35,
      durationWeight: 0.25,
      costWeight: 0.2,
      routeWeight: 0.2,
    },
  });

  const [generated, setGenerated] = useState<MissionRecord | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    setForm((prev) => ({
      ...prev,
      originId: initialOriginId,
      destinationId: initialDestId,
    }));
  }, [initialOriginId, initialDestId]);

  const handleGenerate = () => {
    if (form.originId === form.destinationId) {
      setErrorMsg('Departure and destination must be different celestial bodies.');
      return;
    }
    setErrorMsg(null);
    const mission = executeFullMissionPlan(form);
    setGenerated(mission);
    onMissionCreated(mission);
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* Form Panel */}
        <div className="xl:col-span-5 rounded-xl border border-slate-800/90 bg-[#0b1224] p-5 space-y-4 text-xs">
          <div>
            <h2 className="font-display text-lg font-semibold text-slate-100">
              End-to-End Mission Planner
            </h2>
            <p className="text-slate-400 mt-0.5">
              Execute A* Search, Genetic Optimization, and CSP Validation together in one reproducible pipeline.
            </p>
          </div>

          <label className="block space-y-1">
            <span className="text-slate-400">Mission Name</span>
            <input
              type="text"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="w-full rounded-lg border border-slate-700 bg-[#080d1a] px-3 py-2 text-slate-100 outline-none focus:border-cyan-500"
            />
          </label>

          <div className="grid grid-cols-2 gap-3">
            <label className="space-y-1">
              <span className="text-slate-400">Departure Location</span>
              <select
                value={form.originId}
                onChange={(e) => {
                  const nextOrigin = e.target.value;
                  setForm({ ...form, originId: nextOrigin });
                  onChangeRoute?.(nextOrigin, form.destinationId);
                }}
                className="w-full rounded-lg border border-slate-700 bg-[#080d1a] px-2.5 py-2 text-slate-100 outline-none focus:border-cyan-500"
              >
                {CELESTIAL_BODIES.map((b) => (
                  <option key={b.id} value={b.id}>{b.name}</option>
                ))}
              </select>
            </label>

            <label className="space-y-1">
              <span className="text-slate-400">Destination</span>
              <select
                value={form.destinationId}
                onChange={(e) => {
                  const nextDest = e.target.value;
                  setForm({ ...form, destinationId: nextDest });
                  onChangeRoute?.(form.originId, nextDest);
                }}
                className="w-full rounded-lg border border-slate-700 bg-[#080d1a] px-2.5 py-2 text-slate-100 outline-none focus:border-cyan-500"
              >
                {CELESTIAL_BODIES.map((b) => (
                  <option key={b.id} value={b.id}>{b.name} (Tier {b.minTechTier})</option>
                ))}
              </select>
            </label>
          </div>

          <label className="block space-y-1">
            <span className="text-slate-400">Spacecraft</span>
            <select
              value={form.spacecraftId}
              onChange={(e) => setForm({ ...form, spacecraftId: e.target.value })}
              className="w-full rounded-lg border border-slate-700 bg-[#080d1a] px-2.5 py-2 text-slate-100 outline-none focus:border-cyan-500"
            >
              {SPACECRAFT_FLEET.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} · {s.maxRangeMkm} Mkm {s.available ? '' : '(In Refit)'}
                </option>
              ))}
            </select>
          </label>

          <div className="grid grid-cols-2 gap-3">
            <label className="space-y-1">
              <span className="text-slate-400">Available Fuel (kg)</span>
              <input
                type="number"
                value={form.availableFuelKg}
                onChange={(e) => setForm({ ...form, availableFuelKg: Number(e.target.value) || 0 })}
                className="w-full rounded-lg border border-slate-700 bg-[#080d1a] px-2.5 py-2 font-mono tabular-nums text-slate-100 outline-none focus:border-cyan-500"
              />
            </label>
            <label className="space-y-1">
              <span className="text-slate-400">Mission Budget (M USD)</span>
              <input
                type="number"
                value={form.maxBudgetMusd}
                onChange={(e) => setForm({ ...form, maxBudgetMusd: Number(e.target.value) || 0 })}
                className="w-full rounded-lg border border-slate-700 bg-[#080d1a] px-2.5 py-2 font-mono tabular-nums text-slate-100 outline-none focus:border-cyan-500"
              />
            </label>
            <label className="space-y-1">
              <span className="text-slate-400">Max Duration (days)</span>
              <input
                type="number"
                value={form.maxDurationDays}
                onChange={(e) => setForm({ ...form, maxDurationDays: Number(e.target.value) || 0 })}
                className="w-full rounded-lg border border-slate-700 bg-[#080d1a] px-2.5 py-2 font-mono tabular-nums text-slate-100 outline-none focus:border-cyan-500"
              />
            </label>
            <label className="space-y-1">
              <span className="text-slate-400">Random Seed</span>
              <input
                type="number"
                value={form.seed}
                onChange={(e) => setForm({ ...form, seed: Number(e.target.value) || 1 })}
                className="w-full rounded-lg border border-slate-700 bg-[#080d1a] px-2.5 py-2 font-mono tabular-nums text-slate-100 outline-none focus:border-cyan-500"
              />
            </label>
            <label className="space-y-1">
              <span className="text-slate-400">Payload Mass (kg)</span>
              <input
                type="number"
                value={form.requiredPayloadKg}
                onChange={(e) => setForm({ ...form, requiredPayloadKg: Number(e.target.value) || 0 })}
                className="w-full rounded-lg border border-slate-700 bg-[#080d1a] px-2.5 py-2 font-mono tabular-nums text-slate-100 outline-none focus:border-cyan-500"
              />
            </label>
            <label className="space-y-1">
              <span className="text-slate-400">Crew Headcount</span>
              <input
                type="number"
                min={0}
                max={8}
                value={form.requiredCrew}
                onChange={(e) => setForm({ ...form, requiredCrew: Number(e.target.value) || 0 })}
                className="w-full rounded-lg border border-slate-700 bg-[#080d1a] px-2.5 py-2 font-mono tabular-nums text-slate-100 outline-none focus:border-cyan-500"
              />
            </label>
          </div>

          <div className="pt-2 border-t border-slate-800/80 space-y-2">
            <div className="font-medium text-slate-200">Optimization Objectives</div>
            <div className="grid grid-cols-2 gap-2.5">
              {(
                [
                  ['fuelWeight', 'Fuel Efficiency'],
                  ['durationWeight', 'Transit Speed'],
                  ['costWeight', 'Low Budget'],
                  ['routeWeight', 'Route Quality'],
                ] as const
              ).map(([key, label]) => (
                <label key={key} className="space-y-1">
                  <div className="flex justify-between text-[11px]">
                    <span className="text-slate-400">{label}</span>
                    <span className="font-mono tabular-nums text-slate-200">{form.objectives[key].toFixed(2)}</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={form.objectives[key]}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        objectives: { ...form.objectives, [key]: Number(e.target.value) },
                      })
                    }
                    className="space-slider w-full"
                  />
                </label>
              ))}
            </div>
          </div>

          {errorMsg && (
            <div className="text-xs text-rose-400">{errorMsg}</div>
          )}

          <button
            type="button"
            onClick={handleGenerate}
            className="w-full flex items-center justify-center gap-2 rounded-lg bg-cyan-500 px-4 py-2.5 text-xs font-semibold text-slate-950 hover:bg-cyan-400 transition-colors cursor-pointer"
          >
            <Compass className="w-4 h-4" />
            Generate Mission Plan (A* + GA + CSP)
          </button>
        </div>

        {/* Live 3D Trajectory Preview + Unified Results */}
        <div className="xl:col-span-7 space-y-5">
          <SolarSystem3D
            originId={form.originId}
            destinationId={form.destinationId}
            waypointIds={generated?.ga.bestIndividual.genes.waypointIds ?? []}
            heightClass="h-[360px]"
          />

          {generated ? (
            <div className="rounded-xl border border-slate-800/90 bg-[#0b1224] p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    {generated.csp.feasible ? (
                      <CheckCircle2 className="w-4.5 h-4.5 text-emerald-400" />
                    ) : (
                      <XCircle className="w-4.5 h-4.5 text-rose-400" />
                    )}
                    <h3 className="font-display text-base font-semibold text-slate-100">
                      {generated.name} — Saved to History
                    </h3>
                  </div>
                  <p className="text-xs text-slate-400 mt-0.5">
                    {getBodyById(generated.originId).name} → {getBodyById(generated.destinationId).name} · Seed {generated.seed} · ID {generated.id}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('reports')}
                  className="flex items-center gap-1.5 rounded-lg border border-cyan-500/40 bg-cyan-500/15 px-3 py-1.5 text-xs font-medium text-cyan-300 hover:bg-cyan-500/25 cursor-pointer"
                >
                  <FileText className="w-3.5 h-3.5" />
                  Export PDF Report
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5 text-xs">
                <div className="rounded-lg border border-slate-800 bg-[#080d1a] p-3.5 space-y-1">
                  <div className="font-medium text-cyan-400">1. A* Pathfinding</div>
                  <div className="font-mono tabular-nums text-lg font-semibold text-slate-100">
                    {generated.astar.totalCost} cost
                  </div>
                  <div className="text-slate-400">
                    {generated.astar.nodesExplored} nodes vs {generated.dijkstra.nodesExplored} Dijkstra ({generated.astar.executionTimeMs} ms)
                  </div>
                </div>

                <div className="rounded-lg border border-slate-800 bg-[#080d1a] p-3.5 space-y-1">
                  <div className="font-medium text-purple-400">2. Genetic Algorithm</div>
                  <div className="font-mono tabular-nums text-lg font-semibold text-slate-100">
                    {generated.optimizationScore} / 100
                  </div>
                  <div className="text-slate-400">
                    {generated.estimatedFuelKg.toLocaleString()} kg · {generated.estimatedDurationDays} d · ${generated.estimatedCostMusd}M
                  </div>
                </div>

                <div className="rounded-lg border border-slate-800 bg-[#080d1a] p-3.5 space-y-1">
                  <div className={`font-medium ${generated.csp.feasible ? 'text-emerald-400' : 'text-rose-400'}`}>
                    3. CSP Validation
                  </div>
                  <div className="font-mono tabular-nums text-lg font-semibold text-slate-100">
                    {generated.csp.feasible ? 'Feasible' : 'Infeasible'}
                  </div>
                  <div className="text-slate-400">
                    {generated.csp.validAssignments.length} valid · {generated.csp.domainsPruned} pruned
                  </div>
                </div>
              </div>

              <div className="text-xs text-slate-300 leading-relaxed pt-1 border-t border-slate-800/80">
                {generated.csp.summary}
              </div>
            </div>
          ) : (
            <div className="rounded-xl border border-slate-800/90 bg-[#0b1224] p-6 text-center space-y-1.5">
              <div className="font-display text-sm font-semibold text-slate-200">
                Ready to Optimize Mission Plan
              </div>
              <p className="text-xs text-slate-400 max-w-md mx-auto">
                Configure your spacecraft, fuel budget, and objectives on the left, then click Generate Mission Plan to execute all three algorithms simultaneously.
              </p>
            </div>
          )}
        </div>
      </div>

      <ScientificNotice compact />
    </div>
  );
}
