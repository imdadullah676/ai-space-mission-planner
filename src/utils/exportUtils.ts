import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { getBodyById } from '../data/spaceCatalog';
import { MissionRecord } from '../types/mission';

function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function escapeCsvCell(value: string | number | boolean): string {
  const str = String(value);
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function exportMissionsCSV(missions: MissionRecord[], filename = 'space-mission-simulations.csv'): void {
  const headers = [
    'Mission ID',
    'Mission Name',
    'Created At',
    'Status',
    'Origin',
    'Destination',
    'Spacecraft',
    'Random Seed',
    'A* Path Cost',
    'A* Nodes Explored',
    'A* Exec Time (ms)',
    'Dijkstra Path Cost',
    'Dijkstra Nodes Explored',
    'Dijkstra Exec Time (ms)',
    'GA Population',
    'GA Generations',
    'GA Best Fitness',
    'GA Improvement (%)',
    'GA Exec Time (ms)',
    'CSP Feasible',
    'CSP Valid Assignments',
    'CSP Nodes Visited',
    'CSP Backtracks',
    'CSP Domains Pruned',
    'Estimated Fuel (kg)',
    'Estimated Duration (days)',
    'Estimated Cost (M USD)',
    'Optimization Score',
    'Dataset Note',
  ];

  const rows = missions.map((m) => [
    m.id,
    m.name,
    m.createdAt,
    m.status,
    getBodyById(m.originId).name,
    getBodyById(m.destinationId).name,
    m.spacecraftName,
    m.seed,
    m.astar.totalCost,
    m.astar.nodesExplored,
    m.astar.executionTimeMs,
    m.dijkstra.totalCost,
    m.dijkstra.nodesExplored,
    m.dijkstra.executionTimeMs,
    m.ga.config.populationSize,
    m.ga.config.generations,
    m.ga.bestIndividual.fitness,
    m.ga.improvementPct,
    m.ga.executionTimeMs,
    m.csp.feasible ? 'Yes' : 'No',
    m.csp.validAssignments.length,
    m.csp.nodesVisited,
    m.csp.backtracks,
    m.csp.domainsPruned,
    m.estimatedFuelKg,
    m.estimatedDurationDays,
    m.estimatedCostMusd,
    m.optimizationScore,
    m.simulatedLabel,
  ]);

  const csvContent = [
    headers.map(escapeCsvCell).join(','),
    ...rows.map((r) => r.map(escapeCsvCell).join(',')),
  ].join('\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  triggerDownload(blob, filename);
}

export function exportSingleMissionGACSV(mission: MissionRecord): void {
  const headers = [
    'Generation',
    'Best Fitness',
    'Average Fitness',
    'Worst Fitness',
    'Best Fuel (kg)',
    'Best Duration (days)',
    'Best Cost (M USD)',
    'Best Optimization Score',
    'Population Diversity (SD)',
  ];
  const rows = mission.ga.history.map((g) => [
    g.generation,
    g.bestFitness,
    g.avgFitness,
    g.worstFitness,
    g.bestFuelKg,
    g.bestDurationDays,
    g.bestCostMusd,
    g.bestScore,
    g.diversity,
  ]);
  const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  triggerDownload(blob, `${mission.id.toLowerCase()}-ga-convergence.csv`);
}

export function exportMissionPDFReport(mission: MissionRecord): void {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const origin = getBodyById(mission.originId);
  const dest = getBodyById(mission.destinationId);

  // Header Banner
  doc.setFillColor(9, 14, 28);
  doc.rect(0, 0, 210, 34, 'F');
  doc.setFillColor(34, 211, 238);
  doc.rect(0, 34, 210, 1.2, 'F');

  doc.setTextColor(226, 232, 240);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(17);
  doc.text('SPACE MISSION PLANNER', 14, 15);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(148, 163, 184);
  doc.text('AI-Powered Space Mission Optimization System · BS Data Science Final Year Project', 14, 22);
  doc.setTextColor(34, 211, 238);
  doc.text(`Report ID: ${mission.id}   |   Seed: ${mission.seed}   |   Status: ${mission.status}`, 14, 28);

  // Mission Overview
  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.text(`1. Mission Overview: ${mission.name}`, 14, 46);

  autoTable(doc, {
    startY: 50,
    theme: 'grid',
    headStyles: { fillColor: [17, 27, 51], textColor: [226, 232, 240], fontSize: 9 },
    bodyStyles: { fontSize: 9, textColor: [30, 41, 59] },
    head: [['Parameter', 'Value', 'Parameter', 'Value']],
    body: [
      ['Departure', origin.name, 'Destination', dest.name],
      ['Selected Spacecraft', mission.spacecraftName, 'Mission Status', mission.status],
      ['Available Fuel Budget', `${mission.availableFuelKg.toLocaleString()} kg`, 'Estimated Fuel Use', `${mission.estimatedFuelKg.toLocaleString()} kg`],
      ['Max Mission Budget', `$${mission.maxBudgetMusd.toLocaleString()}M`, 'Estimated Cost', `$${mission.estimatedCostMusd.toLocaleString()}M`],
      ['Max Duration Window', `${mission.maxDurationDays} days`, 'Estimated Duration', `${mission.estimatedDurationDays} days`],
      ['Payload / Crew', `${mission.requiredPayloadKg.toLocaleString()} kg / ${mission.requiredCrew} crew`, 'Optimization Score', `${mission.optimizationScore} / 100`],
    ],
  });

  // Algorithm Comparison Table
  let y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 10;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.setTextColor(15, 23, 42);
  doc.text('2. Pathfinding Comparison (A* Search vs Dijkstra)', 14, y);

  autoTable(doc, {
    startY: y + 4,
    theme: 'grid',
    headStyles: { fillColor: [17, 27, 51], textColor: [226, 232, 240], fontSize: 9 },
    bodyStyles: { fontSize: 9, textColor: [30, 41, 59] },
    head: [['Algorithm', 'Heuristic', 'Path Cost', 'Path Cells', 'Nodes Explored', 'Peak Frontier', 'Exec Time (ms)']],
    body: [
      [
        'A* Search',
        mission.astar.heuristicUsed,
        mission.astar.found ? String(mission.astar.totalCost) : 'No Path',
        String(mission.astar.pathLength),
        String(mission.astar.nodesExplored),
        String(mission.astar.frontierPeak),
        String(mission.astar.executionTimeMs),
      ],
      [
        'Dijkstra',
        'none (blind)',
        mission.dijkstra.found ? String(mission.dijkstra.totalCost) : 'No Path',
        String(mission.dijkstra.pathLength),
        String(mission.dijkstra.nodesExplored),
        String(mission.dijkstra.frontierPeak),
        String(mission.dijkstra.executionTimeMs),
      ],
    ],
  });

  // Genetic Algorithm Section
  y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 10;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.text('3. Genetic Algorithm Optimization Results', 14, y);

  const waypoints = mission.ga.bestIndividual.genes.waypointIds
    .map((id) => getBodyById(id).name)
    .join(' -> ');

  autoTable(doc, {
    startY: y + 4,
    theme: 'grid',
    headStyles: { fillColor: [88, 28, 135], textColor: [243, 232, 255], fontSize: 9 },
    bodyStyles: { fontSize: 9, textColor: [30, 41, 59] },
    head: [['Metric', 'Value', 'Configuration', 'Value']],
    body: [
      ['Best Fitness', `${mission.ga.bestIndividual.fitness}`, 'Population Size', `${mission.ga.config.populationSize}`],
      ['Fitness Improvement', `+${mission.ga.improvementPct}%`, 'Generations', `${mission.ga.config.generations}`],
      ['Convergence Gen', `Gen ${mission.ga.convergenceGeneration}`, 'Selection Method', mission.ga.config.selectionMethod],
      ['Cruise Throttle', `${mission.ga.bestIndividual.genes.cruiseThrottle}x`, 'Mutation / Crossover', `${Math.round(mission.ga.config.mutationRate * 100)}% / ${Math.round(mission.ga.config.crossoverRate * 100)}%`],
      ['Waypoints Selected', waypoints || 'Direct Transfer', 'Exec Time / Evals', `${mission.ga.executionTimeMs} ms (${mission.ga.evaluationsCount} evals)`],
    ],
  });

  // CSP Validation Section
  y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 10;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.text('4. Constraint Satisfaction Problem (CSP) Validation', 14, y);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(mission.csp.feasible ? 5 : 190, mission.csp.feasible ? 122 : 18, mission.csp.feasible ? 85 : 60);
  doc.text(mission.csp.summary, 14, y + 6, { maxWidth: 182 });

  autoTable(doc, {
    startY: y + 12,
    theme: 'grid',
    headStyles: { fillColor: [17, 27, 51], textColor: [226, 232, 240], fontSize: 9 },
    bodyStyles: { fontSize: 8.5, textColor: [30, 41, 59] },
    head: [['Metric', 'Value']],
    body: [
      ['Feasible Solution Exists', mission.csp.feasible ? 'Yes (All Hard Constraints Satisfied)' : 'No (Hard Constraint Violations Found)'],
      ['Constraint Propagation', mission.csp.propagationUsed ? 'Enabled (Unary Pruning + Forward Checking)' : 'Disabled (Pure Backtracking)'],
      ['Valid Assignments Found', String(mission.csp.validAssignments.length)],
      ['Search Tree Nodes Visited / Backtracks', `${mission.csp.nodesVisited} nodes / ${mission.csp.backtracks} backtracks`],
      ['Domain Pruning', `${mission.csp.initialDomainSize} -> ${mission.csp.prunedDomainSize} tuples (${mission.csp.domainsPruned} pruned)`],
      ['CSP Execution Time', `${mission.csp.executionTimeMs} ms`],
    ],
  });

  if (mission.csp.violations.length > 0) {
    y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 8;
    if (y > 245) {
      doc.addPage();
      y = 20;
    }
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(15, 23, 42);
    doc.text('Constraint Conflicts & Warnings', 14, y);

    autoTable(doc, {
      startY: y + 3,
      theme: 'striped',
      headStyles: { fillColor: [159, 18, 57], textColor: [255, 255, 255], fontSize: 8 },
      bodyStyles: { fontSize: 8, textColor: [30, 41, 59] },
      head: [['Constraint', 'Severity', 'Spacecraft', 'Actual vs Required']],
      body: mission.csp.violations.slice(0, 10).map((v) => [
        v.constraintName,
        v.severity.toUpperCase(),
        v.spacecraftName ?? 'Global',
        `${v.actualValue} / ${v.requiredValue}`,
      ]),
    });
  }

  // Scientific Disclaimer Footer
  const pageCount = doc.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setFontSize(7.5);
    doc.setTextColor(100, 116, 139);
    doc.text(
      'Educational Simulation Notice: Distances, propellant models, and 2D grid routes are simplified for academic algorithm comparison—not physically accurate interplanetary astrodynamics.',
      14,
      286,
      { maxWidth: 165 }
    );
    doc.text(`Page ${i} of ${pageCount}`, 182, 286);
  }

  doc.save(`${mission.id.toLowerCase()}-mission-report.pdf`);
}
