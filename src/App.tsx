/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useState } from 'react';
import { GraduationCap, Menu, Orbit, RotateCcw } from 'lucide-react';
import { generateSeededInitialMissions } from './algorithms/missionPipeline';
import { AnalyticsView } from './components/AnalyticsView';
import { AssistantView } from './components/AssistantView';
import { AStarView } from './components/AStarView';
import { CSPView } from './components/CSPView';
import { DashboardView } from './components/DashboardView';
import { EducationalGuide } from './components/EducationalGuide';
import { GeneticView } from './components/GeneticView';
import { PlannerView } from './components/PlannerView';
import { ReportsView } from './components/ReportsView';
import { SidebarNav } from './components/SidebarNav';
import { SolarSystemView } from './components/SolarSystemView';
import { StarfieldBackground } from './components/StarfieldBackground';
import { MissionRecord, NavigationTab } from './types/mission';
import { clearSavedMissions, loadSavedMissions, persistMissions } from './utils/storage';

const VIEW_TITLES: Record<NavigationTab, { title: string; subtitle: string }> = {
  dashboard: {
    title: 'Mission Control Dashboard',
    subtitle: 'Interactive solar system simulation and computed mission optimization telemetry',
  },
  'solar-system': {
    title: 'Interactive 3D Solar System Explorer',
    subtitle: 'Sun, Mercury through Neptune, Saturn & Uranus rings, NASA facts, and animated spacecraft routes',
  },
  planner: {
    title: 'Integrated Mission Planner',
    subtitle: 'Configure spacecraft, fuel, budget, and objectives across A*, GA, and CSP',
  },
  astar: {
    title: 'A* Search Algorithm Module',
    subtitle: 'Interactive weighted grid pathfinding compared directly with Dijkstra',
  },
  genetic: {
    title: 'Genetic Algorithm Module',
    subtitle: 'Multi-objective evolutionary optimization with reproducible random seeds',
  },
  csp: {
    title: 'Constraint Satisfaction Module',
    subtitle: 'Backtracking search with constraint propagation and conflict diagnostics',
  },
  analytics: {
    title: 'Data Science Analytics',
    subtitle: 'Fuel & cost estimation, algorithm benchmarks, convergence curves, and CSV dataset',
  },
  assistant: {
    title: 'AI Mission Assistant',
    subtitle: 'Gemini-powered advisor grounded in your active mission telemetry and algorithms',
  },
  reports: {
    title: 'Mission Reports & Exports',
    subtitle: 'Generate PDF and CSV documentation for project evaluation and viva review',
  },
};

export default function App() {
  const [activeTab, setActiveTab] = useState<NavigationTab>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [educationalMode, setEducationalMode] = useState(false);

  // Initialize from localStorage if present, else compute fresh seeded baseline missions using real algorithms
  const [missions, setMissions] = useState<MissionRecord[]>(() => {
    const saved = loadSavedMissions();
    return saved ?? generateSeededInitialMissions();
  });

  const [selectedMissionId, setSelectedMissionId] = useState<string>(() => missions[1]?.id ?? missions[0]?.id ?? '');
  const [sharedOriginId, setSharedOriginId] = useState<string>(() => missions[1]?.originId ?? 'earth');
  const [sharedDestId, setSharedDestId] = useState<string>(() => missions[1]?.destinationId ?? 'mars');

  useEffect(() => {
    persistMissions(missions);
  }, [missions]);

  const activeMission = missions.find((m) => m.id === selectedMissionId) ?? missions[0];

  const handleRouteChange = (originId: string, destinationId: string) => {
    setSharedOriginId(originId);
    setSharedDestId(destinationId);
  };

  const handleMissionCreated = (mission: MissionRecord) => {
    setMissions((prev) => [mission, ...prev]);
    setSelectedMissionId(mission.id);
    setSharedOriginId(mission.originId);
    setSharedDestId(mission.destinationId);
  };

  const handleSelectMission = (mission: MissionRecord) => {
    setSelectedMissionId(mission.id);
    setSharedOriginId(mission.originId);
    setSharedDestId(mission.destinationId);
  };

  const handleDeleteMission = (missionId: string) => {
    setMissions((prev) => {
      if (prev.length <= 1) return prev;
      const next = prev.filter((m) => m.id !== missionId);
      if (selectedMissionId === missionId) {
        setSelectedMissionId(next[0].id);
      }
      return next;
    });
  };

  const handleResetSamples = () => {
    clearSavedMissions();
    const fresh = generateSeededInitialMissions();
    setMissions(fresh);
    setSelectedMissionId(fresh[1]?.id ?? fresh[0].id);
  };

  const meta = VIEW_TITLES[activeTab];

  return (
    <div className="min-h-screen bg-[#050811] text-slate-100 flex relative">
      <StarfieldBackground />

      <SidebarNav
        activeTab={activeTab}
        onSelect={setActiveTab}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        missionsCount={missions.length}
      />

      <div className="flex-1 flex flex-col min-w-0 relative z-10">
        {/* Clean single-row Top Header */}
        <header className="no-print sticky top-0 z-20 h-16 border-b border-slate-800/80 bg-[#060a16]/95 px-4 lg:px-7 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 rounded-lg border border-slate-800 text-slate-300 hover:bg-slate-800 cursor-pointer shrink-0"
            >
              <Menu className="w-4.5 h-4.5" />
            </button>
            <div className="min-w-0">
              <h1 className="font-display text-base sm:text-lg font-semibold text-slate-100 truncate">
                {meta.title}
              </h1>
              <p className="hidden sm:block text-xs text-slate-400 truncate">
                {meta.subtitle}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setEducationalMode((v) => !v)}
              title="Toggle educational simulation explanations and formulas"
              className={`flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                educationalMode
                  ? 'border-purple-500/50 bg-purple-500/18 text-purple-200'
                  : 'border-slate-800 text-slate-400 hover:text-slate-100 hover:bg-slate-800/70'
              }`}
            >
              <GraduationCap className="w-3.5 h-3.5" />
              <span className="hidden md:inline">Edu Mode: {educationalMode ? 'On' : 'Off'}</span>
            </button>
            <button
              type="button"
              onClick={handleResetSamples}
              title="Recompute baseline simulated missions"
              className="hidden sm:flex items-center gap-1.5 rounded-lg border border-slate-800 px-3 py-1.5 text-xs text-slate-400 hover:text-slate-100 hover:bg-slate-800/70 transition-colors cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset Data
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('planner')}
              className="flex items-center gap-1.5 rounded-lg bg-cyan-500 px-3.5 py-2 text-xs font-semibold text-slate-950 hover:bg-cyan-400 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Orbit className="w-3.5 h-3.5" />
              New Mission
            </button>
          </div>
        </header>

        {/* Main Workspace Viewport */}
        <main className="flex-1 p-4 sm:p-6 lg:p-7 max-w-[1600px] w-full mx-auto">
          {educationalMode && <EducationalGuide tab={activeTab} />}

          {activeTab === 'dashboard' && activeMission && (
            <DashboardView
              missions={missions}
              activeMission={activeMission}
              onSelectMission={handleSelectMission}
              onDeleteMission={handleDeleteMission}
              onNavigate={setActiveTab}
            />
          )}
          {activeTab === 'solar-system' && (
            <SolarSystemView
              originId={sharedOriginId}
              destinationId={sharedDestId}
              waypointIds={
                activeMission?.originId === sharedOriginId && activeMission?.destinationId === sharedDestId
                  ? activeMission.ga.bestIndividual.genes.waypointIds
                  : []
              }
              onChangeRoute={handleRouteChange}
              onNavigate={setActiveTab}
            />
          )}
          {activeTab === 'planner' && (
            <PlannerView
              initialOriginId={sharedOriginId}
              initialDestId={sharedDestId}
              onChangeRoute={handleRouteChange}
              onMissionCreated={handleMissionCreated}
              onNavigate={setActiveTab}
            />
          )}
          {activeTab === 'astar' && (
            <AStarView
              initialOriginId={activeMission?.originId ?? 'earth'}
              initialDestId={activeMission?.destinationId ?? 'mars'}
            />
          )}
          {activeTab === 'genetic' && <GeneticView />}
          {activeTab === 'csp' && <CSPView />}
          {activeTab === 'analytics' && activeMission && (
            <AnalyticsView
              missions={missions}
              activeMission={activeMission}
              onSelectMission={handleSelectMission}
            />
          )}
          {activeTab === 'assistant' && activeMission && (
            <AssistantView
              activeMission={activeMission}
              missions={missions}
              onSelectMission={handleSelectMission}
              educationalMode={educationalMode}
            />
          )}
          {activeTab === 'reports' && activeMission && (
            <ReportsView
              missions={missions}
              activeMission={activeMission}
              onSelectMission={handleSelectMission}
            />
          )}
        </main>
      </div>
    </div>
  );
}
