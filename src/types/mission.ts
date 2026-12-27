export type NavigationTab =
  | 'dashboard'
  | 'solar-system'
  | 'planner'
  | 'astar'
  | 'genetic'
  | 'csp'
  | 'analytics'
  | 'assistant'
  | 'reports';

export interface GridCoord {
  x: number;
  y: number;
}

export interface CelestialBody {
  id: string;
  name: string;
  type: 'star' | 'terrestrial' | 'moon' | 'dwarf' | 'gas-giant' | 'ice-giant';
  orbitRadiusAU: number; // Real semi-major axis in AU (approx)
  visualOrbitRadius: number; // Scaled 3D orbital radius
  visualRadius: number; // Scaled 3D planet radius
  orbitSpeed: number; // Visual angular velocity multiplier
  initialAngle: number; // Radians
  color: string;
  accentColor: string;
  gridCoord: GridCoord; // Position on the 24x16 A* educational grid
  distanceFromEarthMkm: number; // Approximate mean transfer distance (simulated baseline)
  baseDeltaVKms: number; // Simplified delta-v budget estimate
  minTechTier: 1 | 2 | 3; // Required spacecraft capability tier
  atmosphere: boolean;
  gravityMs2: number;
  meanRadiusKm?: number; // NASA Planetary Fact Sheet mean radius
  distanceFromSunLabel?: string; // Formatted mean heliocentric distance
  orbitalPeriodLabel?: string; // Sidereal orbital period
  rotationPeriodLabel?: string; // Sidereal rotation period
  axialTiltDeg?: number; // Obliquity in degrees
  spinSpeed?: number; // Relative visual spin speed
  description: string;
  hazards: string;
}

export interface Spacecraft {
  id: string;
  name: string;
  role: string;
  propulsion: string;
  techTier: 1 | 2 | 3;
  maxFuelKg: number;
  fuelEfficiency: number; // km per kg factor (simulated index)
  cruiseSpeedIndex: number; // Relative speed multiplier
  payloadCapacityKg: number;
  crewCapacity: number;
  dailyOpsCostMusd: number; // Million USD per simulated day
  launchCostMusd: number;
  reliability: number; // 0..1
  maxRangeMkm: number;
  available: boolean;
  description: string;
}

export type CellType = 'empty' | 'obstacle' | 'nebula' | 'gravity-well' | 'radiation';

export type HeuristicType = 'manhattan' | 'euclidean' | 'octile';

export interface GridConfig {
  cols: number;
  rows: number;
  start: GridCoord;
  goal: GridCoord;
  cells: CellType[][]; // [y][x]
  allowDiagonal: boolean;
  cardinalCost: number;
  diagonalCost: number;
  nebulaCost: number;
  gravityCost: number;
  radiationCost: number;
  heuristic: HeuristicType;
}

export interface PathSearchResult {
  algorithm: 'astar' | 'dijkstra';
  found: boolean;
  path: GridCoord[];
  exploredOrder: GridCoord[];
  nodesExplored: number;
  frontierPeak: number;
  totalCost: number;
  pathLength: number;
  executionTimeMs: number;
  heuristicUsed: HeuristicType | 'none';
  optimal: boolean;
  fuelEstimateKg: number;
  durationDays: number;
}

export interface PathComparisonResult {
  astar: PathSearchResult;
  dijkstra: PathSearchResult;
  speedupRatio: number;
  nodesSaved: number;
  nodesSavedPct: number;
}

export type SelectionMethod = 'tournament' | 'roulette' | 'rank';

export interface GAObjectives {
  fuelWeight: number;
  durationWeight: number;
  costWeight: number;
  routeWeight: number;
}

export interface GAConfig {
  populationSize: number;
  generations: number;
  mutationRate: number; // 0..1
  crossoverRate: number; // 0..1
  elitismCount: number;
  selectionMethod: SelectionMethod;
  seed: number;
  originId: string;
  destinationId: string;
  spacecraftId: string;
  objectives: GAObjectives;
  availableFuelKg: number;
  maxBudgetMusd: number;
  maxDurationDays: number;
  pathBaseCost: number; // Linked from A* cost if provided
}

export interface MissionGene {
  waypointIds: string[]; // Optional intermediate gravity-assist or refueling stops (0-2)
  cruiseThrottle: number; // 0.65..1.35
  fuelMarginPct: number; // 0.05..0.30
  trajectoryCurve: number; // 0.0..1.0 (0 = Hohmann-like slow/efficient, 1 = fast/costly transfer)
  launchWindowOffsetDays: number; // 0..60
  payloadAllocationKg: number; // 100..capacity
}

export interface IndividualMetrics {
  fuelConsumptionKg: number;
  durationDays: number;
  estimatedCostMusd: number;
  routeEfficiency: number; // 0..100 score
  optimizationScore: number; // 0..100 normalized score
  distanceMkm: number;
  feasible: boolean;
}

export interface GAIndividual {
  genes: MissionGene;
  metrics: IndividualMetrics;
  fitness: number; // Higher is better
}

export interface GAGenerationSnapshot {
  generation: number;
  bestFitness: number;
  avgFitness: number;
  worstFitness: number;
  bestFuelKg: number;
  bestDurationDays: number;
  bestCostMusd: number;
  bestScore: number;
  diversity: number; // Standard deviation of fitness
}

export interface GAResult {
  config: GAConfig;
  bestIndividual: GAIndividual;
  initialBestIndividual: GAIndividual;
  history: GAGenerationSnapshot[];
  executionTimeMs: number;
  improvementPct: number;
  evaluationsCount: number;
  convergenceGeneration: number;
}

export type ConstraintCategory =
  | 'fuel'
  | 'budget'
  | 'duration'
  | 'payload'
  | 'crew'
  | 'range'
  | 'tech'
  | 'availability'
  | 'safety'
  | 'atmosphere';

export interface MissionConstraint {
  id: string;
  name: string;
  description: string;
  category: ConstraintCategory;
  enabled: boolean;
  hard: boolean; // Hard constraints block feasibility; soft generate warnings
  thresholdValue: number;
  unit: string;
  custom?: boolean;
}

export interface CSPRequest {
  originId: string;
  destinationId: string;
  preferredSpacecraftId?: string;
  availableFuelKg: number;
  maxBudgetMusd: number;
  maxDurationDays: number;
  requiredPayloadKg: number;
  requiredCrew: number;
  routeDistanceMkm: number;
  estimatedFuelKg: number;
  estimatedCostMusd: number;
  estimatedDurationDays: number;
  minSafetyMarginPct: number;
  constraints: MissionConstraint[];
  useConstraintPropagation: boolean;
  availablePropulsionModes: ('eco' | 'balanced' | 'fast')[];
  availableLaunchWindows: ('Q1 Optimal' | 'Q2 Standard' | 'Q3 Backup' | 'Q4 Extended')[];
}

export interface CSPAssignment {
  spacecraftId: string;
  spacecraftName: string;
  propulsionMode: 'eco' | 'balanced' | 'fast';
  launchWindow: 'Q1 Optimal' | 'Q2 Standard' | 'Q3 Backup' | 'Q4 Extended';
  fuelAllocatedKg: number;
  durationDays: number;
  costMusd: number;
  payloadKg: number;
  crewAssigned: number;
  safetyMarginPct: number;
  score: number;
}

export interface CSPViolation {
  constraintId: string;
  constraintName: string;
  category: ConstraintCategory;
  severity: 'hard' | 'soft';
  actualValue: string;
  requiredValue: string;
  explanation: string;
  spacecraftId?: string;
  spacecraftName?: string;
}

export interface CSPResult {
  feasible: boolean;
  bestAssignment: CSPAssignment | null;
  validAssignments: CSPAssignment[];
  violations: CSPViolation[];
  nodesVisited: number;
  backtracks: number;
  domainsPruned: number;
  initialDomainSize: number;
  prunedDomainSize: number;
  executionTimeMs: number;
  propagationUsed: boolean;
  summary: string;
}

export interface MissionPlanInput {
  name: string;
  originId: string;
  destinationId: string;
  spacecraftId: string;
  availableFuelKg: number;
  maxBudgetMusd: number;
  maxDurationDays: number;
  requiredPayloadKg: number;
  requiredCrew: number;
  seed: number;
  objectives: GAObjectives;
}

export interface MissionRecord {
  id: string;
  name: string;
  createdAt: string;
  originId: string;
  destinationId: string;
  spacecraftId: string;
  spacecraftName: string;
  status: 'Active' | 'Completed' | 'Planned' | 'Infeasible';
  seed: number;
  availableFuelKg: number;
  maxBudgetMusd: number;
  maxDurationDays: number;
  requiredPayloadKg: number;
  requiredCrew: number;
  objectives: GAObjectives;
  astar: PathSearchResult;
  dijkstra: PathSearchResult;
  ga: GAResult;
  csp: CSPResult;
  optimizationScore: number;
  estimatedFuelKg: number;
  estimatedDurationDays: number;
  estimatedCostMusd: number;
  simulatedLabel: string;
  isDefaultSample?: boolean;
}
