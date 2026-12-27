import { getBodyById, SPACECRAFT_FLEET } from '../data/spaceCatalog';
import {
  CSPAssignment,
  CSPRequest,
  CSPResult,
  CSPViolation,
  MissionConstraint,
  Spacecraft,
} from '../types/mission';

const MODE_FACTORS = {
  eco: { fuel: 0.84, duration: 1.24, cost: 0.92 },
  balanced: { fuel: 1.0, duration: 1.0, cost: 1.0 },
  fast: { fuel: 1.32, duration: 0.72, cost: 1.22 },
} as const;

const WINDOW_FACTORS = {
  'Q1 Optimal': { fuel: 0.94, duration: 0.96, cost: 0.97 },
  'Q2 Standard': { fuel: 1.0, duration: 1.0, cost: 1.0 },
  'Q3 Backup': { fuel: 1.08, duration: 1.06, cost: 1.05 },
  'Q4 Extended': { fuel: 1.16, duration: 1.12, cost: 1.11 },
} as const;

interface EvaluatedTuple {
  assignment: CSPAssignment;
  violations: CSPViolation[];
  hardViolations: number;
}

function getConstraintByCategory(constraints: MissionConstraint[], category: MissionConstraint['category']) {
  return constraints.filter((c) => c.enabled && c.category === category);
}

function evaluateCandidate(
  craft: Spacecraft,
  mode: 'eco' | 'balanced' | 'fast',
  windowName: 'Q1 Optimal' | 'Q2 Standard' | 'Q3 Backup' | 'Q4 Extended',
  req: CSPRequest
): EvaluatedTuple {
  const dest = getBodyById(req.destinationId);
  const mf = MODE_FACTORS[mode];
  const wf = WINDOW_FACTORS[windowName];

  const baseFuel = req.estimatedFuelKg > 0
    ? req.estimatedFuelKg * (1.25 / Math.max(0.7, craft.fuelEfficiency))
    : Math.max(1200, req.routeDistanceMkm * 48) / craft.fuelEfficiency;
  const fuelAllocatedKg = Math.round(baseFuel * mf.fuel * wf.fuel);

  const baseDuration = req.estimatedDurationDays > 0
    ? req.estimatedDurationDays * (1.1 / Math.max(0.6, craft.cruiseSpeedIndex))
    : Math.max(4, Math.pow(req.routeDistanceMkm + 4, 0.72) * 3.1 / craft.cruiseSpeedIndex);
  const durationDays = Number((baseDuration * mf.duration * wf.duration).toFixed(1));

  const costMusd = Number(
    (craft.launchCostMusd + fuelAllocatedKg * 0.0021 + durationDays * craft.dailyOpsCostMusd) * wf.cost * (mf.cost * 0.98)
  );
  const roundedCost = Number(costMusd.toFixed(1));

  const effectiveFuelCap = Math.min(req.availableFuelKg, craft.maxFuelKg);
  const safetyMarginPct =
    effectiveFuelCap > 0
      ? Number((((effectiveFuelCap - fuelAllocatedKg) / effectiveFuelCap) * 100).toFixed(1))
      : -100;

  const violations: CSPViolation[] = [];

  for (const c of req.constraints) {
    if (!c.enabled) continue;
    const sev: 'hard' | 'soft' = c.hard ? 'hard' : 'soft';

    switch (c.category) {
      case 'fuel': {
        const limit = Math.min(c.thresholdValue, req.availableFuelKg);
        if (fuelAllocatedKg > limit || fuelAllocatedKg > craft.maxFuelKg) {
          violations.push({
            constraintId: c.id,
            constraintName: c.name,
            category: 'fuel',
            severity: sev,
            actualValue: `${fuelAllocatedKg.toLocaleString()} kg`,
            requiredValue: `<= ${Math.min(limit, craft.maxFuelKg).toLocaleString()} kg`,
            explanation: `${craft.name} in ${mode} mode needs ${fuelAllocatedKg.toLocaleString()} kg, exceeding tank/budget limit (${Math.min(limit, craft.maxFuelKg).toLocaleString()} kg).`,
            spacecraftId: craft.id,
            spacecraftName: craft.name,
          });
        }
        break;
      }
      case 'budget': {
        const limit = Math.min(c.thresholdValue, req.maxBudgetMusd);
        if (roundedCost > limit) {
          violations.push({
            constraintId: c.id,
            constraintName: c.name,
            category: 'budget',
            severity: sev,
            actualValue: `$${roundedCost.toLocaleString()}M`,
            requiredValue: `<= $${limit.toLocaleString()}M`,
            explanation: `Launch + propellant + operations ($${roundedCost}M) exceeds maximum budget of $${limit}M.`,
            spacecraftId: craft.id,
            spacecraftName: craft.name,
          });
        }
        break;
      }
      case 'duration': {
        const limit = Math.min(c.thresholdValue, req.maxDurationDays);
        if (durationDays > limit) {
          violations.push({
            constraintId: c.id,
            constraintName: c.name,
            category: 'duration',
            severity: sev,
            actualValue: `${durationDays} days`,
            requiredValue: `<= ${limit} days`,
            explanation: `Transit duration (${durationDays} d) surpasses maximum mission window (${limit} d).`,
            spacecraftId: craft.id,
            spacecraftName: craft.name,
          });
        }
        break;
      }
      case 'payload': {
        const reqPayload = Math.max(c.thresholdValue, req.requiredPayloadKg);
        if (craft.payloadCapacityKg < reqPayload) {
          violations.push({
            constraintId: c.id,
            constraintName: c.name,
            category: 'payload',
            severity: sev,
            actualValue: `${craft.payloadCapacityKg.toLocaleString()} kg max`,
            requiredValue: `>= ${reqPayload.toLocaleString()} kg`,
            explanation: `${craft.name} cargo capacity (${craft.payloadCapacityKg.toLocaleString()} kg) is insufficient for the ${reqPayload.toLocaleString()} kg payload.`,
            spacecraftId: craft.id,
            spacecraftName: craft.name,
          });
        }
        break;
      }
      case 'crew': {
        const reqCrew = Math.max(c.thresholdValue, req.requiredCrew);
        if (craft.crewCapacity < reqCrew) {
          violations.push({
            constraintId: c.id,
            constraintName: c.name,
            category: 'crew',
            severity: sev,
            actualValue: `${craft.crewCapacity} seats`,
            requiredValue: `>= ${reqCrew} crew`,
            explanation: `${craft.name} supports ${craft.crewCapacity} crew, below the required ${reqCrew} crew.`,
            spacecraftId: craft.id,
            spacecraftName: craft.name,
          });
        }
        break;
      }
      case 'range': {
        const requiredDist = req.routeDistanceMkm * (c.thresholdValue / 100);
        if (craft.maxRangeMkm < requiredDist) {
          violations.push({
            constraintId: c.id,
            constraintName: c.name,
            category: 'range',
            severity: sev,
            actualValue: `${craft.maxRangeMkm} Mkm max`,
            requiredValue: `>= ${Math.round(requiredDist)} Mkm`,
            explanation: `Target distance (${Math.round(requiredDist)} Mkm) exceeds certified operational range (${craft.maxRangeMkm} Mkm).`,
            spacecraftId: craft.id,
            spacecraftName: craft.name,
          });
        }
        break;
      }
      case 'tech': {
        const reqTier = Math.max(dest.minTechTier, c.thresholdValue);
        if (craft.techTier < reqTier) {
          violations.push({
            constraintId: c.id,
            constraintName: c.name,
            category: 'tech',
            severity: sev,
            actualValue: `Tier ${craft.techTier}`,
            requiredValue: `Tier ${reqTier}+`,
            explanation: `${dest.name} requires Tier ${reqTier}+ shielding/power; ${craft.name} is rated Tier ${craft.techTier}.`,
            spacecraftId: craft.id,
            spacecraftName: craft.name,
          });
        }
        break;
      }
      case 'availability': {
        if (!craft.available) {
          violations.push({
            constraintId: c.id,
            constraintName: c.name,
            category: 'availability',
            severity: sev,
            actualValue: 'In Refit',
            requiredValue: 'Flight-Ready',
            explanation: `${craft.name} is offline for scheduled maintenance and cannot be assigned.`,
            spacecraftId: craft.id,
            spacecraftName: craft.name,
          });
        }
        break;
      }
      case 'safety': {
        if (safetyMarginPct < c.thresholdValue) {
          violations.push({
            constraintId: c.id,
            constraintName: c.name,
            category: 'safety',
            severity: sev,
            actualValue: `${safetyMarginPct}%`,
            requiredValue: `>= ${c.thresholdValue}%`,
            explanation: `Reserve propellant margin (${safetyMarginPct}%) is below recommended safety buffer (${c.thresholdValue}%).`,
            spacecraftId: craft.id,
            spacecraftName: craft.name,
          });
        }
        break;
      }
      case 'atmosphere': {
        if (dest.atmosphere && craft.techTier < Math.max(1, c.thresholdValue)) {
          violations.push({
            constraintId: c.id,
            constraintName: c.name,
            category: 'atmosphere',
            severity: sev,
            actualValue: `Tier ${craft.techTier}`,
            requiredValue: `Atmospheric Tier ${c.thresholdValue}+`,
            explanation: `${dest.name} has an atmosphere requiring thermal entry rating Tier ${c.thresholdValue}+.`,
            spacecraftId: craft.id,
            spacecraftName: craft.name,
          });
        }
        break;
      }
    }
  }

  const hardViolations = violations.filter((v) => v.severity === 'hard').length;
  const softViolations = violations.filter((v) => v.severity === 'soft').length;

  // Higher score indicates better balanced feasible assignment
  const fuelRatio = 1 - Math.min(1, fuelAllocatedKg / Math.max(1, req.availableFuelKg));
  const costRatio = 1 - Math.min(1, roundedCost / Math.max(1, req.maxBudgetMusd));
  const durRatio = 1 - Math.min(1, durationDays / Math.max(1, req.maxDurationDays));
  const score = Number(
    Math.max(
      0,
      Math.min(
        100,
        (fuelRatio * 34 + costRatio * 30 + durRatio * 24 + craft.reliability * 12) -
          softViolations * 8 -
          (req.preferredSpacecraftId === craft.id ? -3 : 0)
      )
    ).toFixed(1)
  );

  return {
    assignment: {
      spacecraftId: craft.id,
      spacecraftName: craft.name,
      propulsionMode: mode,
      launchWindow: windowName,
      fuelAllocatedKg,
      durationDays,
      costMusd: roundedCost,
      payloadKg: req.requiredPayloadKg,
      crewAssigned: req.requiredCrew,
      safetyMarginPct,
      score,
    },
    violations,
    hardViolations,
  };
}

/**
 * Constraint Satisfaction Problem (CSP) Solver using Backtracking Search
 * with optional Unary/Forward-Checking Domain Propagation.
 *
 * Variables: X = [Spacecraft, PropulsionMode, LaunchWindow]
 */
export function solveMissionCSP(req: CSPRequest): CSPResult {
  const startTime = performance.now();
  const dest = getBodyById(req.destinationId);

  const initialSpacecraft = [...SPACECRAFT_FLEET];
  const initialModes = [...req.availablePropulsionModes];
  const initialWindows = [...req.availableLaunchWindows];
  const initialDomainSize = initialSpacecraft.length * initialModes.length * initialWindows.length;

  let spacecraftDomain = [...initialSpacecraft];
  let domainsPruned = 0;
  const propagationViolations: CSPViolation[] = [];

  // Node consistency / Unary constraint propagation before search
  if (req.useConstraintPropagation) {
    const availC = getConstraintByCategory(req.constraints, 'availability').find((c) => c.hard);
    const payloadC = getConstraintByCategory(req.constraints, 'payload').find((c) => c.hard);
    const crewC = getConstraintByCategory(req.constraints, 'crew').find((c) => c.hard);
    const techC = getConstraintByCategory(req.constraints, 'tech').find((c) => c.hard);
    const rangeC = getConstraintByCategory(req.constraints, 'range').find((c) => c.hard);

    spacecraftDomain = spacecraftDomain.filter((craft) => {
      let ok = true;
      if (availC && !craft.available) {
        ok = false;
        propagationViolations.push({
          constraintId: availC.id,
          constraintName: availC.name,
          category: 'availability',
          severity: 'hard',
          actualValue: 'In Refit',
          requiredValue: 'Flight-Ready',
          explanation: `Pruned ${craft.name}: vessel is currently unavailable for launch.`,
          spacecraftId: craft.id,
          spacecraftName: craft.name,
        });
      }
      if (payloadC && craft.payloadCapacityKg < Math.max(payloadC.thresholdValue, req.requiredPayloadKg)) {
        ok = false;
        propagationViolations.push({
          constraintId: payloadC.id,
          constraintName: payloadC.name,
          category: 'payload',
          severity: 'hard',
          actualValue: `${craft.payloadCapacityKg.toLocaleString()} kg`,
          requiredValue: `>= ${Math.max(payloadC.thresholdValue, req.requiredPayloadKg).toLocaleString()} kg`,
          explanation: `Pruned ${craft.name}: payload bay too small for mission requirements.`,
          spacecraftId: craft.id,
          spacecraftName: craft.name,
        });
      }
      if (crewC && craft.crewCapacity < Math.max(crewC.thresholdValue, req.requiredCrew)) {
        ok = false;
        propagationViolations.push({
          constraintId: crewC.id,
          constraintName: crewC.name,
          category: 'crew',
          severity: 'hard',
          actualValue: `${craft.crewCapacity} seats`,
          requiredValue: `>= ${Math.max(crewC.thresholdValue, req.requiredCrew)}`,
          explanation: `Pruned ${craft.name}: insufficient crew habitat capacity.`,
          spacecraftId: craft.id,
          spacecraftName: craft.name,
        });
      }
      if (techC && craft.techTier < Math.max(dest.minTechTier, techC.thresholdValue)) {
        ok = false;
        propagationViolations.push({
          constraintId: techC.id,
          constraintName: techC.name,
          category: 'tech',
          severity: 'hard',
          actualValue: `Tier ${craft.techTier}`,
          requiredValue: `Tier ${Math.max(dest.minTechTier, techC.thresholdValue)}+`,
          explanation: `Pruned ${craft.name}: does not meet destination technology rating.`,
          spacecraftId: craft.id,
          spacecraftName: craft.name,
        });
      }
      if (rangeC && craft.maxRangeMkm < req.routeDistanceMkm * (rangeC.thresholdValue / 100)) {
        ok = false;
        propagationViolations.push({
          constraintId: rangeC.id,
          constraintName: rangeC.name,
          category: 'range',
          severity: 'hard',
          actualValue: `${craft.maxRangeMkm} Mkm`,
          requiredValue: `>= ${Math.round(req.routeDistanceMkm * (rangeC.thresholdValue / 100))} Mkm`,
          explanation: `Pruned ${craft.name}: certified range shorter than transfer distance.`,
          spacecraftId: craft.id,
          spacecraftName: craft.name,
        });
      }

      if (!ok) {
        domainsPruned += initialModes.length * initialWindows.length;
      }
      return ok;
    });
  }

  const prunedDomainSize = spacecraftDomain.length * initialModes.length * initialWindows.length;
  const validAssignments: CSPAssignment[] = [];
  const collectedViolations: CSPViolation[] = [...propagationViolations];
  let nodesVisited = 0;
  let backtracks = 0;

  // Backtracking DFS across X = [spacecraft, propulsionMode, launchWindow]
  function backtrack(depth: number, chosenCraft?: Spacecraft, chosenMode?: 'eco' | 'balanced' | 'fast') {
    if (depth === 0) {
      for (const craft of spacecraftDomain) {
        nodesVisited++;
        backtrack(1, craft);
      }
      return;
    }

    if (depth === 1 && chosenCraft) {
      for (const mode of initialModes) {
        nodesVisited++;
        // Forward-checking: quick bound check on preferred/extreme fuel usage before branching windows
        if (req.useConstraintPropagation) {
          const bestWindowCheck = evaluateCandidate(chosenCraft, mode, initialWindows[0], req);
          const hardFuelOrDur = bestWindowCheck.violations.some(
            (v) =>
              v.severity === 'hard' &&
              (v.category === 'fuel' || v.category === 'duration' || v.category === 'budget')
          );
          // Even in Q1 Optimal window, if fuel/budget/duration fails strictly, prune remaining windows
          if (initialWindows[0] === 'Q1 Optimal' && hardFuelOrDur) {
            domainsPruned += Math.max(0, initialWindows.length - 1);
            backtracks++;
            collectedViolations.push(...bestWindowCheck.violations);
            continue;
          }
        }
        backtrack(2, chosenCraft, mode);
      }
      return;
    }

    if (depth === 2 && chosenCraft && chosenMode) {
      for (const windowName of initialWindows) {
        nodesVisited++;
        const evaluation = evaluateCandidate(chosenCraft, chosenMode, windowName, req);
        if (evaluation.hardViolations === 0) {
          validAssignments.push(evaluation.assignment);
        } else {
          backtracks++;
          collectedViolations.push(...evaluation.violations);
        }
      }
    }
  }

  backtrack(0);

  // Sort valid solutions with preferred spacecraft boosted slightly
  validAssignments.sort((a, b) => b.score - a.score);

  // Deduplicate violations cleanly so the user gets concise, non-spammy explanations
  const seen = new Set<string>();
  const uniqueViolations: CSPViolation[] = [];
  for (const v of collectedViolations) {
    const key = `${v.constraintId}|${v.spacecraftId ?? 'global'}|${v.severity}`;
    if (!seen.has(key)) {
      seen.add(key);
      uniqueViolations.push(v);
    }
  }

  // Soft constraint warnings on best assignment
  if (validAssignments.length > 0) {
    const best = validAssignments[0];
    const safetyC = getConstraintByCategory(req.constraints, 'safety')[0];
    if (safetyC && best.safetyMarginPct < safetyC.thresholdValue) {
      uniqueViolations.unshift({
        constraintId: safetyC.id,
        constraintName: safetyC.name,
        category: 'safety',
        severity: 'soft',
        actualValue: `${best.safetyMarginPct}%`,
        requiredValue: `>= ${safetyC.thresholdValue}%`,
        explanation: `Feasible solution found, though reserve margin (${best.safetyMarginPct}%) is below your preferred ${safetyC.thresholdValue}% buffer.`,
        spacecraftId: best.spacecraftId,
        spacecraftName: best.spacecraftName,
      });
    }
  }

  const executionTimeMs = Math.max(0.02, Number((performance.now() - startTime).toFixed(3)));
  const feasible = validAssignments.length > 0;
  const bestAssignment = feasible ? validAssignments[0] : null;

  const summary = feasible
    ? `Feasible: ${validAssignments.length} valid assignment${validAssignments.length > 1 ? 's' : ''} found. Best choice is ${bestAssignment!.spacecraftName} (${bestAssignment!.propulsionMode} mode, ${bestAssignment!.launchWindow}).`
    : `Infeasible: 0 valid assignments satisfy all enabled hard constraints. Review ${uniqueViolations.filter((v) => v.severity === 'hard').length} hard conflict(s) below.`;

  return {
    feasible,
    bestAssignment,
    validAssignments: validAssignments.slice(0, 12),
    violations: uniqueViolations.slice(0, 18),
    nodesVisited,
    backtracks,
    domainsPruned,
    initialDomainSize,
    prunedDomainSize,
    executionTimeMs,
    propagationUsed: req.useConstraintPropagation,
    summary,
  };
}
