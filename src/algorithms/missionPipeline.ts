import {
  createDefaultGrid,
  DEFAULT_CONSTRAINTS,
  estimateInterplanetaryDistance,
  getSpacecraftById,
} from '../data/spaceCatalog';
import { MissionConstraint, MissionPlanInput, MissionRecord } from '../types/mission';
import { compareAStarAndDijkstra } from './astar';
import { solveMissionCSP } from './cspSolver';
import { runGeneticAlgorithm } from './geneticAlgorithm';

export function executeFullMissionPlan(
  input: MissionPlanInput,
  customConstraints?: MissionConstraint[]
): MissionRecord {
  const grid = createDefaultGrid(input.originId, input.destinationId);
  const pathComparison = compareAStarAndDijkstra(grid);

  const gaResult = runGeneticAlgorithm({
    populationSize: 56,
    generations: 42,
    mutationRate: 0.16,
    crossoverRate: 0.82,
    elitismCount: 3,
    selectionMethod: 'tournament',
    seed: input.seed,
    originId: input.originId,
    destinationId: input.destinationId,
    spacecraftId: input.spacecraftId,
    objectives: input.objectives,
    availableFuelKg: input.availableFuelKg,
    maxBudgetMusd: input.maxBudgetMusd,
    maxDurationDays: input.maxDurationDays,
    pathBaseCost: pathComparison.astar.totalCost,
  });

  const baseConstraints = (customConstraints ?? DEFAULT_CONSTRAINTS).map((c) => {
    if (c.category === 'fuel') return { ...c, thresholdValue: input.availableFuelKg };
    if (c.category === 'budget') return { ...c, thresholdValue: input.maxBudgetMusd };
    if (c.category === 'duration') return { ...c, thresholdValue: input.maxDurationDays };
    if (c.category === 'payload') return { ...c, thresholdValue: input.requiredPayloadKg };
    if (c.category === 'crew') return { ...c, thresholdValue: input.requiredCrew };
    return { ...c };
  });

  const cspResult = solveMissionCSP({
    originId: input.originId,
    destinationId: input.destinationId,
    preferredSpacecraftId: input.spacecraftId,
    availableFuelKg: input.availableFuelKg,
    maxBudgetMusd: input.maxBudgetMusd,
    maxDurationDays: input.maxDurationDays,
    requiredPayloadKg: input.requiredPayloadKg,
    requiredCrew: input.requiredCrew,
    routeDistanceMkm: estimateInterplanetaryDistance(input.originId, input.destinationId),
    estimatedFuelKg: gaResult.bestIndividual.metrics.fuelConsumptionKg,
    estimatedCostMusd: gaResult.bestIndividual.metrics.estimatedCostMusd,
    estimatedDurationDays: gaResult.bestIndividual.metrics.durationDays,
    minSafetyMarginPct: 10,
    constraints: baseConstraints,
    useConstraintPropagation: true,
    availablePropulsionModes: ['eco', 'balanced', 'fast'],
    availableLaunchWindows: ['Q1 Optimal', 'Q2 Standard', 'Q3 Backup', 'Q4 Extended'],
  });

  const craft = getSpacecraftById(input.spacecraftId);
  const status: MissionRecord['status'] = cspResult.feasible
    ? input.destinationId === 'mars' || input.destinationId === 'moon'
      ? 'Active'
      : 'Planned'
    : 'Infeasible';

  return {
    id: `MSN-${Math.floor(input.seed % 9000 + 1000)}-${Date.now().toString().slice(-3)}`,
    name: input.name.trim() || `${input.originId.toUpperCase()} to ${input.destinationId.toUpperCase()} Mission`,
    createdAt: new Date().toISOString(),
    originId: input.originId,
    destinationId: input.destinationId,
    spacecraftId: input.spacecraftId,
    spacecraftName: craft.name,
    status,
    seed: input.seed,
    availableFuelKg: input.availableFuelKg,
    maxBudgetMusd: input.maxBudgetMusd,
    maxDurationDays: input.maxDurationDays,
    requiredPayloadKg: input.requiredPayloadKg,
    requiredCrew: input.requiredCrew,
    objectives: { ...input.objectives },
    astar: pathComparison.astar,
    dijkstra: pathComparison.dijkstra,
    ga: gaResult,
    csp: cspResult,
    optimizationScore: gaResult.bestIndividual.metrics.optimizationScore,
    estimatedFuelKg: gaResult.bestIndividual.metrics.fuelConsumptionKg,
    estimatedDurationDays: gaResult.bestIndividual.metrics.durationDays,
    estimatedCostMusd: gaResult.bestIndividual.metrics.estimatedCostMusd,
    simulatedLabel: 'Simulated Educational Dataset',
  };
}

/**
 * Generates initial baseline missions using the real A*, Dijkstra, GA, and CSP algorithms
 * so the dashboard displays authentic computed metrics immediately on first load.
 */
export function generateSeededInitialMissions(): MissionRecord[] {
  const configs: { input: MissionPlanInput; status: MissionRecord['status']; id: string; date: string }[] = [
    {
      id: 'MSN-2026-01',
      date: '2026-10-14T09:30:00Z',
      status: 'Active',
      input: {
        name: 'Artemis Lunar Relay',
        originId: 'earth',
        destinationId: 'moon',
        spacecraftId: 'orion-lite',
        availableFuelKg: 30000,
        maxBudgetMusd: 450,
        maxDurationDays: 45,
        requiredPayloadKg: 2800,
        requiredCrew: 3,
        seed: 2026,
        objectives: { fuelWeight: 0.35, durationWeight: 0.25, costWeight: 0.2, routeWeight: 0.2 },
      },
    },
    {
      id: 'MSN-2026-02',
      date: '2026-11-02T14:15:00Z',
      status: 'Active',
      input: {
        name: 'Ares Cargo Corridor',
        originId: 'earth',
        destinationId: 'mars',
        spacecraftId: 'ares-cargo',
        availableFuelKg: 75000,
        maxBudgetMusd: 1200,
        maxDurationDays: 360,
        requiredPayloadKg: 14000,
        requiredCrew: 2,
        seed: 4042,
        objectives: { fuelWeight: 0.3, durationWeight: 0.25, costWeight: 0.25, routeWeight: 0.2 },
      },
    },
    {
      id: 'MSN-2026-03',
      date: '2026-11-19T11:00:00Z',
      status: 'Completed',
      input: {
        name: 'Helios Belt Survey',
        originId: 'earth',
        destinationId: 'ceres',
        spacecraftId: 'helios-ion',
        availableFuelKg: 22000,
        maxBudgetMusd: 780,
        maxDurationDays: 560,
        requiredPayloadKg: 2400,
        requiredCrew: 0,
        seed: 7331,
        objectives: { fuelWeight: 0.45, durationWeight: 0.1, costWeight: 0.25, routeWeight: 0.2 },
      },
    },
    {
      id: 'MSN-2026-04',
      date: '2026-12-03T16:40:00Z',
      status: 'Completed',
      input: {
        name: 'Europa Cryo Orbiter',
        originId: 'earth',
        destinationId: 'europa',
        spacecraftId: 'voyager-x',
        availableFuelKg: 90000,
        maxBudgetMusd: 2150,
        maxDurationDays: 980,
        requiredPayloadKg: 6500,
        requiredCrew: 0,
        seed: 9001,
        objectives: { fuelWeight: 0.35, durationWeight: 0.2, costWeight: 0.2, routeWeight: 0.25 },
      },
    },
    {
      id: 'MSN-2026-05',
      date: '2026-12-18T08:20:00Z',
      status: 'Planned',
      input: {
        name: 'Titan Atmospheric Express',
        originId: 'earth',
        destinationId: 'titan',
        spacecraftId: 'chronos-ntr',
        availableFuelKg: 112000,
        maxBudgetMusd: 3200,
        maxDurationDays: 1450,
        requiredPayloadKg: 9200,
        requiredCrew: 2,
        seed: 1337,
        objectives: { fuelWeight: 0.25, durationWeight: 0.35, costWeight: 0.2, routeWeight: 0.2 },
      },
    },
  ];

  return configs.map(({ input, status, id, date }) => {
    const rec = executeFullMissionPlan(input);
    return {
      ...rec,
      id,
      createdAt: date,
      status: rec.csp.feasible ? status : 'Infeasible',
      isDefaultSample: true,
    };
  });
}
