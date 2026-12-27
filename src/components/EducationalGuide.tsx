import { GraduationCap } from 'lucide-react';
import { NavigationTab } from '../types/mission';

interface EducationalGuideProps {
  tab: NavigationTab;
}

const GUIDE_CONTENT: Record<NavigationTab, { title: string; formula: string; explanation: string; vivaTip: string }> = {
  dashboard: {
    title: 'Educational Overview: Integrated Optimization Pipeline',
    formula: 'Mission Plan = CSP( GA( A*( Grid ) ) )',
    explanation:
      'The 3D Solar System shows compressed orbital positions and animated mission arcs to visualize spacecraft transfers. Actual route costs and KPI metrics are computed locally by the three real AI algorithms.',
    vivaTip: 'Click any planet in the 3D scene to inspect its simulated gravity, AU radius, and required spacecraft tier.',
  },
  'solar-system': {
    title: 'Educational Explorer: Solar System vs. Transfer Simulation',
    formula: 'All 8 Planets (Mercury -> Neptune) + Curved Visual Transfer Arc',
    explanation:
      'Planetary physical facts (radius, AU distance, orbital & rotation periods) come from NASA’s Planetary Fact Sheet, while 3D orbital radii and visual spacecraft arcs are compressed for interactive clarity.',
    vivaTip: 'Click Uranus to observe its extreme 97.77° axial tilt, then select Earth and Mars to launch them straight into the Mission Planner.',
  },
  planner: {
    title: 'Educational Concept: Multi-Stage Optimization',
    formula: 'Grid Cost -> Evolutionary Search -> Feasibility Check',
    explanation:
      'First, A* finds the lowest-cost obstacle-free grid path. Next, the Genetic Algorithm evolves throttle, reserve margin, and waypoints using that path cost. Finally, the CSP solver verifies every hard limit.',
    vivaTip: 'Try assigning a Tier-1 spacecraft to Europa or picking the "Polaris (In Refit)" shuttle to demonstrate CSP infeasibility detection.',
  },
  astar: {
    title: 'Educational Concept: Informed vs. Uninformed Search',
    formula: 'f(n) = g(n) + h(n)   vs   Dijkstra: h(n) = 0',
    explanation:
      'A* combines exact accumulated cost g(n) with an admissible heuristic h(n) that never overestimates distance to the goal. Both algorithms guarantee the optimal path, but A* focuses expansion toward the destination.',
    vivaTip: 'Paint a wall of Asteroid obstacles and animate both A* and Dijkstra to show why heuristic guidance saves 40–65% of explored nodes.',
  },
  genetic: {
    title: 'Educational Concept: Evolutionary Multi-Objective Optimization',
    formula: 'Fitness = w1·Fuel + w2·Duration + w3·Cost + w4·Route − Penalty',
    explanation:
      'Each chromosome encodes waypoints, throttle, trajectory curve, fuel reserve, and launch offset. Selection favors fitter plans, crossover blends parent parameters, mutation preserves diversity, and elitism prevents regression.',
    vivaTip: 'Run the same random seed twice to prove 100% deterministic reproducibility via the Mulberry32 PRNG.',
  },
  csp: {
    title: 'Educational Concept: Backtracking & Forward Checking',
    formula: 'X = {Spacecraft, PropulsionMode, LaunchWindow}',
    explanation:
      'Unary constraint propagation removes invalid spacecraft before search starts. During backtracking DFS, forward checking skips doomed branches early so fewer search nodes are visited while keeping identical valid solutions.',
    vivaTip: 'Toggle "Constraint Propagation" off and on while watching Search Nodes Visited drop dramatically.',
  },
  analytics: {
    title: 'Educational Concept: Empirical Algorithm Benchmarking',
    formula: 'Nodes Saved % = (Dijkstra − A*) / Dijkstra × 100',
    explanation:
      'Real mission runs are aggregated into cost breakdowns (launch + propellant + operations + tracking), search effort ratios, execution timings (ms), and convergence trajectories exportable as CSV.',
    vivaTip: 'Use the What-If Fuel & Cost Estimator below to compare how payload mass shifts optimal spacecraft economics.',
  },
  assistant: {
    title: 'Educational Concept: Telemetry-Grounded AI Explanation',
    formula: 'Prompt + Active A*/GA/CSP Telemetry -> Gemini API',
    explanation:
      'Instead of giving generic space trivia, the backend attaches the selected mission’s exact calculated metrics to the system instruction so Gemini explains real algorithm trade-offs.',
    vivaTip: 'Ask "Why did A* explore fewer nodes than Dijkstra here?" to get a viva-ready explanation referencing exact node counts.',
  },
  reports: {
    title: 'Educational Concept: Reproducible Scientific Reporting',
    formula: 'PDF Report + Raw CSV + Random Seed Archive',
    explanation:
      'Every exported PDF and CSV records the random seed, heuristic type, GA hyperparameters, CSP pruning statistics, and an explicit disclaimer contrasting the simulation with real astrodynamics.',
    vivaTip: 'Export both the full runs CSV and a single-mission GA convergence CSV for inclusion in your thesis appendix.',
  },
};

export function EducationalGuide({ tab }: EducationalGuideProps) {
  const guide = GUIDE_CONTENT[tab];
  return (
    <div className="mb-5 rounded-xl border border-purple-500/35 bg-[#120d26]/90 px-4 py-3.5 text-xs">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-2.5 flex-1 min-w-[260px]">
          <GraduationCap className="w-4.5 h-4.5 text-purple-300 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-display font-semibold text-purple-200">{guide.title}</span>
              <code className="font-mono text-[10px] text-cyan-300 bg-slate-900/80 border border-slate-700/80 px-1.5 py-0.5 rounded">
                {guide.formula}
              </code>
            </div>
            <p className="text-slate-300 leading-relaxed">{guide.explanation}</p>
            <p className="text-[11px] text-purple-200/80">
              <span className="font-semibold text-purple-200">Demo tip:</span> {guide.vivaTip}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
