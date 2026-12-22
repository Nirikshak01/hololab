import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import {
  createHoloParser,
  extractHoloScene,
  type HoloArrayData,
  type HoloBeamData,
  type HoloGroupChild,
  type HoloGroupData,
  type HoloLatheData,
  type HoloPartData,
  type HoloParticlesData,
  type HoloRingData,
  type HoloTubeData,
} from "../library";
import {
  computeArrayPlacements,
  createCadMaterial,
  createEdgeLines,
  createLatheGeometry,
  createPartGeometry,
  createTubeGeometry,
} from "./geometryFactory";
import { validateHoloScene } from "./spatialValidator";

const THUMB_SIZE = 512;
const STORAGE_PREFIX = "hololab_thumb_v3:";

const memoryCache = new Map<string, string>();
const inFlight = new Map<string, Promise<string | null>>();

interface QueueJob {
  cacheKey: string;
  code: string;
  resolve: (dataUrl: string | null) => void;
}

const jobQueue: QueueJob[] = [];
let queueScheduled = false;

// Single shared offscreen WebGL renderer (never one context per card!)
let sharedRenderer: THREE.WebGLRenderer | null = null;
let sharedEnvMap: THREE.Texture | null = null;
let sharedParticleSprite: THREE.CanvasTexture | null = null;
let rendererUnavailable = false;

const sharedParser = createHoloParser();

function hashCode(input: string): string {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(36);
}

export function getPresetThumbCacheKey(presetId: string, code: string): string {
  return `${presetId}:${hashCode(code)}`;
}

function readCached(cacheKey: string): string | null {
  const mem = memoryCache.get(cacheKey);
  if (mem) return mem;
  try {
    const stored = sessionStorage.getItem(STORAGE_PREFIX + cacheKey);
    if (stored && stored.startsWith("data:image/png")) {
      memoryCache.set(cacheKey, stored);
      return stored;
    }
  } catch {
    // Ignore storage quota or private-mode restrictions
  }
  return null;
}

function writeCached(cacheKey: string, dataUrl: string): void {
  memoryCache.set(cacheKey, dataUrl);
  try {
    sessionStorage.setItem(STORAGE_PREFIX + cacheKey, dataUrl);
  } catch {
    // Ignore storage quota exceeded; memory cache still holds the render
  }
}

export function getCachedPresetThumbnail(presetId: string, code: string): string | null {
  return readCached(getPresetThumbCacheKey(presetId, code));
}

function ensureSharedRenderer(): THREE.WebGLRenderer | null {
  if (rendererUnavailable) return null;
  if (sharedRenderer) return sharedRenderer;
  try {
    const canvas = document.createElement("canvas");
    canvas.width = THUMB_SIZE;
    canvas.height = THUMB_SIZE;
    const renderer = new THREE.WebGLRenderer({
      canvas,
      alpha: true,
      antialias: true,
      preserveDrawingBuffer: true,
      powerPreference: "default",
    });
    renderer.setPixelRatio(1);
    renderer.setSize(THUMB_SIZE, THUMB_SIZE, false);
    renderer.setClearColor(0x000000, 0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.18;

    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    sharedEnvMap = pmrem.fromScene(roomEnv, 0.04).texture;
    roomEnv.dispose();
    pmrem.dispose();

    const spriteCanvas = document.createElement("canvas");
    spriteCanvas.width = 64;
    spriteCanvas.height = 64;
    const ctx = spriteCanvas.getContext("2d");
    if (ctx) {
      const grad = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
      grad.addColorStop(0, "rgba(255,255,255,1)");
      grad.addColorStop(0.35, "rgba(255,255,255,0.72)");
      grad.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 64, 64);
    }
    sharedParticleSprite = new THREE.CanvasTexture(spriteCanvas);

    canvas.addEventListener("webglcontextlost", (e) => {
      e.preventDefault();
      sharedRenderer = null;
    });

    sharedRenderer = renderer;
    return renderer;
  } catch {
    rendererUnavailable = true;
    return null;
  }
}

function seededRand(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function disposeObj(obj: { dispose: () => void }): void {
  obj.dispose();
}

function buildPartObject(part: HoloPartData, disposables: Array<{ dispose: () => void }>): THREE.Group {
  const group = new THREE.Group();
  group.position.set(part.x, part.y, part.z);
  group.rotation.set(part.rx, part.ry, part.rz);
  group.scale.set(part.sx, part.sy, part.sz);

  const geo = createPartGeometry(part.shape);
  const mat = createCadMaterial(part.material, part.color, { forThumbnail: true });
  disposables.push(geo, mat);
  group.add(new THREE.Mesh(geo, mat));

  if (part.material !== "wireframe") {
    const edges = createEdgeLines(geo, part.color, part.material, undefined, part.shape === "sphere" ? 32 : 22);
    disposables.push(edges.geometry, edges.material as THREE.Material);
    group.add(edges);
  }
  return group;
}

function buildLatheObject(lathe: HoloLatheData, disposables: Array<{ dispose: () => void }>): THREE.Group {
  const group = new THREE.Group();
  group.position.set(lathe.x, lathe.y, lathe.z);
  group.rotation.set(lathe.rx, lathe.ry, lathe.rz);

  const geo = createLatheGeometry(lathe);
  const mat = createCadMaterial(lathe.material, lathe.color, { forThumbnail: true });
  disposables.push(geo, mat);
  group.add(new THREE.Mesh(geo, mat));

  if (lathe.material !== "wireframe") {
    const edges = createEdgeLines(geo, lathe.color, lathe.material, undefined, 26);
    disposables.push(edges.geometry, edges.material as THREE.Material);
    group.add(edges);
  }
  return group;
}

function buildTubeObject(tube: HoloTubeData, disposables: Array<{ dispose: () => void }>): THREE.Group {
  const group = new THREE.Group();
  const { geometry } = createTubeGeometry(tube);
  const mat = createCadMaterial(tube.material, tube.color, { forThumbnail: true });
  disposables.push(geometry, mat);
  group.add(new THREE.Mesh(geometry, mat));
  return group;
}

function buildArrayObject(arr: HoloArrayData, disposables: Array<{ dispose: () => void }>): THREE.Group {
  const group = new THREE.Group();
  const geo = createPartGeometry(arr.shape);
  const mat = createCadMaterial(arr.material, arr.color, { forThumbnail: true });
  disposables.push(geo, mat);

  const placements = computeArrayPlacements(arr);
  for (const pl of placements) {
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.copy(pl.position);
    mesh.rotation.copy(pl.rotation);
    mesh.scale.set(arr.sx, arr.sy, arr.sz);
    group.add(mesh);
  }
  return group;
}

function buildGroupChild(
  child: HoloGroupChild,
  objectCenters: Map<string, THREE.Object3D>,
  disposables: Array<{ dispose: () => void }>
): THREE.Group {
  let g: THREE.Group;
  if (child.kind === "part") {
    g = buildPartObject(child.data, disposables);
    objectCenters.set(child.data.id, g);
  } else if (child.kind === "lathe") {
    g = buildLatheObject(child.data, disposables);
    objectCenters.set(child.data.id, g);
  } else if (child.kind === "tube") {
    g = buildTubeObject(child.data, disposables);
    objectCenters.set(child.data.id, g);
  } else {
    g = buildArrayObject(child.data, disposables);
    objectCenters.set(child.data.id, g);
  }
  return g;
}

function buildGroupObject(
  data: HoloGroupData,
  objectCenters: Map<string, THREE.Object3D>,
  disposables: Array<{ dispose: () => void }>
): THREE.Group {
  const group = new THREE.Group();
  group.position.set(data.x, data.y, data.z);
  group.rotation.set(data.rx, data.ry, data.rz);
  for (const child of data.children) {
    group.add(buildGroupChild(child, objectCenters, disposables));
  }
  return group;
}

function buildRingObject(ring: HoloRingData, disposables: Array<{ dispose: () => void }>): THREE.Mesh {
  const geo = new THREE.TorusGeometry(ring.radius, Math.max(0.018, ring.tube), 12, 72);
  const mat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(ring.color),
    transparent: true,
    opacity: 0.72,
  });
  disposables.push(geo, mat);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.y = ring.y;
  mesh.rotation.x = ring.tiltX;
  mesh.rotation.z = ring.tiltZ;
  return mesh;
}

function buildBeamObject(
  beam: HoloBeamData,
  objectCenters: Map<string, THREE.Object3D>,
  disposables: Array<{ dispose: () => void }>
): THREE.Line | null {
  const fromObj = objectCenters.get(beam.fromId);
  const toObj = objectCenters.get(beam.toId);
  if (!fromObj || !toObj) return null;
  const a = new THREE.Vector3();
  const b = new THREE.Vector3();
  fromObj.getWorldPosition(a);
  toObj.getWorldPosition(b);
  const geo = new THREE.BufferGeometry().setFromPoints([a, b]);
  const mat = new THREE.LineBasicMaterial({
    color: new THREE.Color(beam.color),
    transparent: true,
    opacity: 0.85,
  });
  disposables.push(geo, mat);
  return new THREE.Line(geo, mat);
}

function buildParticlesObject(
  pt: HoloParticlesData,
  seed: number,
  disposables: Array<{ dispose: () => void }>
): THREE.Points {
  const rand = seededRand(seed);
  const count = Math.min(260, Math.max(60, Math.round(pt.count * 0.55)));
  const positions = new Float32Array(count * 3);

  for (let i = 0; i < count; i++) {
    const i3 = i * 3;
    const angle = rand() * Math.PI * 2;
    const r = pt.radius * (0.35 + rand() * 0.65);

    if (pt.mode === "exhaust") {
      positions[i3] = 2.6 + rand() * 2.2;
      positions[i3 + 1] = (rand() - 0.5) * r * 0.72;
      positions[i3 + 2] = (rand() - 0.5) * r * 0.72;
    } else if (pt.mode === "vortex") {
      positions[i3] = Math.cos(angle) * r;
      positions[i3 + 1] = (rand() - 0.5) * 1.4;
      positions[i3 + 2] = Math.sin(angle) * r;
    } else if (pt.mode === "orbit") {
      positions[i3] = Math.cos(angle) * r;
      positions[i3 + 1] = (rand() - 0.5) * 0.85;
      positions[i3 + 2] = Math.sin(angle) * r;
    } else {
      const phi = Math.acos(2 * rand() - 1);
      positions[i3] = Math.sin(phi) * Math.cos(angle) * r;
      positions[i3 + 1] = Math.cos(phi) * r * 0.65;
      positions[i3 + 2] = Math.sin(phi) * Math.sin(angle) * r;
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  const mat = new THREE.PointsMaterial({
    color: new THREE.Color(pt.color),
    size: 0.14,
    map: sharedParticleSprite ?? undefined,
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
    blending: THREE.NormalBlending,
    sizeAttenuation: true,
  });
  disposables.push(geo, mat);
  return new THREE.Points(geo, mat);
}

function renderCodeSync(code: string): string | null {
  const renderer = ensureSharedRenderer();
  if (!renderer) return null;

  const parsedResult = sharedParser.parse(code);
  const rawState = extractHoloScene(parsedResult);
  if (!rawState) return null;
  const sceneState = validateHoloScene(rawState);

  const disposables: Array<{ dispose: () => void }> = [];
  const scene = new THREE.Scene();
  if (sharedEnvMap) {
    scene.environment = sharedEnvMap;
  }

  const hemi = new THREE.HemisphereLight("#f8fafc", "#334155", 1.1);
  scene.add(hemi);

  const keyLight = new THREE.DirectionalLight("#ffffff", 2.1);
  keyLight.position.set(8, 12, 9);
  scene.add(keyLight);

  const fillLight = new THREE.DirectionalLight("#bae6fd", 0.9);
  fillLight.position.set(-9, 3, 6);
  scene.add(fillLight);

  const rimColor = new THREE.Color(sceneState.themeColor || "#22d3ee").lerp(
    new THREE.Color("#ffffff"),
    0.25
  );
  const rimLight = new THREE.DirectionalLight(rimColor, 1.45);
  rimLight.position.set(-6, 7, -10);
  scene.add(rimLight);

  const root = new THREE.Group();
  const structuralGroup = new THREE.Group();
  const accentsGroup = new THREE.Group();
  const objectCenters = new Map<string, THREE.Object3D>();

  for (const part of sceneState.parts) {
    const obj = buildPartObject(part, disposables);
    structuralGroup.add(obj);
    objectCenters.set(part.id, obj);
  }
  for (const lathe of sceneState.lathes) {
    const obj = buildLatheObject(lathe, disposables);
    structuralGroup.add(obj);
    objectCenters.set(lathe.id, obj);
  }
  for (const tube of sceneState.tubes) {
    const obj = buildTubeObject(tube, disposables);
    structuralGroup.add(obj);
    objectCenters.set(tube.id, obj);
  }
  for (const arr of sceneState.arrays) {
    const obj = buildArrayObject(arr, disposables);
    structuralGroup.add(obj);
    objectCenters.set(arr.id, obj);
  }
  for (const grp of sceneState.groups) {
    const obj = buildGroupObject(grp, objectCenters, disposables);
    structuralGroup.add(obj);
    objectCenters.set(grp.id, obj);
  }

  root.add(structuralGroup, accentsGroup);
  scene.add(root);
  root.updateMatrixWorld(true);

  for (const beam of sceneState.beams) {
    const bObj = buildBeamObject(beam, objectCenters, disposables);
    if (bObj) accentsGroup.add(bObj);
  }
  for (const ring of sceneState.rings) {
    accentsGroup.add(buildRingObject(ring, disposables));
  }
  sceneState.particles.forEach((pt, idx) => {
    accentsGroup.add(buildParticlesObject(pt, 1337 + idx * 97, disposables));
  });
  root.updateMatrixWorld(true);

  const partsBox = new THREE.Box3().setFromObject(structuralGroup);
  const fullBox = new THREE.Box3().setFromObject(root);
  const frameBox = partsBox.isEmpty() ? fullBox : partsBox;
  if (!frameBox.isEmpty() && !fullBox.isEmpty()) {
    const pSize = partsBox.getSize(new THREE.Vector3()).length();
    const fSize = fullBox.getSize(new THREE.Vector3()).length();
    if (fSize <= pSize * 1.42) {
      frameBox.copy(fullBox);
    }
  }

  const center = new THREE.Vector3();
  const size = new THREE.Vector3();
  frameBox.getCenter(center);
  frameBox.getSize(size);
  const maxDim = Math.max(size.x, size.y, size.z, 1.5);
  const radius = frameBox.getBoundingSphere(new THREE.Sphere()).radius || maxDim * 0.6;

  const fov = 34;
  const camera = new THREE.PerspectiveCamera(fov, 1, 0.1, 100);
  const halfFovRad = THREE.MathUtils.degToRad(fov / 2);
  const dist = (radius / Math.sin(halfFovRad)) * 1.08;

  const dir = new THREE.Vector3(1.0, 0.68, 1.08).normalize();
  camera.position.copy(center).addScaledVector(dir, dist);
  camera.lookAt(center);
  camera.updateProjectionMatrix();

  renderer.clear();
  renderer.render(scene, camera);

  let dataUrl: string | null = null;
  try {
    dataUrl = renderer.domElement.toDataURL("image/png");
  } catch {
    dataUrl = null;
  }

  disposables.forEach(disposeObj);
  scene.clear();
  return dataUrl;
}

function scheduleNextJob(): void {
  if (queueScheduled || jobQueue.length === 0) return;
  queueScheduled = true;

  const run = () => {
    queueScheduled = false;
    const job = jobQueue.shift();
    if (!job) return;

    const existing = readCached(job.cacheKey);
    if (existing) {
      job.resolve(existing);
    } else {
      const rendered = renderCodeSync(job.code);
      if (rendered) {
        writeCached(job.cacheKey, rendered);
      }
      job.resolve(rendered);
    }

    if (jobQueue.length > 0) {
      scheduleNextJob();
    }
  };

  const ric = (window as Window & {
    requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
  }).requestIdleCallback;

  if (typeof ric === "function") {
    ric(run, { timeout: 180 });
  } else {
    window.setTimeout(run, 16);
  }
}

export function requestPresetThumbnail(presetId: string, code: string): Promise<string | null> {
  const cacheKey = getPresetThumbCacheKey(presetId, code);
  const cached = readCached(cacheKey);
  if (cached) return Promise.resolve(cached);

  const existingPromise = inFlight.get(cacheKey);
  if (existingPromise) return existingPromise;

  const promise = new Promise<string | null>((resolve) => {
    jobQueue.push({ cacheKey, code, resolve });
    scheduleNextJob();
  }).finally(() => {
    inFlight.delete(cacheKey);
  });

  inFlight.set(cacheKey, promise);
  return promise;
}
