import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  ChevronDown,
  ChevronUp,
  Pause,
  Play,
  RotateCcw,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { CELESTIAL_BODIES, getBodyById, SUN_BODY } from '../data/spaceCatalog';
import { CelestialBody } from '../types/mission';

interface SolarSystem3DProps {
  originId: string;
  destinationId: string;
  waypointIds?: string[];
  focusedBodyId?: string | null;
  onSelectBody?: (body: CelestialBody) => void;
  onMissionProgress?: (progress01: number) => void;
  estimatedDurationDays?: number;
  heightClass?: string;
  showProgressBar?: boolean;
  externalResetSignal?: number;
}

// Pre-allocated math helpers (zero GC inside animation loop)
const _vA = new THREE.Vector3();
const _vB = new THREE.Vector3();
const _vMid = new THREE.Vector3();
const _craftPos = new THREE.Vector3();
const _craftNext = new THREE.Vector3();
const _camDir = new THREE.Vector3();
const _dummy = new THREE.Object3D();
const _color = new THREE.Color();

function detectSoftwareWebGL(): boolean {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

function resolveBody(id: string): CelestialBody {
  if (id === 'sun') return SUN_BODY;
  return getBodyById(id);
}

/** High-resolution procedural CanvasTextures (zero external URL / 404 risk) */
function createPlanetTexture(bodyId: string, baseHex: string, accentHex: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  if (bodyId === 'jupiter') {
    const bands = ['#c48f65', '#e6ccb2', '#9c6644', '#ddb892', '#b08968', '#7f5539', '#ede0d4', '#bc6c25', '#d5a87a'];
    for (let y = 0; y < 512; y += 8) {
      ctx.fillStyle = bands[Math.floor((y / 512) * bands.length * 2.1) % bands.length];
      ctx.globalAlpha = 0.72;
      ctx.fillRect(0, y, 1024, 9 + Math.sin(y * 0.12) * 3);
    }
    // Atmospheric swirls
    ctx.globalAlpha = 0.2;
    ctx.fillStyle = '#fef3c7';
    for (let i = 0; i < 42; i++) {
      ctx.beginPath();
      ctx.ellipse((i * 89) % 1024, 30 + ((i * 37) % 452), 45 + (i % 35), 5 + (i % 6), 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // Great Red Spot
    ctx.globalAlpha = 0.9;
    ctx.fillStyle = '#a44a3f';
    ctx.beginPath();
    ctx.ellipse(640, 305, 68, 34, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ede0d4';
    ctx.lineWidth = 6;
    ctx.stroke();
    ctx.fillStyle = '#c26552';
    ctx.beginPath();
    ctx.ellipse(635, 305, 38, 17, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (bodyId === 'saturn') {
    const bands = ['#e9d8a6', '#d9bf82', '#c8aa6e', '#f3e5ab', '#bfa065', '#dfd0a8'];
    for (let y = 0; y < 512; y += 6) {
      ctx.fillStyle = bands[Math.floor((y / 512) * bands.length * 2.4) % bands.length];
      ctx.globalAlpha = 0.78;
      ctx.fillRect(0, y, 1024, 7);
    }
    ctx.globalAlpha = 0.2;
    ctx.fillStyle = '#78716c';
    ctx.fillRect(0, 0, 1024, 32);
    ctx.fillRect(0, 480, 1024, 32);
  } else if (bodyId === 'uranus') {
    const grad = ctx.createLinearGradient(0, 0, 0, 512);
    grad.addColorStop(0, '#99f6e4');
    grad.addColorStop(0.35, '#67e8f9');
    grad.addColorStop(0.65, '#38bdf8');
    grad.addColorStop(1, '#a5f3fc');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1024, 512);
    ctx.globalAlpha = 0.14;
    ctx.fillStyle = '#ffffff';
    for (let y = 40; y < 480; y += 34) {
      ctx.fillRect(0, y, 1024, 12);
    }
  } else if (bodyId === 'neptune') {
    const grad = ctx.createLinearGradient(0, 0, 0, 512);
    grad.addColorStop(0, '#1e3a8a');
    grad.addColorStop(0.3, '#2563eb');
    grad.addColorStop(0.55, '#1d4ed8');
    grad.addColorStop(0.8, '#3b82f6');
    grad.addColorStop(1, '#1e40af');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1024, 512);
    // High-altitude methane cirrus streaks
    ctx.globalAlpha = 0.35;
    ctx.fillStyle = '#93c5fd';
    for (let i = 0; i < 24; i++) {
      ctx.fillRect((i * 113) % 900, 38 + ((i * 47) % 420), 120 + (i % 90), 5);
    }
    // Great Dark Spot
    ctx.globalAlpha = 0.72;
    ctx.fillStyle = '#172554';
    ctx.beginPath();
    ctx.ellipse(380, 290, 56, 28, -0.05, 0, Math.PI * 2);
    ctx.fill();
  } else if (bodyId === 'earth') {
    const ocean = ctx.createLinearGradient(0, 0, 0, 512);
    ocean.addColorStop(0, '#0f3f7a');
    ocean.addColorStop(0.5, '#1d4ed8');
    ocean.addColorStop(1, '#0f3f7a');
    ctx.fillStyle = ocean;
    ctx.fillRect(0, 0, 1024, 512);
    // Stylized continents
    ctx.fillStyle = '#2d6a4f';
    const lands: [number, number, number, number, number][] = [
      [215, 165, 95, 65, 0.2], [285, 315, 58, 86, -0.15],
      [525, 160, 108, 56, 0.1], [565, 275, 76, 86, 0.05],
      [740, 175, 138, 66, -0.1], [825, 345, 56, 40, 0.2],
    ];
    for (const [cx, cy, rx, ry, rot] of lands) {
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx, ry, rot, 0, Math.PI * 2);
      ctx.fill();
    }
    // Arid belt tints
    ctx.fillStyle = '#b58d58';
    ctx.globalAlpha = 0.55;
    ctx.beginPath();
    ctx.ellipse(540, 232, 68, 22, 0.05, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(825, 345, 32, 18, 0.1, 0, Math.PI * 2);
    ctx.fill();
    // Polar ice caps
    ctx.globalAlpha = 0.95;
    ctx.fillStyle = '#f1f5f9';
    ctx.fillRect(0, 0, 1024, 30);
    ctx.fillRect(0, 482, 1024, 30);
    // Cloud streaks
    ctx.fillStyle = '#ffffff';
    ctx.globalAlpha = 0.28;
    for (let i = 0; i < 34; i++) {
      ctx.beginPath();
      ctx.ellipse((i * 83) % 1024, 48 + ((i * 53) % 410), 68 + (i % 45), 11, 0.08, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (bodyId === 'mars') {
    ctx.fillStyle = '#a8472a';
    ctx.fillRect(0, 0, 1024, 512);
    ctx.fillStyle = '#7c2d12';
    ctx.globalAlpha = 0.48;
    for (let i = 0; i < 36; i++) {
      ctx.beginPath();
      ctx.ellipse((i * 119) % 1024, 44 + ((i * 61) % 420), 42 + (i % 50), 22 + (i % 24), 0.1, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#d97746';
    ctx.globalAlpha = 0.35;
    for (let i = 0; i < 20; i++) {
      ctx.beginPath();
      ctx.ellipse((i * 167 + 40) % 1024, 70 + ((i * 43) % 370), 34, 18, -0.1, 0, Math.PI * 2);
      ctx.fill();
    }
    // Polar ice caps
    ctx.globalAlpha = 0.9;
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(0, 0, 1024, 20);
    ctx.fillRect(0, 492, 1024, 20);
  } else if (bodyId === 'venus') {
    const grad = ctx.createLinearGradient(0, 0, 0, 512);
    grad.addColorStop(0, '#c79953');
    grad.addColorStop(0.5, '#e8c170');
    grad.addColorStop(1, '#c48f48');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1024, 512);
    ctx.globalAlpha = 0.28;
    ctx.fillStyle = '#fef3c7';
    for (let i = 0; i < 26; i++) {
      ctx.beginPath();
      ctx.ellipse((i * 97) % 1024, 30 + ((i * 41) % 452), 140, 18, 0.08, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (bodyId === 'sun') {
    const grad = ctx.createLinearGradient(0, 0, 0, 512);
    grad.addColorStop(0, '#fef08a');
    grad.addColorStop(0.35, '#fb923c');
    grad.addColorStop(0.65, '#f97316');
    grad.addColorStop(1, '#fde047');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1024, 512);
    ctx.globalAlpha = 0.36;
    ctx.fillStyle = '#fef9c3';
    for (let i = 0; i < 110; i++) {
      ctx.beginPath();
      ctx.arc((i * 127) % 1024, (i * 73) % 512, 10 + (i % 24), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 0.32;
    ctx.fillStyle = '#b45309';
    for (let i = 0; i < 22; i++) {
      ctx.beginPath();
      ctx.arc((i * 193 + 30) % 1024, 90 + ((i * 89) % 330), 6 + (i % 10), 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    // Cratered rocky / icy moon or dwarf planet
    ctx.fillStyle = accentHex;
    ctx.globalAlpha = 0.28;
    for (let i = 0; i < 58; i++) {
      ctx.beginPath();
      ctx.arc((i * 113) % 1024, (i * 79) % 512, 8 + (i % 26), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 0.22;
    ctx.fillStyle = '#0f172a';
    for (let i = 0; i < 36; i++) {
      ctx.beginPath();
      ctx.arc((i * 83 + 28) % 1024, (i * 59 + 18) % 512, 5 + (i % 18), 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.globalAlpha = 1;
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  return texture;
}

function createRingTexture(variant: 'saturn' | 'uranus'): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 16;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 0, 256, 0);
  if (variant === 'saturn') {
    grad.addColorStop(0.0, 'rgba(210, 185, 130, 0)');
    grad.addColorStop(0.14, 'rgba(210, 185, 130, 0.72)');
    grad.addColorStop(0.35, 'rgba(244, 228, 188, 0.94)');
    grad.addColorStop(0.54, 'rgba(165, 140, 96, 0.48)');
    grad.addColorStop(0.62, 'rgba(20, 20, 30, 0.1)'); // Cassini Division
    grad.addColorStop(0.7, 'rgba(225, 202, 154, 0.84)');
    grad.addColorStop(0.92, 'rgba(180, 156, 112, 0.34)');
    grad.addColorStop(1.0, 'rgba(180, 156, 112, 0)');
  } else {
    grad.addColorStop(0.0, 'rgba(165, 243, 252, 0)');
    grad.addColorStop(0.3, 'rgba(165, 243, 252, 0.32)');
    grad.addColorStop(0.55, 'rgba(103, 232, 249, 0.5)');
    grad.addColorStop(0.72, 'rgba(165, 243, 252, 0.16)');
    grad.addColorStop(0.88, 'rgba(207, 250, 254, 0.38)');
    grad.addColorStop(1.0, 'rgba(165, 243, 252, 0)');
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 16);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createGlowTexture(innerHex: string, outerRgba: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(64, 64, 6, 64, 64, 64);
  grad.addColorStop(0, innerHex);
  grad.addColorStop(0.3, outerRgba);
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createPlanetLabelSprite(text: string): { sprite: THREE.Sprite; tex: THREE.CanvasTexture; mat: THREE.SpriteMaterial } {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;
  ctx.font = '600 26px "IBM Plex Mono", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(5, 9, 20, 0.78)';
  const tw = Math.min(234, ctx.measureText(text).width + 28);
  ctx.beginPath();
  ctx.roundRect((256 - tw) / 2, 12, tw, 40, 8);
  ctx.fill();
  ctx.fillStyle = '#e2e8f0';
  ctx.fillText(text, 128, 33);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(5.4, 1.35, 1);
  return { sprite, tex, mat };
}

/** Composite 7-part procedural deep-space spacecraft model */
function buildSpacecraftGroup(): THREE.Group {
  const group = new THREE.Group();

  const hullMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    metalness: 0.72,
    roughness: 0.28,
  });
  const goldFoilMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    metalness: 0.9,
    roughness: 0.22,
  });
  const panelMat = new THREE.MeshStandardMaterial({
    color: 0x0284c7,
    emissive: 0x0369a1,
    emissiveIntensity: 0.35,
    metalness: 0.65,
    roughness: 0.18,
  });
  const darkMetalMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    metalness: 0.85,
    roughness: 0.35,
  });
  const plumeMat = new THREE.MeshBasicMaterial({
    color: 0x22d3ee,
    transparent: true,
    opacity: 0.85,
  });

  // 1. Main command bus
  const bus = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, 0.95, 16), hullMat);
  bus.rotation.x = Math.PI / 2;
  group.add(bus);

  // 2. Nose cone via LatheGeometry
  const nosePts = [
    new THREE.Vector2(0.0, 0.44),
    new THREE.Vector2(0.14, 0.28),
    new THREE.Vector2(0.28, 0.0),
  ];
  const nose = new THREE.Mesh(new THREE.LatheGeometry(nosePts, 16), goldFoilMat);
  nose.rotation.x = Math.PI / 2;
  nose.position.z = 0.47;
  group.add(nose);

  // 3. Structural adapter collar
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.33, 0.33, 0.16, 16), goldFoilMat);
  collar.rotation.x = Math.PI / 2;
  collar.position.z = -0.15;
  group.add(collar);

  // 4 & 5. Solar wings & truss boom
  const boom = new THREE.Mesh(new THREE.BoxGeometry(2.7, 0.05, 0.06), darkMetalMat);
  boom.position.z = -0.12;
  group.add(boom);

  const leftWing = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.03, 0.44), panelMat);
  leftWing.position.set(-0.94, 0, -0.12);
  group.add(leftWing);

  const rightWing = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.03, 0.44), panelMat);
  rightWing.position.set(0.94, 0, -0.12);
  group.add(rightWing);

  // 6. High-gain comms dish
  const dishPts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.16, 0.04),
    new THREE.Vector2(0.26, 0.12),
  ];
  const dish = new THREE.Mesh(new THREE.LatheGeometry(dishPts, 16), hullMat);
  dish.position.set(0, 0.38, 0.12);
  group.add(dish);

  // 7. Ion thruster nozzle & cyan plume
  const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.24, 0.26, 12), darkMetalMat);
  nozzle.rotation.x = Math.PI / 2;
  nozzle.position.z = -0.6;
  group.add(nozzle);

  const plume = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.72, 12), plumeMat);
  plume.rotation.x = -Math.PI / 2;
  plume.position.z = -1.08;
  group.add(plume);

  group.scale.setScalar(1.1);
  return group;
}

export function SolarSystem3D({
  originId,
  destinationId,
  waypointIds = [],
  focusedBodyId = null,
  onSelectBody,
  onMissionProgress,
  estimatedDurationDays,
  heightClass = 'h-[440px] lg:h-[520px]',
  showProgressBar = false,
  externalResetSignal = 0,
}: SolarSystem3DProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const [playing, setPlaying] = useState(true);
  const [speedMult, setSpeedMult] = useState(1.0);
  const [showOrbits, setShowOrbits] = useState(true);
  const [showRoute, setShowRoute] = useState(true);
  const [showLabels, setShowLabels] = useState(true);
  const [controlsOpen, setControlsOpen] = useState(true);
  const [hoveredName, setHoveredName] = useState<string | null>(null);
  const [selectedBody, setSelectedBody] = useState<CelestialBody | null>(null);
  const [progressPct, setProgressPct] = useState(0);
  const [webglError, setWebglError] = useState<string | null>(null);

  const playingRef = useRef(playing);
  const speedRef = useRef(speedMult);
  const showOrbitsRef = useRef(showOrbits);
  const showRouteRef = useRef(showRoute);
  const showLabelsRef = useRef(showLabels);
  const routeIdsRef = useRef({ originId, destinationId, waypointIds });
  const focusedRef = useRef<string | null>(focusedBodyId);
  const onSelectRef = useRef(onSelectBody);
  const onProgressRef = useRef(onMissionProgress);

  const resetCamRef = useRef<(() => void) | null>(null);
  const zoomCamRef = useRef<((factor: number) => void) | null>(null);
  const resetMissionRef = useRef<(() => void) | null>(null);

  playingRef.current = playing;
  speedRef.current = speedMult;
  showOrbitsRef.current = showOrbits;
  showRouteRef.current = showRoute;
  showLabelsRef.current = showLabels;
  routeIdsRef.current = { originId, destinationId, waypointIds };
  focusedRef.current = focusedBodyId;
  onSelectRef.current = onSelectBody;
  onProgressRef.current = onMissionProgress;

  useEffect(() => {
    if (externalResetSignal > 0) {
      resetMissionRef.current?.();
      setProgressPct(0);
    }
  }, [externalResetSignal]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglError('WebGL is unavailable in this browser environment.');
      return;
    }

    const width = Math.max(300, container.clientWidth);
    const height = Math.max(280, container.clientHeight);

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    const maxAniso = renderer.capabilities.getMaxAnisotropy();

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#040711');
    scene.fog = new THREE.FogExp2('#040711', 0.0028);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTex = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(46, width / height, 0.5, 620);
    const defaultCamPos = new THREE.Vector3(0, 44, 78);
    camera.position.copy(defaultCamPos);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.minDistance = 8;
    controls.maxDistance = 175;
    controls.maxPolarAngle = Math.PI * 0.495;

    const targetCamPos = defaultCamPos.clone();
    const targetLookAt = new THREE.Vector3(0, 0, 0);
    let transitioningCam = false;
    controls.addEventListener('start', () => {
      transitioningCam = false;
    });

    resetCamRef.current = () => {
      targetCamPos.copy(defaultCamPos);
      targetLookAt.set(0, 0, 0);
      transitioningCam = true;
    };

    zoomCamRef.current = (factor: number) => {
      transitioningCam = false;
      _camDir.subVectors(camera.position, controls.target);
      const nextDist = THREE.MathUtils.clamp(_camDir.length() * factor, controls.minDistance, controls.maxDistance);
      _camDir.normalize().multiplyScalar(nextDist);
      camera.position.copy(controls.target).add(_camDir);
    };

    // Lighting rig: warm solar point light + cool sky/ground fill + soft rim light
    const sunLight = new THREE.PointLight(0xfff1d0, 3.6, 260, 0.45);
    sunLight.position.set(0, 0, 0);
    scene.add(sunLight);

    const hemiLight = new THREE.HemisphereLight(0x93c5fd, 0x1e1b4b, 0.92);
    scene.add(hemiLight);

    const rimLight = new THREE.DirectionalLight(0x67e8f9, 0.5);
    rimLight.position.set(-55, 42, -50);
    scene.add(rimLight);

    const disposables: { dispose: () => void }[] = [envTex];

    // Deep-space 3D Starfield
    const starCount = 1600;
    const starPositions = new Float32Array(starCount * 3);
    const starColors = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      const r = 140 + ((i * 53) % 210);
      const theta = ((i * 1.6180339) % 1) * Math.PI * 2;
      const phi = Math.acos(2 * ((i * 0.7548776) % 1) - 1);
      starPositions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      starPositions[i * 3 + 1] = r * Math.cos(phi);
      starPositions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);

      if (i % 6 === 0) _color.set('#a5f3fc');
      else if (i % 9 === 0) _color.set('#d8b4fe');
      else if (i % 13 === 0) _color.set('#fde68a');
      else _color.set('#e2e8f0');
      starColors[i * 3] = _color.r;
      starColors[i * 3 + 1] = _color.g;
      starColors[i * 3 + 2] = _color.b;
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
    starGeo.setAttribute('color', new THREE.BufferAttribute(starColors, 3));
    const starMat = new THREE.PointsMaterial({
      size: 0.85,
      vertexColors: true,
      transparent: true,
      opacity: 0.88,
      sizeAttenuation: true,
    });
    scene.add(new THREE.Points(starGeo, starMat));
    disposables.push(starGeo, starMat);

    // Sun (Clickable with layered corona glow)
    const sunTex = createPlanetTexture('sun', '#f97316', '#fde047');
    sunTex.anisotropy = maxAniso;
    const sunGeo = new THREE.SphereGeometry(SUN_BODY.visualRadius, 40, 40);
    const sunMat = new THREE.MeshBasicMaterial({ map: sunTex });
    const sunMesh = new THREE.Mesh(sunGeo, sunMat);
    sunMesh.userData = { bodyId: 'sun', bodyName: 'Sun' };
    sunMesh.layers.enable(1);
    scene.add(sunMesh);

    const glowTex = createGlowTexture('#fef08a', 'rgba(249, 115, 22, 0.36)');
    const glowMat = new THREE.SpriteMaterial({
      map: glowTex,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const sunGlow = new THREE.Sprite(glowMat);
    sunGlow.scale.set(17.5, 17.5, 1);
    scene.add(sunGlow);
    disposables.push(sunTex, sunGeo, sunMat, glowTex, glowMat);

    // Asteroid Belt (InstancedMesh between Mars and Jupiter)
    const beltCount = 300;
    const rockGeo = new THREE.DodecahedronGeometry(0.18, 0);
    const rockMat = new THREE.MeshStandardMaterial({
      color: 0x94a3b8,
      roughness: 0.88,
      metalness: 0.14,
    });
    const asteroidBelt = new THREE.InstancedMesh(rockGeo, rockMat, beltCount);
    for (let i = 0; i < beltCount; i++) {
      const angle = (i / beltCount) * Math.PI * 2 + Math.sin(i * 12.3) * 0.15;
      const dist = 26.6 + (((i * 17) % 100) / 100) * 3.8;
      const yOff = Math.sin(i * 4.7) * 0.65;
      _dummy.position.set(Math.cos(angle) * dist, yOff, Math.sin(angle) * dist);
      _dummy.rotation.set(i * 0.4, i * 0.7, i * 0.2);
      const s = 0.6 + (((i * 23) % 100) / 100) * 1.1;
      _dummy.scale.set(s, s * 0.85, s * 1.1);
      _dummy.updateMatrix();
      asteroidBelt.setMatrixAt(i, _dummy.matrix);
      _color.setHSL(0.08, 0.08, 0.42 + (((i * 13) % 30) / 100));
      asteroidBelt.setColorAt(i, _color);
    }
    asteroidBelt.instanceMatrix.needsUpdate = true;
    if (asteroidBelt.instanceColor) asteroidBelt.instanceColor.needsUpdate = true;
    asteroidBelt.computeBoundingSphere();
    scene.add(asteroidBelt);
    disposables.push(rockGeo, rockMat);

    // Groups for toggleable orbits and labels
    const orbitsGroup = new THREE.Group();
    scene.add(orbitsGroup);
    const labelsGroup = new THREE.Group();
    scene.add(labelsGroup);

    const planetOrbitRadii = new Set<number>();
    const bodyMeshes = new Map<string, THREE.Mesh>();
    const bodyLabels = new Map<string, THREE.Sprite>();
    const clickableMeshes: THREE.Mesh[] = [sunMesh];
    const angles = new Map<string, number>();
    bodyMeshes.set('sun', sunMesh);

    const sunLabel = createPlanetLabelSprite('Sun');
    sunLabel.sprite.position.set(0, SUN_BODY.visualRadius + 1.8, 0);
    labelsGroup.add(sunLabel.sprite);
    bodyLabels.set('sun', sunLabel.sprite);
    disposables.push(sunLabel.tex, sunLabel.mat);

    CELESTIAL_BODIES.forEach((body) => {
      angles.set(body.id, body.initialAngle);

      if (body.type !== 'moon' && !planetOrbitRadii.has(body.visualOrbitRadius)) {
        planetOrbitRadii.add(body.visualOrbitRadius);
        const orbitGeo = new THREE.RingGeometry(
          body.visualOrbitRadius - 0.07,
          body.visualOrbitRadius + 0.07,
          144
        );
        const orbitMat = new THREE.MeshBasicMaterial({
          color: 0x38bdf8,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.22,
          depthWrite: false,
        });
        const ring = new THREE.Mesh(orbitGeo, orbitMat);
        ring.rotation.x = Math.PI / 2;
        orbitsGroup.add(ring);
        disposables.push(orbitGeo, orbitMat);
      }

      const tex = createPlanetTexture(body.id, body.color, body.accentColor);
      tex.anisotropy = maxAniso;
      const geo = new THREE.SphereGeometry(body.visualRadius, 32, 32);
      const mat = new THREE.MeshStandardMaterial({
        map: tex,
        roughness: body.type === 'gas-giant' || body.type === 'ice-giant' ? 0.65 : 0.82,
        metalness: 0.08,
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.rotation.z = THREE.MathUtils.degToRad(body.axialTiltDeg ?? 0);
      mesh.userData = { bodyId: body.id, bodyName: body.name };
      mesh.layers.enable(1);
      scene.add(mesh);
      bodyMeshes.set(body.id, mesh);
      clickableMeshes.push(mesh);
      disposables.push(tex, geo, mat);

      if (body.type !== 'moon' || body.id === 'moon') {
        const { sprite, tex: lTex, mat: lMat } = createPlanetLabelSprite(body.name);
        labelsGroup.add(sprite);
        bodyLabels.set(body.id, sprite);
        disposables.push(lTex, lMat);
      }

      // Saturn Rings
      if (body.id === 'saturn') {
        const rTex = createRingTexture('saturn');
        const rGeo = new THREE.RingGeometry(body.visualRadius * 1.38, body.visualRadius * 2.38, 80);
        const posAttr = rGeo.attributes.position;
        const uvAttr = rGeo.attributes.uv;
        for (let i = 0; i < posAttr.count; i++) {
          const x = posAttr.getX(i);
          const y = posAttr.getY(i);
          const r = Math.sqrt(x * x + y * y);
          uvAttr.setXY(i, (r - body.visualRadius * 1.38) / (body.visualRadius * 1.0), 0.5);
        }
        const rMat = new THREE.MeshStandardMaterial({
          map: rTex,
          transparent: true,
          side: THREE.DoubleSide,
          roughness: 0.6,
          depthWrite: false,
        });
        const rMesh = new THREE.Mesh(rGeo, rMat);
        rMesh.rotation.x = Math.PI / 2;
        mesh.add(rMesh);
        disposables.push(rTex, rGeo, rMat);
      }

      // Uranus faint tilted rings
      if (body.id === 'uranus') {
        const uTex = createRingTexture('uranus');
        const uGeo = new THREE.RingGeometry(body.visualRadius * 1.45, body.visualRadius * 1.98, 64);
        const posAttr = uGeo.attributes.position;
        const uvAttr = uGeo.attributes.uv;
        for (let i = 0; i < posAttr.count; i++) {
          const x = posAttr.getX(i);
          const y = posAttr.getY(i);
          const r = Math.sqrt(x * x + y * y);
          uvAttr.setXY(i, (r - body.visualRadius * 1.45) / (body.visualRadius * 0.53), 0.5);
        }
        const uMat = new THREE.MeshBasicMaterial({
          map: uTex,
          transparent: true,
          side: THREE.DoubleSide,
          opacity: 0.65,
          depthWrite: false,
        });
        const uMesh = new THREE.Mesh(uGeo, uMat);
        uMesh.rotation.x = Math.PI / 2;
        mesh.add(uMesh);
        disposables.push(uTex, uGeo, uMat);
      }

      // Atmospheric halo on Earth & Neptune
      if (body.id === 'earth' || body.id === 'neptune') {
        const atmoGeo = new THREE.SphereGeometry(body.visualRadius * 1.13, 24, 24);
        const atmoMat = new THREE.MeshBasicMaterial({
          color: body.id === 'earth' ? 0x38bdf8 : 0x60a5fa,
          transparent: true,
          opacity: 0.16,
          depthWrite: false,
        });
        mesh.add(new THREE.Mesh(atmoGeo, atmoMat));
        disposables.push(atmoGeo, atmoMat);
      }
    });

    // Simultaneous Departure (cyan) & Destination (purple) highlight rings
    const originRingGeo = new THREE.RingGeometry(1.38, 1.62, 56);
    const originRingMat = new THREE.MeshBasicMaterial({
      color: 0x22d3ee,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
    });
    const originHighlight = new THREE.Mesh(originRingGeo, originRingMat);
    originHighlight.rotation.x = Math.PI / 2;
    scene.add(originHighlight);

    const destRingGeo = new THREE.RingGeometry(1.38, 1.62, 56);
    const destRingMat = new THREE.MeshBasicMaterial({
      color: 0xa855f7,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
    });
    const destHighlight = new THREE.Mesh(destRingGeo, destRingMat);
    destHighlight.rotation.x = Math.PI / 2;
    scene.add(destHighlight);
    disposables.push(originRingGeo, originRingMat, destRingGeo, destRingMat);

    // Active Mission Trajectory Curve & Progress Trail
    const curvePointsCount = 56;
    const routePtsArray = new Float32Array(curvePointsCount * 3);
    const routePosAttr = new THREE.BufferAttribute(routePtsArray, 3);
    const routeLineGeo = new THREE.BufferGeometry();
    routeLineGeo.setAttribute('position', routePosAttr);
    const routeLineMat = new THREE.LineBasicMaterial({
      color: 0xa855f7,
      transparent: true,
      opacity: 0.55,
    });
    const routeLine = new THREE.Line(routeLineGeo, routeLineMat);
    scene.add(routeLine);

    const trailPtsArray = new Float32Array(curvePointsCount * 3);
    const trailPosAttr = new THREE.BufferAttribute(trailPtsArray, 3);
    const trailGeo = new THREE.BufferGeometry();
    trailGeo.setAttribute('position', trailPosAttr);
    const trailMat = new THREE.LineBasicMaterial({
      color: 0x22d3ee,
      transparent: true,
      opacity: 0.95,
    });
    const trailLine = new THREE.Line(trailGeo, trailMat);
    scene.add(trailLine);
    disposables.push(routeLineGeo, routeLineMat, trailGeo, trailMat);

    const spacecraft = buildSpacecraftGroup();
    scene.add(spacecraft);

    let missionProgress = 0;
    let lastProgressReport = 0;
    resetMissionRef.current = () => {
      missionProgress = 0;
      onProgressRef.current?.(0);
    };

    const updatePlanetPositions = (dt: number) => {
      const step = playingRef.current ? dt * 0.2 * speedRef.current : 0;

      sunMesh.rotation.y += step * 0.3;

      for (const body of CELESTIAL_BODIES) {
        if (body.type === 'moon') continue;
        const a = (angles.get(body.id) ?? 0) + step * body.orbitSpeed;
        angles.set(body.id, a);
        const m = bodyMeshes.get(body.id);
        if (m) {
          m.position.set(
            Math.cos(a) * body.visualOrbitRadius,
            0,
            Math.sin(a) * body.visualOrbitRadius
          );
          m.rotation.y += step * (body.spinSpeed ?? 1.0);
        }
      }

      const moonParents: Record<string, { parentId: string; dist: number }> = {
        moon: { parentId: 'earth', dist: 2.35 },
        europa: { parentId: 'jupiter', dist: 3.75 },
        titan: { parentId: 'saturn', dist: 3.9 },
      };
      for (const [moonId, info] of Object.entries(moonParents)) {
        const parentMesh = bodyMeshes.get(info.parentId);
        const moonMesh = bodyMeshes.get(moonId);
        const body = getBodyById(moonId);
        if (parentMesh && moonMesh) {
          const a = (angles.get(moonId) ?? 0) + step * body.orbitSpeed;
          angles.set(moonId, a);
          moonMesh.position.set(
            parentMesh.position.x + Math.cos(a) * info.dist,
            Math.sin(a * 0.5) * 0.26,
            parentMesh.position.z + Math.sin(a) * info.dist
          );
          moonMesh.rotation.y += step * (body.spinSpeed ?? 0.5);
        }
      }

      bodyLabels.forEach((sprite, id) => {
        if (id === 'sun') return;
        const m = bodyMeshes.get(id);
        const b = getBodyById(id);
        if (m) {
          sprite.position.set(m.position.x, m.position.y + b.visualRadius + 1.25, m.position.z);
        }
      });

      asteroidBelt.rotation.y += step * 0.05;
    };

    const updateRouteAndCraft = (dt: number) => {
      const { originId: oId, destinationId: dId, waypointIds: wps } = routeIdsRef.current;
      const originMesh = bodyMeshes.get(oId);
      const destMesh = bodyMeshes.get(dId);

      // Update departure & destination highlight rings
      if (originMesh) {
        const b = resolveBody(oId);
        originHighlight.visible = true;
        originHighlight.position.copy(originMesh.position);
        originHighlight.scale.setScalar(Math.max(0.65, b.visualRadius * 1.18));
      } else {
        originHighlight.visible = false;
      }

      if (destMesh) {
        const b = resolveBody(dId);
        destHighlight.visible = true;
        destHighlight.position.copy(destMesh.position);
        destHighlight.scale.setScalar(Math.max(0.65, b.visualRadius * 1.22));
      } else {
        destHighlight.visible = false;
      }

      const routeVisible = showRouteRef.current && Boolean(originMesh && destMesh && oId !== dId);
      routeLine.visible = routeVisible;
      trailLine.visible = routeVisible;
      spacecraft.visible = routeVisible;

      if (!originMesh || !destMesh || !routeVisible) return;

      const controlPts: THREE.Vector3[] = [_vA.copy(originMesh.position).clone()];
      for (const wpId of wps.slice(0, 2)) {
        const wpMesh = bodyMeshes.get(wpId);
        if (wpMesh) {
          const p = wpMesh.position.clone();
          p.y += 1.6;
          controlPts.push(p);
        }
      }
      if (controlPts.length === 1) {
        _vMid.addVectors(originMesh.position, destMesh.position).multiplyScalar(0.5);
        _vMid.y += Math.max(3.6, originMesh.position.distanceTo(destMesh.position) * 0.16);
        controlPts.push(_vMid.clone());
      }
      controlPts.push(_vB.copy(destMesh.position).clone());

      const curve = new THREE.CatmullRomCurve3(controlPts);
      for (let i = 0; i < curvePointsCount; i++) {
        const t = i / (curvePointsCount - 1);
        curve.getPoint(t, _craftPos);
        routePtsArray[i * 3] = _craftPos.x;
        routePtsArray[i * 3 + 1] = _craftPos.y;
        routePtsArray[i * 3 + 2] = _craftPos.z;
      }
      routePosAttr.needsUpdate = true;

      if (playingRef.current) {
        missionProgress = (missionProgress + dt * 0.1 * Math.max(0.4, speedRef.current)) % 1;
      }

      // Draw traveled glowing cyan segment from 0 -> missionProgress
      for (let i = 0; i < curvePointsCount; i++) {
        const t = (i / (curvePointsCount - 1)) * missionProgress;
        curve.getPoint(t, _craftPos);
        trailPtsArray[i * 3] = _craftPos.x;
        trailPtsArray[i * 3 + 1] = _craftPos.y;
        trailPtsArray[i * 3 + 2] = _craftPos.z;
      }
      trailPosAttr.needsUpdate = true;

      curve.getPoint(missionProgress, _craftPos);
      curve.getPoint(Math.min(0.999, missionProgress + 0.02), _craftNext);
      spacecraft.position.copy(_craftPos);
      spacecraft.lookAt(_craftNext);

      const now = performance.now();
      if (now - lastProgressReport > 140) {
        lastProgressReport = now;
        setProgressPct(Math.round(missionProgress * 100));
        onProgressRef.current?.(missionProgress);
      }
    };

    // Raycasting
    const raycaster = new THREE.Raycaster();
    raycaster.layers.set(1);
    const mouse = new THREE.Vector2();
    let lastRaycast = 0;

    const handlePointerMove = (e: PointerEvent) => {
      const now = performance.now();
      if (now - lastRaycast < 55) return;
      lastRaycast = now;
      const rect = renderer.domElement.getBoundingClientRect();
      mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(mouse, camera);
      const hits = raycaster.intersectObjects(clickableMeshes, false);
      if (hits.length > 0) {
        setHoveredName(hits[0].object.userData.bodyName as string);
        renderer.domElement.style.cursor = 'pointer';
      } else {
        setHoveredName(null);
        renderer.domElement.style.cursor = 'grab';
      }
    };

    const handleClick = (e: MouseEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(mouse, camera);
      const hits = raycaster.intersectObjects(clickableMeshes, false);
      if (hits.length > 0) {
        const bodyId = hits[0].object.userData.bodyId as string;
        const body = resolveBody(bodyId);
        setSelectedBody(body);
        onSelectRef.current?.(body);
      }
    };

    renderer.domElement.addEventListener('pointermove', handlePointerMove);
    renderer.domElement.addEventListener('click', handleClick);

    const handleResize = () => {
      const w = Math.max(280, container.clientWidth);
      const h = Math.max(260, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    if (!isSoftwareGl) renderer.compile(scene, camera);

    updatePlanetPositions(0);
    updateRouteAndCraft(0);

    let frameId = 0;
    let disposed = false;
    let lastFocusId: string | null = null;
    const clock = new THREE.Clock();

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (!gl || typeof gl.fenceSync !== 'function') {
        frameId = window.setTimeout(cb, 90);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) frameId = window.setTimeout(poll, 8);
        else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 8);
    }

    function tick() {
      if (disposed) return;
      const dt = Math.min(0.08, clock.getDelta());

      orbitsGroup.visible = showOrbitsRef.current;
      labelsGroup.visible = showLabelsRef.current;
      updatePlanetPositions(dt);
      updateRouteAndCraft(dt);

      // Smooth focus trigger when parent updates focusedBodyId
      if (focusedRef.current && focusedRef.current !== lastFocusId) {
        lastFocusId = focusedRef.current;
        const m = bodyMeshes.get(lastFocusId);
        const b = resolveBody(lastFocusId);
        if (m) {
          targetLookAt.copy(m.position);
          const dist = Math.max(9, b.visualRadius * 7.5);
          targetCamPos.set(m.position.x + dist * 0.7, m.position.y + dist * 0.55, m.position.z + dist);
          transitioningCam = true;
        }
      } else if (!focusedRef.current) {
        lastFocusId = null;
      }

      if (transitioningCam) {
        camera.position.x = THREE.MathUtils.damp(camera.position.x, targetCamPos.x, 4.2, dt);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, targetCamPos.y, 4.2, dt);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, targetCamPos.z, 4.2, dt);
        controls.target.x = THREE.MathUtils.damp(controls.target.x, targetLookAt.x, 4.2, dt);
        controls.target.y = THREE.MathUtils.damp(controls.target.y, targetLookAt.y, 4.2, dt);
        controls.target.z = THREE.MathUtils.damp(controls.target.z, targetLookAt.z, 4.2, dt);
        if (camera.position.distanceTo(targetCamPos) < 0.25) {
          transitioningCam = false;
        }
      }

      controls.update();
      renderer.render(scene, camera);

      if (isSoftwareGl) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    }

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('resize', handleResize);
      renderer.domElement.removeEventListener('pointermove', handlePointerMove);
      renderer.domElement.removeEventListener('click', handleClick);
      controls.dispose();
      disposables.forEach((d) => d.dispose());
      spacecraft.traverse((child) => {
        if ((child as THREE.Mesh).isMesh) {
          const m = child as THREE.Mesh;
          m.geometry.dispose();
          if (Array.isArray(m.material)) m.material.forEach((mat) => mat.dispose());
          else m.material.dispose();
        }
      });
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  const origin = resolveBody(originId);
  const dest = resolveBody(destinationId);

  return (
    <div className={`relative w-full ${heightClass} rounded-xl border border-slate-800 bg-[#040711] overflow-hidden`}>
      {!webglError ? (
        <div ref={mountRef} className="w-full h-full" />
      ) : (
        <div className="w-full h-full flex items-center justify-center p-6 text-center text-slate-300 text-sm">
          {webglError}
        </div>
      )}

      {/* Minimal Top-Left Viewport Title */}
      <div className="pointer-events-none absolute top-3.5 left-4 flex flex-col gap-0.5 bg-[#050914]/90 border border-slate-800/80 rounded-lg px-3 py-2">
        <div className="text-xs font-display font-semibold tracking-wide text-slate-100">
          Interactive 3D Solar System
        </div>
        <div className="text-[11px] font-mono tabular-nums text-slate-300">
          <span className="text-cyan-400">{origin.name}</span>
          {waypointIds.map((id) => ` → ${resolveBody(id).name}`).join('')}
          <span className="text-slate-500"> → </span>
          <span className="text-purple-400">{dest.name}</span>
        </div>
        <div className="text-[10px] text-slate-500">
          Drag to rotate · Scroll to zoom · Visual arc is illustrative, not Keplerian ephemeris
        </div>
      </div>

      {/* Mission Transit Progress Bar (Top-Right when enabled) */}
      {showProgressBar && (
        <div className="pointer-events-none absolute top-3.5 right-4 bg-[#050914]/90 border border-slate-800/80 rounded-lg px-3 py-2 min-w-[200px] text-[11px]">
          <div className="flex justify-between font-mono tabular-nums text-slate-300 mb-1">
            <span>Transit Progress</span>
            <span className="text-cyan-300">{progressPct}%</span>
          </div>
          <div className="h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-cyan-400 to-purple-400 transition-[width] duration-150"
              style={{ width: `${progressPct}%` }}
            />
          </div>
          {typeof estimatedDurationDays === 'number' && estimatedDurationDays > 0 && (
            <div className="mt-1 font-mono tabular-nums text-[10px] text-slate-400">
              Day {Math.round((progressPct / 100) * estimatedDurationDays)} / {estimatedDurationDays} est.
            </div>
          )}
        </div>
      )}

      {/* Hover / Compact Selected Body Readout (only when parent doesn't supply custom side card) */}
      {!showProgressBar && (hoveredName || selectedBody) && (
        <div className="pointer-events-none absolute top-3.5 right-4 max-w-[235px] bg-[#050914]/92 border border-slate-700/80 rounded-lg px-3 py-2 text-xs">
          <div className="font-display font-semibold text-cyan-300">
            {hoveredName ?? selectedBody?.name}
          </div>
          {selectedBody && !hoveredName && (
            <div className="mt-1 space-y-0.5 text-[11px] text-slate-300 font-mono tabular-nums">
              {selectedBody.meanRadiusKm && <div>Radius: {selectedBody.meanRadiusKm.toLocaleString()} km</div>}
              {selectedBody.distanceFromSunLabel && <div>Sun Dist: {selectedBody.distanceFromSunLabel}</div>}
              {selectedBody.orbitalPeriodLabel && <div>Orbit: {selectedBody.orbitalPeriodLabel}</div>}
            </div>
          )}
          {hoveredName && (
            <div className="text-[11px] text-slate-400">Click body to inspect NASA facts</div>
          )}
        </div>
      )}

      {/* Collapsible Bottom Control Dock (no backdrop-filter over WebGL) */}
      <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex flex-col items-center max-w-[96%]">
        <button
          type="button"
          onClick={() => setControlsOpen((o) => !o)}
          className="mb-1 flex items-center gap-1.5 rounded-t-md border border-b-0 border-slate-700/80 bg-[#090e1c]/95 px-3 py-1 text-[11px] font-medium text-slate-300 hover:text-cyan-300 transition-colors cursor-pointer whitespace-nowrap"
        >
          {controlsOpen ? <ChevronDown className="w-3 h-3" /> : <ChevronUp className="w-3 h-3" />}
          {controlsOpen ? 'Hide Controls' : 'Show Controls'}
        </button>

        {controlsOpen && (
          <div className="flex flex-wrap items-center justify-center gap-2.5 rounded-lg border border-slate-700/80 bg-[#090e1c]/95 px-3.5 py-2 text-xs">
            <button
              type="button"
              onClick={() => setPlaying((p) => !p)}
              className="flex items-center gap-1.5 rounded-md bg-cyan-500/15 border border-cyan-500/40 px-2.5 py-1.5 text-cyan-300 hover:bg-cyan-500/25 transition-colors cursor-pointer whitespace-nowrap"
            >
              {playing ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              {playing ? 'Pause' : 'Play'}
            </button>

            <button
              type="button"
              onClick={() => {
                resetMissionRef.current?.();
                setProgressPct(0);
              }}
              className="flex items-center gap-1 rounded-md border border-slate-700 bg-slate-800/80 px-2.5 py-1.5 text-[11px] text-slate-200 hover:bg-slate-700 cursor-pointer whitespace-nowrap"
              title="Reset spacecraft to departure planet"
            >
              <RotateCcw className="w-3 h-3" />
              Reset Route
            </button>

            <div className="flex items-center gap-2 text-slate-300 whitespace-nowrap">
              <span className="text-[11px] text-slate-400">Speed</span>
              <input
                type="range"
                min={0.25}
                max={4}
                step={0.25}
                value={speedMult}
                onChange={(e) => setSpeedMult(Number(e.target.value))}
                className="space-slider w-18"
                aria-label="Orbital animation speed"
              />
              <span className="font-mono tabular-nums text-[11px] text-slate-200 w-8">
                {speedMult.toFixed(1)}x
              </span>
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => zoomCamRef.current?.(0.8)}
                aria-label="Zoom in"
                title="Zoom in"
                className="rounded-md border border-slate-700 bg-slate-800/80 p-1.5 text-slate-200 hover:bg-slate-700 cursor-pointer"
              >
                <ZoomIn className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => zoomCamRef.current?.(1.25)}
                aria-label="Zoom out"
                title="Zoom out"
                className="rounded-md border border-slate-700 bg-slate-800/80 p-1.5 text-slate-200 hover:bg-slate-700 cursor-pointer"
              >
                <ZoomOut className="w-3.5 h-3.5" />
              </button>
            </div>

            <button
              type="button"
              onClick={() => setShowOrbits((v) => !v)}
              className={`rounded-md px-2 py-1.5 text-[11px] font-medium border transition-colors cursor-pointer whitespace-nowrap ${
                showOrbits ? 'border-slate-600 bg-slate-800 text-slate-100' : 'border-slate-800 text-slate-400'
              }`}
            >
              Orbits
            </button>

            <button
              type="button"
              onClick={() => setShowLabels((v) => !v)}
              className={`rounded-md px-2 py-1.5 text-[11px] font-medium border transition-colors cursor-pointer whitespace-nowrap ${
                showLabels ? 'border-cyan-500/40 bg-cyan-500/12 text-cyan-300' : 'border-slate-800 text-slate-400'
              }`}
            >
              Labels
            </button>

            <button
              type="button"
              onClick={() => setShowRoute((v) => !v)}
              className={`rounded-md px-2 py-1.5 text-[11px] font-medium border transition-colors cursor-pointer whitespace-nowrap ${
                showRoute ? 'border-purple-500/40 bg-purple-500/15 text-purple-300' : 'border-slate-800 text-slate-400'
              }`}
            >
              Route
            </button>

            <button
              type="button"
              onClick={() => resetCamRef.current?.()}
              className="rounded-md border border-slate-700 bg-slate-800/80 px-2.5 py-1.5 text-[11px] font-medium text-slate-200 hover:bg-slate-700 transition-colors cursor-pointer whitespace-nowrap"
            >
              Reset View
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
