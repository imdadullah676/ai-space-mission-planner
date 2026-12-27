import { useState } from 'react';
import { AlertTriangle, CheckCircle2, Play, Plus, Trash2, XCircle } from 'lucide-react';
import { solveMissionCSP } from '../algorithms/cspSolver';
import {
  CELESTIAL_BODIES,
  DEFAULT_CONSTRAINTS,
  estimateInterplanetaryDistance,
} from '../data/spaceCatalog';
import { ConstraintCategory, CSPResult, MissionConstraint } from '../types/mission';
import { ScientificNotice } from './ScientificNotice';

export function CSPView() {
  const [originId, setOriginId] = useState('earth');
  const [destId, setDestId] = useState('mars');
  const [availableFuelKg, setAvailableFuelKg] = useState(65000);
  const [maxBudgetMusd, setMaxBudgetMusd] = useState(1100);
  const [maxDurationDays, setMaxDurationDays] = useState(380);
  const [requiredPayloadKg, setRequiredPayloadKg] = useState(3500);
  const [requiredCrew, setRequiredCrew] = useState(2);
  const [usePropagation, setUsePropagation] = useState(true);
  const [constraints, setConstraints] = useState<MissionConstraint[]>(() =>
    DEFAULT_CONSTRAINTS.map((c) => ({ ...c }))
  );

  // Add custom constraint state
  const [newName, setNewName] = useState('');
  const [newCategory, setNewCategory] = useState<ConstraintCategory>('safety');
  const [newThreshold, setNewThreshold] = useState(15);
  const [newHard, setNewHard] = useState(false);

  const runSolver = (
    overrideConstraints = constraints,
    overrideProp = usePropagation
  ): CSPResult => {
    const dist = estimateInterplanetaryDistance(originId, destId);
    return solveMissionCSP({
      originId,
      destinationId: destId,
      availableFuelKg,
      maxBudgetMusd,
      maxDurationDays,
      requiredPayloadKg,
      requiredCrew,
      routeDistanceMkm: dist,
      estimatedFuelKg: Math.round(dist * 380 + 8500),
      estimatedCostMusd: 0,
      estimatedDurationDays: Number((Math.pow(dist + 4, 0.72) * 3.1).toFixed(1)),
      minSafetyMarginPct: 10,
      constraints: overrideConstraints,
      useConstraintPropagation: overrideProp,
      availablePropulsionModes: ['eco', 'balanced', 'fast'],
      availableLaunchWindows: ['Q1 Optimal', 'Q2 Standard', 'Q3 Backup', 'Q4 Extended'],
    });
  };

  const [result, setResult] = useState<CSPResult>(() => runSolver());

  const handleToggleConstraint = (id: string) => {
    const next = constraints.map((c) => (c.id === id ? { ...c, enabled: !c.enabled } : c));
    setConstraints(next);
    setResult(runSolver(next));
  };

  const handleThresholdChange = (id: string, val: number) => {
    const next = constraints.map((c) => (c.id === id ? { ...c, thresholdValue: val } : c));
    setConstraints(next);
  };

  const handleRemoveConstraint = (id: string) => {
    const next = constraints.filter((c) => c.id !== id);
    setConstraints(next);
    setResult(runSolver(next));
  };

  const handleAddConstraint = () => {
    const unitMap: Record<ConstraintCategory, string> = {
      fuel: 'kg',
      budget: 'M USD',
      duration: 'days',
      payload: 'kg',
      crew: 'crew',
      range: '% dist',
      tech: 'tier',
      availability: 'ready',
      safety: '% reserve',
      atmosphere: 'tier',
    };
    const item: MissionConstraint = {
      id: `custom-${Date.now()}`,
      name: newName.trim() || `Custom ${newCategory} rule`,
      description: `User-defined ${newHard ? 'hard' : 'soft'} constraint applied during backtracking search.`,
      category: newCategory,
      enabled: true,
      hard: newHard,
      thresholdValue: newThreshold,
      unit: unitMap[newCategory],
      custom: true,
    };
    const next = [...constraints, item];
    setConstraints(next);
    setNewName('');
    setResult(runSolver(next));
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* Left: Resources & Dynamic Constraints Manager */}
        <div className="xl:col-span-5 space-y-4">
          <div className="rounded-xl border border-slate-800/90 bg-[#0b1224] p-5 space-y-4 text-xs">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-lg font-semibold text-slate-100">
                  CSP Resource Configuration
                </h2>
                <p className="text-slate-400 mt-0.5">
                  Variables: Spacecraft × Propulsion Mode × Launch Window
                </p>
              </div>
              <button
                type="button"
                onClick={() => setResult(runSolver())}
                className="flex items-center gap-1.5 rounded-lg bg-cyan-500 px-3.5 py-2 text-xs font-semibold text-slate-950 hover:bg-cyan-400 transition-colors cursor-pointer whitespace-nowrap"
              >
                <Play className="w-3.5 h-3.5" />
                Run CSP Solver
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <label className="space-y-1">
                <span className="text-slate-400">Departure</span>
                <select
                  value={originId}
                  onChange={(e) => setOriginId(e.target.value)}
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
                  value={destId}
                  onChange={(e) => setDestId(e.target.value)}
                  className="w-full rounded-lg border border-slate-700 bg-[#080d1a] px-2.5 py-2 text-slate-100 outline-none focus:border-cyan-500"
                >
                  {CELESTIAL_BODIES.map((b) => (
                    <option key={b.id} value={b.id}>{b.name} (Tier {b.minTechTier})</option>
                  ))}
                </select>
              </label>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <label className="space-y-1">
                <span className="text-slate-400">Available Fuel (kg)</span>
                <input
                  type="number"
                  value={availableFuelKg}
                  onChange={(e) => setAvailableFuelKg(Number(e.target.value) || 0)}
                  className="w-full rounded-lg border border-slate-700 bg-[#080d1a] px-2.5 py-2 font-mono tabular-nums text-slate-100 outline-none focus:border-cyan-500"
                />
              </label>
              <label className="space-y-1">
                <span className="text-slate-400">Max Budget (M USD)</span>
                <input
                  type="number"
                  value={maxBudgetMusd}
                  onChange={(e) => setMaxBudgetMusd(Number(e.target.value) || 0)}
                  className="w-full rounded-lg border border-slate-700 bg-[#080d1a] px-2.5 py-2 font-mono tabular-nums text-slate-100 outline-none focus:border-cyan-500"
                />
              </label>
              <label className="space-y-1">
                <span className="text-slate-400">Max Duration (days)</span>
                <input
                  type="number"
                  value={maxDurationDays}
                  onChange={(e) => setMaxDurationDays(Number(e.target.value) || 0)}
                  className="w-full rounded-lg border border-slate-700 bg-[#080d1a] px-2.5 py-2 font-mono tabular-nums text-slate-100 outline-none focus:border-cyan-500"
                />
              </label>
              <label className="space-y-1">
                <span className="text-slate-400">Payload / Crew</span>
                <div className="grid grid-cols-2 gap-1.5">
                  <input
                    type="number"
                    value={requiredPayloadKg}
                    onChange={(e) => setRequiredPayloadKg(Number(e.target.value) || 0)}
                    aria-label="Required payload in kilograms"
                    className="w-full rounded-lg border border-slate-700 bg-[#080d1a] px-2 py-2 font-mono tabular-nums text-slate-100 outline-none focus:border-cyan-500"
                  />
                  <input
                    type="number"
                    min={0}
                    max={8}
                    value={requiredCrew}
                    onChange={(e) => setRequiredCrew(Number(e.target.value) || 0)}
                    aria-label="Required crew count"
                    className="w-full rounded-lg border border-slate-700 bg-[#080d1a] px-2 py-2 font-mono tabular-nums text-slate-100 outline-none focus:border-cyan-500"
                  />
                </div>
              </label>
            </div>

            <label className="flex items-center justify-between pt-2 border-t border-slate-800/80 cursor-pointer">
              <div>
                <div className="font-medium text-slate-200">Constraint Propagation (Forward Checking)</div>
                <div className="text-[11px] text-slate-400">Prune invalid spacecraft domains before backtracking</div>
              </div>
              <input
                type="checkbox"
                checked={usePropagation}
                onChange={(e) => {
                  const val = e.target.checked;
                  setUsePropagation(val);
                  setResult(runSolver(constraints, val));
                }}
                className="w-4 h-4 accent-cyan-500"
              />
            </label>
          </div>

          {/* Dynamic Constraints List */}
          <div className="rounded-xl border border-slate-800/90 bg-[#0b1224] p-5 space-y-3 text-xs">
            <h3 className="font-display text-sm font-semibold text-slate-100">
              Active Constraints ({constraints.filter((c) => c.enabled).length} enabled)
            </h3>

            <div className="space-y-2 max-h-[340px] overflow-y-auto pr-1">
              {constraints.map((c) => (
                <div
                  key={c.id}
                  className="flex items-center gap-2.5 rounded-lg border border-slate-800 bg-[#080d1a] px-3 py-2"
                >
                  <input
                    type="checkbox"
                    checked={c.enabled}
                    onChange={() => handleToggleConstraint(c.id)}
                    className="w-3.5 h-3.5 accent-cyan-500 shrink-0"
                    aria-label={`Toggle ${c.name}`}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <span className={`font-medium truncate ${c.enabled ? 'text-slate-100' : 'text-slate-500 line-through'}`}>
                        {c.name}
                      </span>
                      <span className={`text-[10px] font-mono ${c.hard ? 'text-rose-400' : 'text-amber-400'}`}>
                        {c.hard ? 'HARD' : 'SOFT'}
                      </span>
                    </div>
                  </div>
                  <input
                    type="number"
                    value={c.thresholdValue}
                    onChange={(e) => handleThresholdChange(c.id, Number(e.target.value) || 0)}
                    className="w-20 rounded border border-slate-700 bg-[#0b1224] px-1.5 py-1 text-right font-mono tabular-nums text-[11px] text-slate-200"
                    aria-label={`${c.name} threshold`}
                  />
                  <span className="text-[10px] text-slate-500 w-10 truncate">{c.unit}</span>
                  <button
                    type="button"
                    onClick={() => handleRemoveConstraint(c.id)}
                    title="Remove constraint"
                    className="p-1 text-slate-500 hover:text-rose-400 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>

            {/* Add Constraint Form */}
            <div className="pt-3 border-t border-slate-800/80 space-y-2">
              <div className="font-medium text-slate-300">Add Custom Constraint</div>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  placeholder="Constraint name"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  className="col-span-2 rounded-lg border border-slate-700 bg-[#080d1a] px-2.5 py-1.5 text-slate-100 placeholder-slate-500 outline-none focus:border-cyan-500"
                />
                <select
                  value={newCategory}
                  onChange={(e) => setNewCategory(e.target.value as ConstraintCategory)}
                  className="rounded-lg border border-slate-700 bg-[#080d1a] px-2 py-1.5 text-slate-100 outline-none"
                >
                  <option value="safety">Safety Margin (%)</option>
                  <option value="fuel">Fuel Limit (kg)</option>
                  <option value="budget">Budget Limit ($M)</option>
                  <option value="duration">Duration Limit (d)</option>
                  <option value="atmosphere">Atmosphere Tier</option>
                  <option value="tech">Tech Tier</option>
                </select>
                <input
                  type="number"
                  value={newThreshold}
                  onChange={(e) => setNewThreshold(Number(e.target.value) || 0)}
                  className="rounded-lg border border-slate-700 bg-[#080d1a] px-2 py-1.5 font-mono tabular-nums text-slate-100 outline-none"
                />
              </div>
              <div className="flex items-center justify-between pt-1">
                <label className="flex items-center gap-1.5 text-slate-400 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={newHard}
                    onChange={(e) => setNewHard(e.target.checked)}
                    className="accent-rose-500"
                  />
                  Hard constraint (blocks feasibility)
                </label>
                <button
                  type="button"
                  onClick={handleAddConstraint}
                  className="flex items-center gap-1 rounded-lg border border-cyan-500/40 bg-cyan-500/15 px-3 py-1.5 text-cyan-300 hover:bg-cyan-500/25 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Right: Feasibility Status, Valid Assignments & Violation Explanations */}
        <div className="xl:col-span-7 space-y-5">
          {/* Feasibility Banner */}
          <div className={`rounded-xl border p-5 ${result.feasible ? 'border-emerald-500/35 bg-emerald-950/20' : 'border-rose-500/35 bg-rose-950/20'}`}>
            <div className="flex items-start gap-3">
              {result.feasible ? (
                <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
              ) : (
                <XCircle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
              )}
              <div className="space-y-1 flex-1">
                <div className={`font-display text-base font-semibold ${result.feasible ? 'text-emerald-300' : 'text-rose-300'}`}>
                  {result.feasible ? 'Feasible Mission Solution Exists' : 'No Feasible Assignment Found'}
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">{result.summary}</p>
              </div>
            </div>

            <div className="mt-4 pt-3 border-t border-slate-800/80 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div>
                <div className="text-slate-400 text-[11px]">Search Nodes Visited</div>
                <div className="font-mono tabular-nums text-base font-semibold text-slate-100">{result.nodesVisited}</div>
              </div>
              <div>
                <div className="text-slate-400 text-[11px]">Backtracks</div>
                <div className="font-mono tabular-nums text-base font-semibold text-slate-100">{result.backtracks}</div>
              </div>
              <div>
                <div className="text-slate-400 text-[11px]">Domains Pruned</div>
                <div className="font-mono tabular-nums text-base font-semibold text-cyan-300">
                  {result.domainsPruned} / {result.initialDomainSize}
                </div>
              </div>
              <div>
                <div className="text-slate-400 text-[11px]">Solver Time</div>
                <div className="font-mono tabular-nums text-base font-semibold text-slate-100">{result.executionTimeMs} ms</div>
              </div>
            </div>
          </div>

          {/* Valid Assignments Table */}
          <div className="rounded-xl border border-slate-800/90 bg-[#0b1224] p-5">
            <h3 className="font-display text-sm font-semibold text-slate-100 mb-3">
              Valid Mission Assignments ({result.validAssignments.length})
            </h3>
            {result.validAssignments.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="border-b border-slate-800 text-slate-400">
                    <tr>
                      <th className="py-2 pr-2 font-medium">Spacecraft</th>
                      <th className="py-2 px-2 font-medium">Mode</th>
                      <th className="py-2 px-2 font-medium">Window</th>
                      <th className="py-2 px-2 font-medium text-right">Fuel (kg)</th>
                      <th className="py-2 px-2 font-medium text-right">Duration</th>
                      <th className="py-2 px-2 font-medium text-right">Cost ($M)</th>
                      <th className="py-2 pl-2 font-medium text-right">Score</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/70">
                    {result.validAssignments.map((a, idx) => (
                      <tr key={`${a.spacecraftId}-${a.propulsionMode}-${a.launchWindow}`} className={idx === 0 ? 'bg-emerald-500/8' : 'hover:bg-slate-800/40'}>
                        <td className="py-2.5 pr-2 font-medium text-slate-100 whitespace-nowrap">
                          {a.spacecraftName}
                        </td>
                        <td className="py-2.5 px-2 font-mono text-cyan-300">{a.propulsionMode}</td>
                        <td className="py-2.5 px-2 text-slate-300 whitespace-nowrap">{a.launchWindow}</td>
                        <td className="py-2.5 px-2 text-right font-mono tabular-nums text-slate-200">{a.fuelAllocatedKg.toLocaleString()}</td>
                        <td className="py-2.5 px-2 text-right font-mono tabular-nums text-slate-200">{a.durationDays} d</td>
                        <td className="py-2.5 px-2 text-right font-mono tabular-nums text-slate-200">${a.costMusd}M</td>
                        <td className="py-2.5 pl-2 text-right font-mono tabular-nums text-emerald-300 font-semibold">{a.score}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="text-xs text-slate-400">
                No spacecraft/mode/window combination satisfies all enabled hard constraints. Increase fuel, budget, or duration limits, or disable a blocking constraint to inspect solutions.
              </p>
            )}
          </div>

          {/* Violated Constraints Explanations */}
          <div className="rounded-xl border border-slate-800/90 bg-[#0b1224] p-5">
            <h3 className="font-display text-sm font-semibold text-slate-100 mb-3">
              Pruned Domains &amp; Violated Constraint Explanations ({result.violations.length})
            </h3>
            {result.violations.length > 0 ? (
              <div className="space-y-2.5 max-h-80 overflow-y-auto pr-1">
                {result.violations.map((v, i) => (
                  <div
                    key={`${v.constraintId}-${v.spacecraftId ?? i}`}
                    className="rounded-lg border border-slate-800 bg-[#080d1a] px-3.5 py-2.5 text-xs space-y-1"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 font-medium text-slate-100">
                        <AlertTriangle className={`w-3.5 h-3.5 shrink-0 ${v.severity === 'hard' ? 'text-rose-400' : 'text-amber-400'}`} />
                        <span>{v.constraintName}</span>
                        <span className="text-slate-500">·</span>
                        <span className="text-slate-400 font-normal">{v.spacecraftName ?? 'Global'}</span>
                      </div>
                      <span className={`font-mono text-[11px] ${v.severity === 'hard' ? 'text-rose-400' : 'text-amber-400'}`}>
                        {v.actualValue} (req {v.requiredValue})
                      </span>
                    </div>
                    <p className="text-slate-400 leading-relaxed">{v.explanation}</p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-emerald-400">
                Every tested combination passed all active constraints without conflicts.
              </p>
            )}
          </div>
        </div>
      </div>

      <ScientificNotice compact />
    </div>
  );
}
