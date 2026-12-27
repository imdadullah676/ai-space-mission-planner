import { useState } from 'react';
import { Compass, Crosshair, Globe, RotateCcw } from 'lucide-react';
import {
  CELESTIAL_BODIES,
  estimateInterplanetaryDistance,
  getBodyById,
  SUN_BODY,
} from '../data/spaceCatalog';
import { CelestialBody, NavigationTab } from '../types/mission';
import { ScientificNotice } from './ScientificNotice';
import { SolarSystem3D } from './SolarSystem3D';

interface SolarSystemViewProps {
  originId: string;
  destinationId: string;
  waypointIds?: string[];
  onChangeRoute: (originId: string, destinationId: string) => void;
  onNavigate: (tab: NavigationTab) => void;
}

const ALL_SELECTABLE_BODIES: CelestialBody[] = [
  SUN_BODY,
  ...CELESTIAL_BODIES,
];

const NAVIGABLE_BODIES = CELESTIAL_BODIES;

export function SolarSystemView({
  originId,
  destinationId,
  waypointIds = [],
  onChangeRoute,
  onNavigate,
}: SolarSystemViewProps) {
  const [inspectedBody, setInspectedBody] = useState<CelestialBody>(() => getBodyById(destinationId));
  const [focusedBodyId, setFocusedBodyId] = useState<string | null>(null);
  const [progress01, setProgress01] = useState(0);
  const [resetSignal, setResetSignal] = useState(0);

  const origin = getBodyById(originId);
  const dest = getBodyById(destinationId);
  const distMkm = estimateInterplanetaryDistance(originId, destinationId);
  const estDurationDays =
    originId === destinationId
      ? 0
      : Number((Math.pow(distMkm + 4, 0.72) * 3.15).toFixed(1));

  const handleSelectFromMenu = (body: CelestialBody) => {
    setInspectedBody(body);
    setFocusedBodyId(body.id);
  };

  const handleCanvasSelect = (body: CelestialBody) => {
    setInspectedBody(body);
    setFocusedBodyId(null);
  };

  const handleSetOrigin = (bodyId: string) => {
    if (bodyId === 'sun') return;
    if (bodyId === destinationId) {
      onChangeRoute(bodyId, originId);
    } else {
      onChangeRoute(bodyId, destinationId);
    }
    setResetSignal((n) => n + 1);
  };

  const handleSetDestination = (bodyId: string) => {
    if (bodyId === 'sun') return;
    if (bodyId === originId) {
      onChangeRoute(destinationId, bodyId);
    } else {
      onChangeRoute(originId, bodyId);
    }
    setResetSignal((n) => n + 1);
  };

  return (
    <div className="space-y-5">
      {/* Planet Selection Menu Bar */}
      <div className="rounded-xl border border-slate-800/90 bg-[#0b1224] px-4 py-3 flex items-center gap-2 overflow-x-auto">
        <span className="text-[11px] font-medium text-slate-400 whitespace-nowrap shrink-0 mr-1">
          Inspect Body:
        </span>
        {ALL_SELECTABLE_BODIES.map((body) => {
          const isInspected = inspectedBody.id === body.id;
          const isOrigin = body.id === originId;
          const isDest = body.id === destinationId;
          return (
            <button
              key={body.id}
              type="button"
              onClick={() => handleSelectFromMenu(body)}
              className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                isInspected
                  ? 'border-cyan-500/55 bg-cyan-500/15 text-slate-100'
                  : isOrigin
                  ? 'border-cyan-500/35 bg-[#080d1a] text-cyan-300'
                  : isDest
                  ? 'border-purple-500/40 bg-[#080d1a] text-purple-300'
                  : 'border-slate-800 bg-[#080d1a] text-slate-400 hover:text-slate-100 hover:border-slate-700'
              }`}
            >
              <span
                className="w-2.5 h-2.5 rounded-full shrink-0"
                style={{ backgroundColor: body.color }}
              />
              <span>{body.name}</span>
            </button>
          );
        })}
      </div>

      {/* Main 3D Stage + Right Planet Facts & Mission Control Panel */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-stretch">
        <div className="xl:col-span-9 flex flex-col">
          <SolarSystem3D
            originId={originId}
            destinationId={destinationId}
            waypointIds={waypointIds}
            focusedBodyId={focusedBodyId}
            onSelectBody={handleCanvasSelect}
            onMissionProgress={setProgress01}
            estimatedDurationDays={estDurationDays}
            heightClass="h-[520px] xl:h-[640px]"
            showProgressBar
            externalResetSignal={resetSignal}
          />
        </div>

        {/* Right Side: Planet Info Card + Mission Route Control */}
        <div className="xl:col-span-3 flex flex-col gap-4">
          {/* Selected Planet Information Card (NASA Planetary Fact Sheet) */}
          <div className="rounded-xl border border-slate-800/90 bg-[#0b1224] p-5 space-y-4 flex-1">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span
                  className="w-4 h-4 rounded-full shrink-0 border border-white/20"
                  style={{ backgroundColor: inspectedBody.color }}
                />
                <div>
                  <h2 className="font-display text-lg font-bold text-slate-100 leading-tight">
                    {inspectedBody.name}
                  </h2>
                  <div className="text-[11px] text-slate-400 capitalize">
                    {inspectedBody.type.replace('-', ' ')}
                    {inspectedBody.id !== 'sun' && ` · Tier ${inspectedBody.minTechTier}`}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setFocusedBodyId(inspectedBody.id)}
                title="Focus 3D camera on this body"
                className="p-1.5 rounded-lg border border-slate-700 bg-[#080d1a] text-slate-300 hover:text-cyan-300 hover:border-cyan-500/40 cursor-pointer"
              >
                <Crosshair className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="divide-y divide-slate-800/80 border-y border-slate-800/80 text-xs">
              <div className="py-2 flex justify-between gap-2">
                <span className="text-slate-400">Mean Radius</span>
                <span className="font-mono tabular-nums text-slate-100 text-right">
                  {inspectedBody.meanRadiusKm ? `${inspectedBody.meanRadiusKm.toLocaleString()} km` : '—'}
                </span>
              </div>
              <div className="py-2 flex justify-between gap-2">
                <span className="text-slate-400">Distance from Sun</span>
                <span className="font-mono tabular-nums text-slate-100 text-right text-[11px]">
                  {inspectedBody.distanceFromSunLabel ?? `${inspectedBody.orbitRadiusAU} AU`}
                </span>
              </div>
              <div className="py-2 flex justify-between gap-2">
                <span className="text-slate-400">Orbital Period</span>
                <span className="font-mono tabular-nums text-slate-100 text-right text-[11px]">
                  {inspectedBody.orbitalPeriodLabel ?? '—'}
                </span>
              </div>
              <div className="py-2 flex justify-between gap-2">
                <span className="text-slate-400">Rotation Period</span>
                <span className="font-mono tabular-nums text-slate-100 text-right text-[11px]">
                  {inspectedBody.rotationPeriodLabel ?? '—'}
                </span>
              </div>
              <div className="py-2 flex justify-between gap-2">
                <span className="text-slate-400">Surface Gravity</span>
                <span className="font-mono tabular-nums text-slate-100">
                  {inspectedBody.gravityMs2} m/s²
                </span>
              </div>
            </div>

            <p className="text-xs text-slate-300 leading-relaxed">
              {inspectedBody.description}
            </p>

            {inspectedBody.id !== 'sun' && (
              <div className="grid grid-cols-2 gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => handleSetOrigin(inspectedBody.id)}
                  className={`rounded-lg border px-2.5 py-2 text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    inspectedBody.id === originId
                      ? 'border-cyan-500/60 bg-cyan-500/20 text-cyan-200'
                      : 'border-slate-700 bg-[#080d1a] text-slate-200 hover:border-cyan-500/40'
                  }`}
                >
                  Set Departure
                </button>
                <button
                  type="button"
                  onClick={() => handleSetDestination(inspectedBody.id)}
                  className={`rounded-lg border px-2.5 py-2 text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    inspectedBody.id === destinationId
                      ? 'border-purple-500/60 bg-purple-500/20 text-purple-200'
                      : 'border-slate-700 bg-[#080d1a] text-slate-200 hover:border-purple-500/40'
                  }`}
                >
                  Set Destination
                </button>
              </div>
            )}

            <div className="text-[10px] text-slate-500 leading-snug">
              Physical data sourced from NASA Planetary Fact Sheet (rounded for display).
            </div>
          </div>

          {/* Spacecraft Route Mission Control Card */}
          <div className="rounded-xl border border-slate-800/90 bg-[#0b1224] p-5 space-y-3 text-xs">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 font-display text-sm font-semibold text-slate-100">
                <Globe className="w-4 h-4 text-cyan-400" />
                Route Simulation
              </div>
              <button
                type="button"
                onClick={() => setResetSignal((n) => n + 1)}
                title="Reset spacecraft progress"
                className="text-[11px] text-slate-400 hover:text-slate-100 flex items-center gap-1 cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" /> Reset
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <label className="space-y-1">
                <span className="text-[11px] text-cyan-400">Departure</span>
                <select
                  value={originId}
                  onChange={(e) => handleSetOrigin(e.target.value)}
                  className="w-full rounded-lg border border-slate-700 bg-[#080d1a] px-2 py-1.5 text-slate-100 outline-none focus:border-cyan-500"
                >
                  {NAVIGABLE_BODIES.map((b) => (
                    <option key={b.id} value={b.id}>{b.name}</option>
                  ))}
                </select>
              </label>

              <label className="space-y-1">
                <span className="text-[11px] text-purple-400">Destination</span>
                <select
                  value={destinationId}
                  onChange={(e) => handleSetDestination(e.target.value)}
                  className="w-full rounded-lg border border-slate-700 bg-[#080d1a] px-2 py-1.5 text-slate-100 outline-none focus:border-purple-500"
                >
                  {NAVIGABLE_BODIES.map((b) => (
                    <option key={b.id} value={b.id}>{b.name}</option>
                  ))}
                </select>
              </label>
            </div>

            <div className="flex justify-between pt-1 font-mono tabular-nums text-[11px]">
              <span className="text-slate-400">Sim. Distance: <strong className="text-slate-200">{distMkm} Mkm</strong></span>
              <span className="text-slate-400">Progress: <strong className="text-cyan-300">{Math.round(progress01 * 100)}%</strong></span>
            </div>
            <div className="font-mono tabular-nums text-[11px] text-slate-400">
              Est. Duration: <strong className="text-slate-100">{estDurationDays} days</strong>
              {' '}({origin.name} → {dest.name})
            </div>

            <button
              type="button"
              onClick={() => onNavigate('planner')}
              className="w-full flex items-center justify-center gap-1.5 rounded-lg bg-cyan-500 px-3 py-2 text-xs font-semibold text-slate-950 hover:bg-cyan-400 transition-colors cursor-pointer"
            >
              <Compass className="w-3.5 h-3.5" />
              Optimize Route in Mission Planner
            </button>
          </div>
        </div>
      </div>

      <ScientificNotice />
    </div>
  );
}
