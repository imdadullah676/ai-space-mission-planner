import {
  CELESTIAL_BODIES,
  estimateInterplanetaryDistance,
  getBodyById,
  getSpacecraftById,
} from '../data/spaceCatalog';
import {
  GAConfig,
  GAGenerationSnapshot,
  GAIndividual,
  GAResult,
  IndividualMetrics,
  MissionGene,
} from '../types/mission';
import { SeededRNG } from './rng';

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function getEligibleWaypoints(originId: string, destinationId: string): string[] {
  const origin = getBodyById(originId);
  const dest = getBodyById(destinationId);
  const minAU = Math.min(origin.orbitRadiusAU, dest.orbitRadiusAU) * 0.7;
  const maxAU = Math.max(origin.orbitRadiusAU, dest.orbitRadiusAU) * 1.15;

  return CELESTIAL_BODIES.filter(
    (b) =>
      b.id !== originId &&
      b.id !== destinationId &&
      b.orbitRadiusAU >= minAU &&
      b.orbitRadiusAU <= maxAU
  ).map((b) => b.id);
}

/**
 * Evaluates a mission chromosome against simulated aerospace objectives.
 * Multi-objective fitness maximizes weighted efficiency while penalizing constraint breaches.
 */
function evaluateGenes(genes: MissionGene, config: GAConfig): { metrics: IndividualMetrics; fitness: number } {
  const origin = getBodyById(config.originId);
  const dest = getBodyById(config.destinationId);
  const craft = getSpacecraftById(config.spacecraftId);

  // Base interplanetary distance (Mkm)
  const directDist = Math.max(0.384, estimateInterplanetaryDistance(origin.id, dest.id));

  // Route distance & gravity-assist bonus based on waypoints
  let routeDistance = directDist;
  let assistFuelSavings = 1.0;
  let assistTimePenalty = 1.0;
  const validWaypoints = genes.waypointIds.filter((id) => id !== origin.id && id !== dest.id);

  if (validWaypoints.length > 0) {
    let chainedDist = 0;
    let prevId = origin.id;
    for (const wpId of validWaypoints) {
      chainedDist += estimateInterplanetaryDistance(prevId, wpId);
      const wp = getBodyById(wpId);
      // Massive bodies offer gravity-assist fuel reduction
      if (wp.type === 'gas-giant') {
        assistFuelSavings *= 0.84;
        assistTimePenalty *= 1.09;
      } else if (wp.id === 'mars' || wp.id === 'venus') {
        assistFuelSavings *= 0.91;
        assistTimePenalty *= 1.05;
      } else if (wp.id === 'ceres' || wp.id === 'moon') {
        assistFuelSavings *= 0.94;
        assistTimePenalty *= 1.04;
      } else {
        assistTimePenalty *= 1.06;
      }
      prevId = wpId;
    }
    chainedDist += estimateInterplanetaryDistance(prevId, dest.id);
    // Avoid unrealistic blowup in simulated distance
    routeDistance = Math.min(chainedDist, directDist * 1.48);
  }

  // Incorporate A* grid complexity penalty when available
  const astarFactor =
    Number.isFinite(config.pathBaseCost) && config.pathBaseCost > 0
      ? clamp(0.85 + config.pathBaseCost * 0.014, 0.85, 1.45)
      : 1.0;

  // Throttle & trajectory curve physics trade-off:
  // Faster throttle & high curve -> shorter duration, higher fuel burn (rocket equation inspired)
  const throttleFuelMult = 0.62 + Math.pow(genes.cruiseThrottle, 1.85) * 0.48;
  const curveFuelMult = 0.86 + genes.trajectoryCurve * 0.46;
  const speedMult =
    craft.cruiseSpeedIndex * (0.72 + genes.cruiseThrottle * 0.56) * (0.85 + genes.trajectoryCurve * 0.42);

  // Launch window harmonic factor (phase alignment simulation)
  const phaseAlignment = 1 + 0.14 * Math.sin((genes.launchWindowOffsetDays / 60) * Math.PI * 2 - 0.8);

  // Payload mass drag penalty
  const payloadMassFactor = 0.88 + (genes.payloadAllocationKg / Math.max(1000, craft.payloadCapacityKg)) * 0.28;

  // Estimated fuel consumption (kg)
  const baseDeltaVFactor = Math.max(2.4, Math.abs(dest.baseDeltaVKms - origin.baseDeltaVKms) + 3.2);
  const rawFuelKg =
    (baseDeltaVFactor * 1650 + routeDistance * 22.5) *
    (1 / craft.fuelEfficiency) *
    throttleFuelMult *
    curveFuelMult *
    payloadMassFactor *
    phaseAlignment *
    assistFuelSavings *
    astarFactor;
  const fuelConsumptionKg = Math.round(rawFuelKg * (1 + genes.fuelMarginPct));

  // Estimated mission duration (days)
  const rawDurationDays =
    (Math.pow(routeDistance + 4, 0.72) * 3.15 * assistTimePenalty * astarFactor) / Math.max(0.45, speedMult);
  const durationDays = Number(Math.max(3.5, rawDurationDays).toFixed(1));

  // Estimated cost (Million USD)
  const propellantCostMusd = fuelConsumptionKg * 0.0022;
  const opsCostMusd = durationDays * craft.dailyOpsCostMusd;
  const waypointTrackingCost = validWaypoints.length * 24;
  const estimatedCostMusd = Number(
    (craft.launchCostMusd + propellantCostMusd + opsCostMusd + waypointTrackingCost).toFixed(1)
  );

  // Route efficiency metric (0..100)
  const detourRatio = directDist / Math.max(directDist, routeDistance);
  const alignmentBonus = clamp((1.14 - phaseAlignment) * 80, 0, 22);
  const assistBonus = clamp((1 - assistFuelSavings) * 110, 0, 26);
  const routeEfficiency = Number(clamp(detourRatio * 68 + alignmentBonus + assistBonus, 15, 100).toFixed(1));

  // Normalized objective components (0..1 where 1 is ideal)
  const fuelLimit = Math.max(config.availableFuelKg, 1000);
  const budgetLimit = Math.max(config.maxBudgetMusd, 100);
  const durationLimit = Math.max(config.maxDurationDays, 10);

  const fuelNorm = 1 / (1 + fuelConsumptionKg / (fuelLimit * 0.75));
  const durationNorm = 1 / (1 + durationDays / (durationLimit * 0.75));
  const costNorm = 1 / (1 + estimatedCostMusd / (budgetLimit * 0.75));
  const routeNorm = routeEfficiency / 100;

  const totalWeight = Math.max(
    0.001,
    config.objectives.fuelWeight +
      config.objectives.durationWeight +
      config.objectives.costWeight +
      config.objectives.routeWeight
  );

  const weightedScore =
    (fuelNorm * config.objectives.fuelWeight +
      durationNorm * config.objectives.durationWeight +
      costNorm * config.objectives.costWeight +
      routeNorm * config.objectives.routeWeight) /
    totalWeight;

  // Constraint penalty for infeasible chromosomes
  let penalty = 0;
  if (fuelConsumptionKg > config.availableFuelKg) {
    penalty += 0.35 + Math.min(0.65, (fuelConsumptionKg - config.availableFuelKg) / fuelLimit);
  }
  if (fuelConsumptionKg > craft.maxFuelKg) {
    penalty += 0.25;
  }
  if (estimatedCostMusd > config.maxBudgetMusd) {
    penalty += 0.30 + Math.min(0.55, (estimatedCostMusd - config.maxBudgetMusd) / budgetLimit);
  }
  if (durationDays > config.maxDurationDays) {
    penalty += 0.30 + Math.min(0.55, (durationDays - config.maxDurationDays) / durationLimit);
  }
  if (genes.fuelMarginPct < 0.08) {
    penalty += 0.06;
  }

  const feasible =
    fuelConsumptionKg <= config.availableFuelKg &&
    fuelConsumptionKg <= craft.maxFuelKg &&
    estimatedCostMusd <= config.maxBudgetMusd &&
    durationDays <= config.maxDurationDays;

  const fitness = Number(clamp(weightedScore * 100 - penalty * 42, 1, 100).toFixed(3));
  const optimizationScore = Number(
    clamp(weightedScore * 128 - (feasible ? 0 : Math.min(28, penalty * 20)), 8, 99.4).toFixed(1)
  );

  return {
    metrics: {
      fuelConsumptionKg,
      durationDays,
      estimatedCostMusd,
      routeEfficiency,
      optimizationScore,
      distanceMkm: Number(routeDistance.toFixed(1)),
      feasible,
    },
    fitness,
  };
}

function randomIndividual(rng: SeededRNG, config: GAConfig, waypoints: string[]): GAIndividual {
  const craft = getSpacecraftById(config.spacecraftId);
  const wpCount = waypoints.length > 0 && rng.chance(0.55) ? (waypoints.length > 1 && rng.chance(0.32) ? 2 : 1) : 0;
  const chosen: string[] = [];
  const pool = [...waypoints];
  for (let i = 0; i < wpCount && pool.length > 0; i++) {
    const idx = rng.int(0, pool.length - 1);
    chosen.push(pool[idx]);
    pool.splice(idx, 1);
  }

  const genes: MissionGene = {
    waypointIds: chosen,
    cruiseThrottle: Number(rng.range(0.65, 1.35).toFixed(3)),
    fuelMarginPct: Number(rng.range(0.05, 0.28).toFixed(3)),
    trajectoryCurve: Number(rng.range(0.0, 1.0).toFixed(3)),
    launchWindowOffsetDays: rng.int(0, 60),
    payloadAllocationKg: Math.round(rng.range(0.35, 1.0) * Math.max(500, craft.payloadCapacityKg)),
  };

  const { metrics, fitness } = evaluateGenes(genes, config);
  return { genes, metrics, fitness };
}

function selectParent(population: GAIndividual[], config: GAConfig, rng: SeededRNG): GAIndividual {
  if (config.selectionMethod === 'tournament') {
    const k = Math.min(4, population.length);
    let best = population[rng.int(0, population.length - 1)];
    for (let i = 1; i < k; i++) {
      const candidate = population[rng.int(0, population.length - 1)];
      if (candidate.fitness > best.fitness) best = candidate;
    }
    return best;
  }

  if (config.selectionMethod === 'rank') {
    const sorted = [...population].sort((a, b) => a.fitness - b.fitness);
    const n = sorted.length;
    const totalRank = (n * (n + 1)) / 2;
    let r = rng.range(0, totalRank);
    for (let i = 0; i < n; i++) {
      r -= i + 1;
      if (r <= 0) return sorted[i];
    }
    return sorted[n - 1];
  }

  // Roulette Wheel selection
  const minFit = Math.min(...population.map((p) => p.fitness));
  const offset = minFit < 0 ? Math.abs(minFit) + 1 : 0.1;
  const totalFitness = population.reduce((sum, p) => sum + p.fitness + offset, 0);
  let pick = rng.range(0, totalFitness);
  for (const ind of population) {
    pick -= ind.fitness + offset;
    if (pick <= 0) return ind;
  }
  return population[population.length - 1];
}

function crossoverGenes(a: MissionGene, b: MissionGene, rng: SeededRNG): MissionGene {
  const alpha = rng.range(0.15, 0.85);
  const combinedWaypoints = Array.from(new Set([...a.waypointIds, ...b.waypointIds]));
  const pickedWaypoints: string[] = [];
  for (const wp of combinedWaypoints) {
    if (pickedWaypoints.length < 2 && rng.chance(0.5)) {
      pickedWaypoints.push(wp);
    }
  }

  return {
    waypointIds: pickedWaypoints,
    cruiseThrottle: Number(clamp(a.cruiseThrottle * alpha + b.cruiseThrottle * (1 - alpha), 0.65, 1.35).toFixed(3)),
    fuelMarginPct: Number(clamp(a.fuelMarginPct * (1 - alpha) + b.fuelMarginPct * alpha, 0.05, 0.28).toFixed(3)),
    trajectoryCurve: Number(clamp(a.trajectoryCurve * alpha + b.trajectoryCurve * (1 - alpha), 0, 1).toFixed(3)),
    launchWindowOffsetDays: rng.chance(0.5) ? a.launchWindowOffsetDays : b.launchWindowOffsetDays,
    payloadAllocationKg: Math.round(a.payloadAllocationKg * alpha + b.payloadAllocationKg * (1 - alpha)),
  };
}

function mutateGenes(
  genes: MissionGene,
  mutationRate: number,
  rng: SeededRNG,
  eligibleWaypoints: string[],
  maxPayload: number
): MissionGene {
  const next: MissionGene = {
    ...genes,
    waypointIds: [...genes.waypointIds],
  };

  if (rng.chance(mutationRate)) {
    next.cruiseThrottle = Number(clamp(next.cruiseThrottle + rng.range(-0.14, 0.14), 0.65, 1.35).toFixed(3));
  }
  if (rng.chance(mutationRate)) {
    next.fuelMarginPct = Number(clamp(next.fuelMarginPct + rng.range(-0.05, 0.05), 0.05, 0.28).toFixed(3));
  }
  if (rng.chance(mutationRate)) {
    next.trajectoryCurve = Number(clamp(next.trajectoryCurve + rng.range(-0.22, 0.22), 0, 1).toFixed(3));
  }
  if (rng.chance(mutationRate)) {
    next.launchWindowOffsetDays = clamp(next.launchWindowOffsetDays + rng.int(-10, 10), 0, 60);
  }
  if (rng.chance(mutationRate)) {
    next.payloadAllocationKg = Math.round(
      clamp(next.payloadAllocationKg + rng.range(-0.15, 0.15) * maxPayload, 250, maxPayload)
    );
  }
  if (rng.chance(mutationRate * 0.9) && eligibleWaypoints.length > 0) {
    if (next.waypointIds.length > 0 && rng.chance(0.45)) {
      next.waypointIds.splice(rng.int(0, next.waypointIds.length - 1), 1);
    } else if (next.waypointIds.length < 2) {
      const candidate = rng.pick(eligibleWaypoints);
      if (!next.waypointIds.includes(candidate)) {
        next.waypointIds.push(candidate);
      }
    } else {
      const candidate = rng.pick(eligibleWaypoints);
      if (!next.waypointIds.includes(candidate)) {
        next.waypointIds[rng.int(0, next.waypointIds.length - 1)] = candidate;
      }
    }
  }

  return next;
}

export function runGeneticAlgorithm(config: GAConfig): GAResult {
  const startTime = performance.now();
  const rng = new SeededRNG(config.seed);
  const eligibleWaypoints = getEligibleWaypoints(config.originId, config.destinationId);
  const craft = getSpacecraftById(config.spacecraftId);

  const popSize = Math.max(12, Math.min(200, Math.round(config.populationSize)));
  const generations = Math.max(5, Math.min(180, Math.round(config.generations)));
  const elitism = Math.max(1, Math.min(Math.floor(popSize * 0.2), config.elitismCount));

  // 1. Initialize population
  let population: GAIndividual[] = Array.from({ length: popSize }, () =>
    randomIndividual(rng, config, eligibleWaypoints)
  );
  population.sort((a, b) => b.fitness - a.fitness);

  const initialBestIndividual = population[0];
  let bestOverall = population[0];
  let convergenceGeneration = 0;
  let evaluationsCount = popSize;
  const history: GAGenerationSnapshot[] = [];

  const recordGeneration = (gen: number, pop: GAIndividual[]) => {
    const fits = pop.map((p) => p.fitness);
    const best = pop[0];
    const worst = pop[pop.length - 1];
    const avg = fits.reduce((s, v) => s + v, 0) / fits.length;
    const variance = fits.reduce((s, v) => s + (v - avg) * (v - avg), 0) / fits.length;

    history.push({
      generation: gen,
      bestFitness: Number(best.fitness.toFixed(2)),
      avgFitness: Number(avg.toFixed(2)),
      worstFitness: Number(worst.fitness.toFixed(2)),
      bestFuelKg: best.metrics.fuelConsumptionKg,
      bestDurationDays: best.metrics.durationDays,
      bestCostMusd: best.metrics.estimatedCostMusd,
      bestScore: best.metrics.optimizationScore,
      diversity: Number(Math.sqrt(variance).toFixed(2)),
    });
  };

  recordGeneration(0, population);

  // 2. Evolutionary loop
  for (let gen = 1; gen <= generations; gen++) {
    const nextGen: GAIndividual[] = population.slice(0, elitism);

    while (nextGen.length < popSize) {
      const parentA = selectParent(population, config, rng);
      const parentB = selectParent(population, config, rng);

      let childGenes: MissionGene;
      if (rng.chance(config.crossoverRate)) {
        childGenes = crossoverGenes(parentA.genes, parentB.genes, rng);
      } else {
        childGenes = {
          ...parentA.genes,
          waypointIds: [...parentA.genes.waypointIds],
        };
      }

      childGenes = mutateGenes(childGenes, config.mutationRate, rng, eligibleWaypoints, craft.payloadCapacityKg);
      const evaluated = evaluateGenes(childGenes, config);
      evaluationsCount += 1;
      nextGen.push({
        genes: childGenes,
        metrics: evaluated.metrics,
        fitness: evaluated.fitness,
      });
    }

    nextGen.sort((a, b) => b.fitness - a.fitness);
    population = nextGen;

    if (population[0].fitness > bestOverall.fitness + 0.02) {
      bestOverall = population[0];
      convergenceGeneration = gen;
    }

    recordGeneration(gen, population);
  }

  const executionTimeMs = Math.max(0.1, Number((performance.now() - startTime).toFixed(2)));
  const improvementPct =
    initialBestIndividual.fitness > 0
      ? Number((((bestOverall.fitness - initialBestIndividual.fitness) / initialBestIndividual.fitness) * 100).toFixed(1))
      : 0;

  return {
    config: { ...config, populationSize: popSize, generations },
    bestIndividual: bestOverall,
    initialBestIndividual,
    history,
    executionTimeMs,
    improvementPct: Math.max(0, improvementPct),
    evaluationsCount,
    convergenceGeneration,
  };
}
