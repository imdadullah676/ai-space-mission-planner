import {
  BarChart3,
  Compass,
  Dna,
  FileText,
  GitBranch,
  Globe,
  LayoutDashboard,
  Orbit,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import { NavigationTab } from '../types/mission';

interface NavItem {
  id: NavigationTab;
  label: string;
  subtitle: string;
  icon: typeof LayoutDashboard;
}

const NAV_ITEMS: NavItem[] = [
  { id: 'dashboard', label: 'Mission Control', subtitle: 'KPIs & mission overview', icon: LayoutDashboard },
  { id: 'solar-system', label: '3D Solar System', subtitle: 'All 8 planets & spacecraft', icon: Globe },
  { id: 'planner', label: 'Mission Planner', subtitle: 'Run all 3 algorithms', icon: Compass },
  { id: 'astar', label: 'A* Pathfinding', subtitle: 'Grid search vs Dijkstra', icon: GitBranch },
  { id: 'genetic', label: 'Genetic Optimizer', subtitle: 'Multi-objective GA', icon: Dna },
  { id: 'csp', label: 'CSP Validator', subtitle: 'Constraints & backtracking', icon: ShieldCheck },
  { id: 'analytics', label: 'Data Analytics', subtitle: 'Fuel, cost & benchmarks', icon: BarChart3 },
  { id: 'assistant', label: 'AI Assistant', subtitle: 'Gemini mission advisor', icon: Sparkles },
  { id: 'reports', label: 'Mission Reports', subtitle: 'PDF & CSV exports', icon: FileText },
];

interface SidebarNavProps {
  activeTab: NavigationTab;
  onSelect: (tab: NavigationTab) => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  missionsCount: number;
}

export function SidebarNav({
  activeTab,
  onSelect,
  mobileOpen,
  onCloseMobile,
  missionsCount,
}: SidebarNavProps) {
  const handlePick = (tab: NavigationTab) => {
    onSelect(tab);
    onCloseMobile();
  };

  const content = (
    <div className="flex h-full flex-col bg-[#080d1a] border-r border-slate-800/80">
      {/* Brand mark */}
      <div className="flex items-center justify-between gap-3 px-5 h-16 border-b border-slate-800/80 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-lg bg-cyan-500/15 border border-cyan-500/35 flex items-center justify-center shrink-0">
            <Orbit className="w-4.5 h-4.5 text-cyan-400" />
          </div>
          <div className="min-w-0">
            <div className="font-display font-bold text-sm tracking-wide text-slate-100 truncate">
              Space Mission Planner
            </div>
            <div className="text-[11px] text-slate-400 truncate">
              AI Optimization System
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close navigation menu"
          className="lg:hidden p-1.5 rounded-md text-slate-400 hover:text-slate-100 hover:bg-slate-800 cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Navigation links */}
      <nav className="flex-1 overflow-y-auto py-4 px-3 space-y-1" aria-label="Main navigation">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handlePick(item.id)}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-left transition-colors cursor-pointer ${
                active
                  ? 'bg-cyan-500/12 text-cyan-300 border border-cyan-500/30'
                  : 'text-slate-300 border border-transparent hover:bg-slate-800/55 hover:text-slate-100'
              }`}
            >
              <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-cyan-400' : 'text-slate-400'}`} />
              <div className="min-w-0 flex-1">
                <div className="text-sm font-medium leading-tight truncate">{item.label}</div>
                <div className={`text-[11px] leading-tight mt-0.5 truncate ${active ? 'text-cyan-300/75' : 'text-slate-500'}`}>
                  {item.subtitle}
                </div>
              </div>
            </button>
          );
        })}
      </nav>

      {/* Subtle footer metadata */}
      <div className="px-5 py-4 border-t border-slate-800/80 text-[11px] text-slate-400 space-y-1.5 shrink-0">
        <div className="flex items-center justify-between">
          <span>Saved Simulations</span>
          <span className="font-mono tabular-nums text-slate-200">{missionsCount}</span>
        </div>
        <div className="text-slate-500 leading-snug">
          BS Data Science FYP · A*, GA &amp; CSP
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop persistent sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 h-screen sticky top-0 z-30">
        {content}
      </aside>

      {/* Mobile slide-over drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/70"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative w-72 max-w-[85vw] h-full z-10 shadow-2xl">
            {content}
          </aside>
        </div>
      )}
    </>
  );
}
