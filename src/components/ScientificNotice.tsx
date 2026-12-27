import { BookOpen, Info } from 'lucide-react';
import { SCIENTIFIC_ASSUMPTIONS } from '../data/spaceCatalog';
import { useState } from 'react';

interface ScientificNoticeProps {
  compact?: boolean;
  defaultExpanded?: boolean;
}

const MODEL_COMPARISON = [
  {
    aspect: 'Orbital Geometry',
    simulated: 'Coplanar circular visual orbits & compressed AU radii for readable 3D display.',
    realWorld: 'Elliptical Keplerian orbits with eccentricity, inclination, axial tilt & ephemerides.',
  },
  {
    aspect: 'Route Pathfinding',
    simulated: '24×16 discrete grid with static asteroid, nebula, gravity-well & radiation costs.',
    realWorld: 'Continuous N-body / patched-conic trajectories, Lambert solvers & moving launch windows.',
  },
  {
    aspect: 'Propellant & Fuel',
    simulated: 'Polynomial scaling combining spacecraft efficiency, throttle, and reserve margin.',
    realWorld: 'Tsiolkovsky rocket equation (Δv = Isp·g0·ln(m0/mf)) across staged burns & boil-off.',
  },
  {
    aspect: 'Gravity Assists',
    simulated: 'Fixed heuristic fuel-savings multiplier applied when GA selects intermediate waypoints.',
    realWorld: 'Precise hyperbolic flyby B-plane targeting relative to planetary orbital velocity vectors.',
  },
];

export function ScientificNotice({ compact = false, defaultExpanded = false }: ScientificNoticeProps) {
  const [expanded, setExpanded] = useState(defaultExpanded);

  return (
    <div className="rounded-lg border border-slate-800 bg-[#0b1224] px-4 py-3 text-xs text-slate-300">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-start gap-2.5 min-w-0 flex-1">
          <Info className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" />
          <p className="leading-relaxed text-slate-300">
            <span className="font-semibold text-slate-100">Simulated Route vs. Real Orbital Mechanics:</span>{' '}
            This platform uses simplified educational models for deterministic algorithm benchmarking (A*, GA, CSP)—not physically accurate interplanetary ephemerides or trajectory flight plans.
          </p>
        </div>
        {!compact && (
          <button
            type="button"
            onClick={() => setExpanded((prev) => !prev)}
            className="text-cyan-400 hover:text-cyan-300 font-medium whitespace-nowrap shrink-0 px-2 py-1 rounded hover:bg-slate-800/70 transition-colors cursor-pointer"
          >
            {expanded ? 'Hide Comparison' : 'Compare Model vs Reality'}
          </button>
        )}
      </div>

      {expanded && !compact && (
        <div className="mt-4 pt-3.5 border-t border-slate-800 space-y-4">
          <div className="overflow-x-auto">
            <table className="w-full text-[11px] text-left border border-slate-800/90">
              <thead className="bg-[#080d1a] text-slate-400 border-b border-slate-800">
                <tr>
                  <th className="py-2 px-3 font-medium">Dimension</th>
                  <th className="py-2 px-3 font-medium text-purple-300">Educational Simulation (This App)</th>
                  <th className="py-2 px-3 font-medium text-cyan-300">Real Astrodynamics (NASA / JPL)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {MODEL_COMPARISON.map((row) => (
                  <tr key={row.aspect}>
                    <td className="py-2 px-3 font-medium text-slate-200 whitespace-nowrap">{row.aspect}</td>
                    <td className="py-2 px-3 text-slate-400">{row.simulated}</td>
                    <td className="py-2 px-3 text-slate-300">{row.realWorld}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {SCIENTIFIC_ASSUMPTIONS.map((item) => (
              <div key={item.title} className="space-y-1 flex gap-2">
                <BookOpen className="w-3.5 h-3.5 text-slate-500 shrink-0 mt-0.5" />
                <div>
                  <div className="font-semibold text-slate-100">{item.title}</div>
                  <p className="text-slate-400 leading-relaxed">{item.detail}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
