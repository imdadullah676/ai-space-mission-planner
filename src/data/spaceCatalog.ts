import { CelestialBody, CellType, GridConfig, MissionConstraint, Spacecraft } from '../types/mission';

export const GRID_COLS = 24;
export const GRID_ROWS = 16;

/**
 * Educational catalog of solar system bodies.
 * Distances, orbital radii, and delta-v indices are scaled/simplified for
 * academic algorithm benchmarking—NOT ephemeris-accurate astrodynamics.
 */
export const SUN_BODY: CelestialBody = {
  id: 'sun',
  name: 'Sun',
  type: 'star',
  orbitRadiusAU: 0,
  visualOrbitRadius: 0,
  visualRadius: 4.1,
  orbitSpeed: 0,
  initialAngle: 0,
  color: '#f97316',
  accentColor: '#fde047',
  gridCoord: { x: 0, y: 0 },
  distanceFromEarthMkm: 149.6,
  baseDeltaVKms: 29.8,
  minTechTier: 3,
  atmosphere: true,
  gravityMs2: 274.0,
  meanRadiusKm: 696340,
  distanceFromSunLabel: '0 km (System Center)',
  orbitalPeriodLabel: '~230M yrs (Galactic)',
  rotationPeriodLabel: '25.05 d (equator) / 34.4 d (poles)',
  axialTiltDeg: 7.25,
  spinSpeed: 0.25,
  description:
    'A G2V main-sequence star containing 99.86% of the Solar System’s mass. Nuclear fusion in its 15 million K core radiates the energy that illuminates and governs every planetary orbit.',
  hazards: 'Extreme thermal flux, coronal mass ejections, and intense ionizing radiation.',
};

export const CELESTIAL_BODIES: CelestialBody[] = [
  {
    id: 'mercury',
    name: 'Mercury',
    type: 'terrestrial',
    orbitRadiusAU: 0.39,
    visualOrbitRadius: 8.6,
    visualRadius: 0.62,
    orbitSpeed: 1.55,
    initialAngle: 0.9,
    color: '#9ca3af',
    accentColor: '#cbd5e1',
    gridCoord: { x: 2, y: 12 },
    distanceFromEarthMkm: 91.7,
    baseDeltaVKms: 12.6,
    minTechTier: 2,
    atmosphere: false,
    gravityMs2: 3.7,
    meanRadiusKm: 2439.7,
    distanceFromSunLabel: '57.9M km (0.39 AU)',
    orbitalPeriodLabel: '87.97 Earth days',
    rotationPeriodLabel: '58.65 Earth days',
    axialTiltDeg: 0.03,
    spinSpeed: 0.22,
    description:
      'Smallest and innermost planet in the Solar System. Mercury has a heavily cratered silicate crust, an oversized iron core (~85% of its radius), and extreme surface temperature swings from −180 °C to +430 °C.',
    hazards: 'High solar radiation flux & extreme perihelion braking requirement.',
  },
  {
    id: 'venus',
    name: 'Venus',
    type: 'terrestrial',
    orbitRadiusAU: 0.72,
    visualOrbitRadius: 12.8,
    visualRadius: 0.98,
    orbitSpeed: 1.15,
    initialAngle: 2.35,
    color: '#e5b869',
    accentColor: '#fde68a',
    gridCoord: { x: 4, y: 4 },
    distanceFromEarthMkm: 41.4,
    baseDeltaVKms: 7.5,
    minTechTier: 1,
    atmosphere: true,
    gravityMs2: 8.87,
    meanRadiusKm: 6051.8,
    distanceFromSunLabel: '108.2M km (0.72 AU)',
    orbitalPeriodLabel: '224.70 Earth days',
    rotationPeriodLabel: '243.02 d (retrograde)',
    axialTiltDeg: 177.36,
    spinSpeed: -0.15,
    description:
      'Often called Earth’s twin in size and mass, Venus is shrouded in opaque sulfuric-acid clouds over a crushing 92-bar CO₂ atmosphere causing a runaway greenhouse effect (~465 °C surface temperature).',
    hazards: 'Dense sulfuric cloud deck and extreme surface pressure/heat.',
  },
  {
    id: 'earth',
    name: 'Earth',
    type: 'terrestrial',
    orbitRadiusAU: 1.0,
    visualOrbitRadius: 17.5,
    visualRadius: 1.12,
    orbitSpeed: 0.85,
    initialAngle: 0.35,
    color: '#2563eb',
    accentColor: '#38bdf8',
    gridCoord: { x: 2, y: 8 },
    distanceFromEarthMkm: 0,
    baseDeltaVKms: 0,
    minTechTier: 1,
    atmosphere: true,
    gravityMs2: 9.81,
    meanRadiusKm: 6371.0,
    distanceFromSunLabel: '149.6M km (1.00 AU)',
    orbitalPeriodLabel: '365.25 Earth days',
    rotationPeriodLabel: '23h 56m 04s',
    axialTiltDeg: 23.44,
    spinSpeed: 1.1,
    description:
      'The largest terrestrial planet and the only known world harboring liquid surface oceans, active plate tectonics, a protective dipolar magnetosphere, and a nitrogen-oxygen biosphere.',
    hazards: 'Van Allen radiation belts during departure burn.',
  },
  {
    id: 'moon',
    name: 'Moon',
    type: 'moon',
    orbitRadiusAU: 1.0025,
    visualOrbitRadius: 17.5,
    visualRadius: 0.34,
    orbitSpeed: 2.8,
    initialAngle: 1.2,
    color: '#cbd5e1',
    accentColor: '#f1f5f9',
    gridCoord: { x: 6, y: 9 },
    distanceFromEarthMkm: 0.384,
    baseDeltaVKms: 4.1,
    minTechTier: 1,
    atmosphere: false,
    gravityMs2: 1.62,
    meanRadiusKm: 1737.4,
    distanceFromSunLabel: '149.6M km (384,400 km from Earth)',
    orbitalPeriodLabel: '27.32 Earth days (sidereal)',
    rotationPeriodLabel: '27.32 d (tidally locked)',
    axialTiltDeg: 6.68,
    spinSpeed: 0.35,
    description:
      'Earth’s sole natural satellite, formed ~4.5 billion years ago. Its ancient highlands, basaltic maria, and permanently shadowed polar craters make it a primary staging hub for cislunar exploration.',
    hazards: 'Unshielded micrometeoroid impacts & lunar night cold.',
  },
  {
    id: 'mars',
    name: 'Mars',
    type: 'terrestrial',
    orbitRadiusAU: 1.52,
    visualOrbitRadius: 23.2,
    visualRadius: 0.86,
    orbitSpeed: 0.62,
    initialAngle: -0.75,
    color: '#c25e3e',
    accentColor: '#f97316',
    gridCoord: { x: 11, y: 6 },
    distanceFromEarthMkm: 78.3,
    baseDeltaVKms: 9.4,
    minTechTier: 1,
    atmosphere: true,
    gravityMs2: 3.72,
    meanRadiusKm: 3389.5,
    distanceFromSunLabel: '227.9M km (1.52 AU)',
    orbitalPeriodLabel: '686.98 Earth days (1.88 yrs)',
    rotationPeriodLabel: '24h 37m 22s',
    axialTiltDeg: 25.19,
    spinSpeed: 1.04,
    description:
      'Cold desert world colored by iron-oxide dust. Mars hosts Olympus Mons (the Solar System’s tallest volcano), Valles Marineris canyon system, polar water/CO₂ ice caps, and a thin 0.006-bar CO₂ atmosphere.',
    hazards: 'Dust storms, delayed communication latency, and solar energetic particles.',
  },
  {
    id: 'ceres',
    name: 'Ceres',
    type: 'dwarf',
    orbitRadiusAU: 2.77,
    visualOrbitRadius: 28.2,
    visualRadius: 0.44,
    orbitSpeed: 0.42,
    initialAngle: 2.85,
    color: '#8b8a85',
    accentColor: '#a8a29e',
    gridCoord: { x: 14, y: 12 },
    distanceFromEarthMkm: 263.0,
    baseDeltaVKms: 11.8,
    minTechTier: 2,
    atmosphere: false,
    gravityMs2: 0.27,
    meanRadiusKm: 469.7,
    distanceFromSunLabel: '413.7M km (2.77 AU)',
    orbitalPeriodLabel: '4.60 Earth years',
    rotationPeriodLabel: '9h 04m',
    axialTiltDeg: 4.0,
    spinSpeed: 1.4,
    description:
      'The largest body in the main asteroid belt and the only dwarf planet in the inner Solar System. Dawn spacecraft observations revealed bright sodium carbonate salt deposits and subsurface brines.',
    hazards: 'Main belt debris field density.',
  },
  {
    id: 'jupiter',
    name: 'Jupiter',
    type: 'gas-giant',
    orbitRadiusAU: 5.2,
    visualOrbitRadius: 35.0,
    visualRadius: 2.32,
    orbitSpeed: 0.28,
    initialAngle: -2.05,
    color: '#d4a373',
    accentColor: '#fbbf24',
    gridCoord: { x: 18, y: 4 },
    distanceFromEarthMkm: 628.7,
    baseDeltaVKms: 14.9,
    minTechTier: 2,
    atmosphere: true,
    gravityMs2: 24.79,
    meanRadiusKm: 69911,
    distanceFromSunLabel: '778.5M km (5.20 AU)',
    orbitalPeriodLabel: '11.86 Earth years',
    rotationPeriodLabel: '9h 55m 30s',
    axialTiltDeg: 3.13,
    spinSpeed: 2.0,
    description:
      'The Solar System’s most massive planet—more than twice the mass of all other planets combined. Famous for banded ammonia clouds, the centuries-old Great Red Spot anticyclone, and 95 known moons.',
    hazards: 'Intense magnetospheric radiation belt.',
  },
  {
    id: 'europa',
    name: 'Europa',
    type: 'moon',
    orbitRadiusAU: 5.204,
    visualOrbitRadius: 35.0,
    visualRadius: 0.42,
    orbitSpeed: 1.5,
    initialAngle: 0.4,
    color: '#b8d4e3',
    accentColor: '#67e8f9',
    gridCoord: { x: 19, y: 7 },
    distanceFromEarthMkm: 628.3,
    baseDeltaVKms: 16.4,
    minTechTier: 3,
    atmosphere: false,
    gravityMs2: 1.31,
    meanRadiusKm: 1560.8,
    distanceFromSunLabel: '778.5M km (671,100 km from Jupiter)',
    orbitalPeriodLabel: '3.55 Earth days (around Jupiter)',
    rotationPeriodLabel: '3.55 d (tidally locked)',
    axialTiltDeg: 0.1,
    spinSpeed: 0.45,
    description:
      'Galilean moon of Jupiter encased in a fractured water-ice shell above a salty global subsurface ocean maintained by tidal heating—making it one of astrobiology’s top ocean-world targets.',
    hazards: 'Severe Jovian radiation exposure window.',
  },
  {
    id: 'saturn',
    name: 'Saturn',
    type: 'gas-giant',
    orbitRadiusAU: 9.58,
    visualOrbitRadius: 43.8,
    visualRadius: 1.92,
    orbitSpeed: 0.19,
    initialAngle: 1.15,
    color: '#e6c98b',
    accentColor: '#fcd34d',
    gridCoord: { x: 20, y: 12 },
    distanceFromEarthMkm: 1277.4,
    baseDeltaVKms: 18.8,
    minTechTier: 3,
    atmosphere: true,
    gravityMs2: 10.44,
    meanRadiusKm: 58232,
    distanceFromSunLabel: '1.43B km (9.58 AU)',
    orbitalPeriodLabel: '29.45 Earth years',
    rotationPeriodLabel: '10h 33m 38s',
    axialTiltDeg: 26.73,
    spinSpeed: 1.85,
    description:
      'Distinguished by its expansive system of icy rings stretching over 282,000 km across yet averaging only ~10–100 meters thick. Saturn has a mean density lower than liquid water (0.687 g/cm³).',
    hazards: 'Extended solar distance requires RTG or nuclear power.',
  },
  {
    id: 'titan',
    name: 'Titan',
    type: 'moon',
    orbitRadiusAU: 9.588,
    visualOrbitRadius: 43.8,
    visualRadius: 0.46,
    orbitSpeed: 1.1,
    initialAngle: 3.1,
    color: '#d99a4e',
    accentColor: '#fb923c',
    gridCoord: { x: 21, y: 9 },
    distanceFromEarthMkm: 1278.0,
    baseDeltaVKms: 19.6,
    minTechTier: 3,
    atmosphere: true,
    gravityMs2: 1.35,
    meanRadiusKm: 2574.7,
    distanceFromSunLabel: '1.43B km (1.22M km from Saturn)',
    orbitalPeriodLabel: '15.95 Earth days (around Saturn)',
    rotationPeriodLabel: '15.95 d (tidally locked)',
    axialTiltDeg: 0.3,
    spinSpeed: 0.35,
    description:
      'Saturn’s largest moon and the only moon known with a dense atmosphere (1.45 bar nitrogen) and stable liquid methane/ethane lakes and rivers shaping its icy surface.',
    hazards: 'Cryogenic temperatures (−179 °C) and thick atmospheric haze.',
  },
  {
    id: 'uranus',
    name: 'Uranus',
    type: 'ice-giant',
    orbitRadiusAU: 19.22,
    visualOrbitRadius: 51.8,
    visualRadius: 1.42,
    orbitSpeed: 0.13,
    initialAngle: -0.45,
    color: '#67e8f9',
    accentColor: '#a5f3fc',
    gridCoord: { x: 22, y: 3 },
    distanceFromEarthMkm: 2723.9,
    baseDeltaVKms: 21.4,
    minTechTier: 3,
    atmosphere: true,
    gravityMs2: 8.69,
    meanRadiusKm: 25362,
    distanceFromSunLabel: '2.87B km (19.22 AU)',
    orbitalPeriodLabel: '84.01 Earth years',
    rotationPeriodLabel: '17h 14m (retrograde)',
    axialTiltDeg: 97.77,
    spinSpeed: -1.35,
    description:
      'An ice giant rich in water, ammonia, and methane ices that give it a pale cyan hue. Uniquely tipped onto its side at a 97.77° axial tilt, Uranus essentially rolls around the Sun with 13 faint rings.',
    hazards: 'Extreme 42-year seasonal darkness, frigid −224 °C cloud tops, and weak solar flux.',
  },
  {
    id: 'neptune',
    name: 'Neptune',
    type: 'ice-giant',
    orbitRadiusAU: 30.05,
    visualOrbitRadius: 58.6,
    visualRadius: 1.38,
    orbitSpeed: 0.09,
    initialAngle: 2.1,
    color: '#2563eb',
    accentColor: '#60a5fa',
    gridCoord: { x: 22, y: 14 },
    distanceFromEarthMkm: 4351.4,
    baseDeltaVKms: 23.2,
    minTechTier: 3,
    atmosphere: true,
    gravityMs2: 11.15,
    meanRadiusKm: 24622,
    distanceFromSunLabel: '4.50B km (30.05 AU)',
    orbitalPeriodLabel: '164.79 Earth years',
    rotationPeriodLabel: '16h 06m 36s',
    axialTiltDeg: 28.32,
    spinSpeed: 1.45,
    description:
      'The outermost major planet and the first world predicted mathematically before optical discovery. Driven by internal heat, Neptune sustains supersonic winds reaching over 2,100 km/h across deep cobalt clouds.',
    hazards: 'Over 4-hour one-way light time and extreme deep-space delta-v demand.',
  },
];

export const SPACECRAFT_FLEET: Spacecraft[] = [
  {
    id: 'orion-lite',
    name: 'Orion-Lite Cislunar',
    role: 'Short-Range Crew Capsule',
    propulsion: 'Hydrolox Chemical',
    techTier: 1,
    maxFuelKg: 32000,
    fuelEfficiency: 1.0,
    cruiseSpeedIndex: 0.92,
    payloadCapacityKg: 4200,
    crewCapacity: 4,
    dailyOpsCostMusd: 0.95,
    launchCostMusd: 185,
    reliability: 0.96,
    maxRangeMkm: 120,
    available: true,
    description: 'Flight-proven cislunar and inner-system capsule optimized for reliability and low launch cost.',
  },
  {
    id: 'ares-cargo',
    name: 'Ares Heavy Cargo',
    role: 'Interplanetary Freighter',
    propulsion: 'Methalox Bipropellant',
    techTier: 2,
    maxFuelKg: 88000,
    fuelEfficiency: 1.28,
    cruiseSpeedIndex: 1.06,
    payloadCapacityKg: 26000,
    crewCapacity: 2,
    dailyOpsCostMusd: 1.45,
    launchCostMusd: 410,
    reliability: 0.94,
    maxRangeMkm: 480,
    available: true,
    description: 'High-capacity Mars and asteroid belt cargo vessel built for sustained logistics transfers.',
  },
  {
    id: 'helios-ion',
    name: 'Helios Ion Explorer',
    role: 'Fuel-Efficient Deep Probe',
    propulsion: 'Solar-Electric Hall Thruster',
    techTier: 2,
    maxFuelKg: 24000,
    fuelEfficiency: 2.35,
    cruiseSpeedIndex: 0.78,
    payloadCapacityKg: 3500,
    crewCapacity: 0,
    dailyOpsCostMusd: 0.65,
    launchCostMusd: 260,
    reliability: 0.98,
    maxRangeMkm: 950,
    available: true,
    description: 'Uncrewed xenon-ion surveyor trading transit time for dramatic propellant efficiency.',
  },
  {
    id: 'chronos-ntr',
    name: 'Chronos NTR Cruiser',
    role: 'Fast Deep-Space Vessel',
    propulsion: 'Nuclear Thermal Propulsion',
    techTier: 3,
    maxFuelKg: 115000,
    fuelEfficiency: 1.85,
    cruiseSpeedIndex: 1.52,
    payloadCapacityKg: 18500,
    crewCapacity: 6,
    dailyOpsCostMusd: 2.35,
    launchCostMusd: 790,
    reliability: 0.92,
    maxRangeMkm: 1650,
    available: true,
    description: 'Outer-planet capable nuclear thermal cruiser reducing transit durations by up to 38%.',
  },
  {
    id: 'voyager-x',
    name: 'Voyager-X Flagship',
    role: 'Outer System Science Platform',
    propulsion: 'Hybrid Fusion-Electric',
    techTier: 3,
    maxFuelKg: 95000,
    fuelEfficiency: 2.15,
    cruiseSpeedIndex: 1.38,
    payloadCapacityKg: 12000,
    crewCapacity: 4,
    dailyOpsCostMusd: 2.05,
    launchCostMusd: 680,
    reliability: 0.95,
    maxRangeMkm: 2100,
    available: true,
    description: 'Long-endurance outer-system flagship shielded for Jovian radiation and Titan descents.',
  },
  {
    id: 'polaris-shuttle',
    name: 'Polaris Refuel Shuttle',
    role: 'Orbital Maintenance (In Refit)',
    propulsion: 'Hypergolic Storable',
    techTier: 1,
    maxFuelKg: 18000,
    fuelEfficiency: 0.85,
    cruiseSpeedIndex: 0.84,
    payloadCapacityKg: 2800,
    crewCapacity: 3,
    dailyOpsCostMusd: 0.72,
    launchCostMusd: 140,
    reliability: 0.91,
    maxRangeMkm: 85,
    available: false,
    description: 'Currently offline for scheduled thermal shield refurbishment—used to test CSP availability rules.',
  },
];

export const DEFAULT_CONSTRAINTS: MissionConstraint[] = [
  {
    id: 'c-fuel',
    name: 'Fuel Capacity Limit',
    description: 'Allocated propellant must not exceed both the mission fuel budget and the spacecraft tank capacity.',
    category: 'fuel',
    enabled: true,
    hard: true,
    thresholdValue: 65000,
    unit: 'kg',
  },
  {
    id: 'c-budget',
    name: 'Maximum Mission Budget',
    description: 'Total launch, operations, and propellant expenditure must stay within approved funding.',
    category: 'budget',
    enabled: true,
    hard: true,
    thresholdValue: 950,
    unit: 'M USD',
  },
  {
    id: 'c-duration',
    name: 'Maximum Mission Duration',
    description: 'End-to-end transfer duration cannot exceed mission window or life-support limits.',
    category: 'duration',
    enabled: true,
    hard: true,
    thresholdValue: 420,
    unit: 'days',
  },
  {
    id: 'c-payload',
    name: 'Payload Capacity',
    description: 'Spacecraft cargo bay must carry the full required scientific or logistics payload mass.',
    category: 'payload',
    enabled: true,
    hard: true,
    thresholdValue: 3000,
    unit: 'kg',
  },
  {
    id: 'c-crew',
    name: 'Crew Accommodation',
    description: 'Spacecraft habitat must safely support the required crew headcount (0 for robotic probes).',
    category: 'crew',
    enabled: true,
    hard: true,
    thresholdValue: 2,
    unit: 'crew',
  },
  {
    id: 'c-range',
    name: 'Propulsion Range',
    description: 'Destination transfer distance must fall within the spacecraft’s certified operational range.',
    category: 'range',
    enabled: true,
    hard: true,
    thresholdValue: 100,
    unit: '% dist',
  },
  {
    id: 'c-tech',
    name: 'Destination Technology Tier',
    description: 'Spacecraft radiation shielding and power systems must satisfy the destination environment tier.',
    category: 'tech',
    enabled: true,
    hard: true,
    thresholdValue: 1,
    unit: 'tier',
  },
  {
    id: 'c-availability',
    name: 'Fleet Availability',
    description: 'Selected spacecraft must be flight-ready and not undergoing scheduled refurbishment.',
    category: 'availability',
    enabled: true,
    hard: true,
    thresholdValue: 1,
    unit: 'ready',
  },
  {
    id: 'c-safety',
    name: 'Reserve Safety Margin',
    description: 'Maintain an emergency reserve propellant cushion above nominal transfer demand.',
    category: 'safety',
    enabled: true,
    hard: false,
    thresholdValue: 10,
    unit: '% reserve',
  },
];

export function createDefaultGrid(startId = 'earth', goalId = 'mars'): GridConfig {
  const cells: CellType[][] = Array.from({ length: GRID_ROWS }, () =>
    Array.from({ length: GRID_COLS }, () => 'empty' as CellType)
  );

  // Simulated asteroid belt & obstacle formations (educational grid hazards)
  const obstacles: [number, number][] = [
    [7, 4], [7, 5], [7, 6], [7, 7],
    [13, 1], [13, 2], [13, 3], [13, 4], [13, 5],
    [15, 7], [15, 8], [15, 9], [15, 10],
    [9, 11], [10, 11], [11, 11], [12, 11],
    [17, 10], [17, 11], [17, 12],
    [5, 12], [6, 12],
  ];

  // High-cost nebula / debris turbulence zones
  const nebulas: [number, number][] = [
    [8, 6], [8, 7], [8, 8], [9, 7], [9, 8],
    [14, 5], [14, 6], [14, 7],
    [18, 8], [18, 9], [19, 8], [19, 9],
  ];

  // Gravity-well penalty zones (near massive bodies or Lagrange turbulence)
  const gravityWells: [number, number][] = [
    [10, 5], [10, 6], [12, 5], [12, 6],
    [17, 3], [17, 4], [17, 5], [18, 5],
  ];

  // Solar radiation storm bands
  const radiation: [number, number][] = [
    [4, 6], [4, 7], [5, 6],
    [11, 1], [11, 2], [12, 2],
    [16, 13], [17, 13], [18, 13],
  ];

  for (const [x, y] of obstacles) {
    if (cells[y]?.[x] !== undefined) cells[y][x] = 'obstacle';
  }
  for (const [x, y] of nebulas) {
    if (cells[y]?.[x] !== undefined) cells[y][x] = 'nebula';
  }
  for (const [x, y] of gravityWells) {
    if (cells[y]?.[x] !== undefined) cells[y][x] = 'gravity-well';
  }
  for (const [x, y] of radiation) {
    if (cells[y]?.[x] !== undefined) cells[y][x] = 'radiation';
  }

  const startBody = getBodyById(startId);
  const goalBody = getBodyById(goalId);
  const start = { ...startBody.gridCoord };
  const goal = { ...goalBody.gridCoord };

  // Ensure start and goal cells are always traversable
  cells[start.y][start.x] = 'empty';
  cells[goal.y][goal.x] = 'empty';

  return {
    cols: GRID_COLS,
    rows: GRID_ROWS,
    start,
    goal,
    cells,
    allowDiagonal: true,
    cardinalCost: 1.0,
    diagonalCost: 1.414,
    nebulaCost: 2.8,
    gravityCost: 2.2,
    radiationCost: 3.4,
    heuristic: 'octile',
  };
}

export function getBodyById(id: string): CelestialBody {
  return CELESTIAL_BODIES.find((b) => b.id === id) ?? CELESTIAL_BODIES[2];
}

export function getSpacecraftById(id: string): Spacecraft {
  return SPACECRAFT_FLEET.find((s) => s.id === id) ?? SPACECRAFT_FLEET[0];
}

export function estimateInterplanetaryDistance(originId: string, destinationId: string): number {
  if (originId === destinationId) return 0;
  const a = getBodyById(originId);
  const b = getBodyById(destinationId);
  if ((a.id === 'earth' && b.id === 'moon') || (a.id === 'moon' && b.id === 'earth')) {
    return 0.384;
  }
  if ((a.id === 'jupiter' && b.id === 'europa') || (a.id === 'europa' && b.id === 'jupiter')) {
    return 0.671;
  }
  if ((a.id === 'saturn' && b.id === 'titan') || (a.id === 'titan' && b.id === 'saturn')) {
    return 1.22;
  }
  // Simplified radial difference in AU converted to million km (1 AU ≈ 149.6 Mkm)
  // Plus a small offset so same-orbit moon transfers stay distinct
  const auDiff = Math.abs(a.orbitRadiusAU - b.orbitRadiusAU);
  const base = auDiff * 149.6 * 1.18;
  return Math.max(24, Number(base.toFixed(1)));
}

export const SCIENTIFIC_ASSUMPTIONS = [
  {
    title: 'Simplified 2D/3D Geometry',
    detail:
      'Planet positions on the 24×16 grid and visual orbital radii are scaled for educational pathfinding comparison. They do not model Keplerian ephemerides, orbital inclination, or patched-conic trajectories.',
  },
  {
    title: 'Simulated Distance & Fuel Model',
    detail:
      'Interplanetary distance estimates use scaled radial differences (AU × 149.6 Mkm × 1.18 transfer arc factor). Propellant mass combines spacecraft efficiency indices, simplified delta-v tiers, and grid hazard penalties.',
  },
  {
    title: 'Deterministic Reproducibility',
    detail:
      'Genetic Algorithm population initialization, selection, crossover, and mutation run through a Mulberry32 seeded PRNG. Identical seeds and parameters always produce identical results for viva verification.',
  },
  {
    title: 'Heuristic Admissibility',
    detail:
      'A* guarantees optimal grid paths when the selected heuristic never overestimates actual remaining cost (Manhattan for 4-way movement, Octile for 8-way, Euclidean as a consistent lower bound).',
  },
];
