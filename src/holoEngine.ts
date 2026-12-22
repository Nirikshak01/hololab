import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { GLTFExporter } from "three/addons/exporters/GLTFExporter.js";
import { STLExporter } from "three/addons/exporters/STLExporter.js";
import { TransformControls } from "three/addons/controls/TransformControls.js";
import type {
  AxisValue,
  ControlParam,
  HoloArrayData,
  HoloBeamData,
  HoloCalloutData,
  HoloCutawayData,
  HoloGroupChild,
  HoloGroupData,
  HoloLatheData,
  HoloPartData,
  HoloParticlesData,
  HoloRingData,
  HoloSceneState,
  HoloTubeData,
  PartMaterial,
  PartShape,
} from "./library";
import type { HoloThemeId } from "./store/settingsStore";
import {
  computeArrayPlacements,
  createCadMaterial,
  createEdgeLines,
  createLatheGeometry,
  createPartGeometry,
  createTubeGeometry,
} from "./utils/geometryFactory";
import { validateHoloScene } from "./utils/spatialValidator";

export type HoloCameraView = "iso" | "front" | "top" | "side";
export type HoloToolMode = "orbit" | "translate" | "rotate" | "scale" | "measure";

export interface SelectedPartProjection {
  part: HoloPartData;
  callout: HoloCalloutData | null;
  screenX: number;
  screenY: number;
  visible: boolean;
}

export interface MeasureReadout {
  fromId: string;
  fromLabel: string;
  toId: string;
  toLabel: string;
  distance: number;
  dx: number;
  dy: number;
  dz: number;
  midScreenX: number;
  midScreenY: number;
  visible: boolean;
}

export interface TransformCommitPatch {
  x?: number;
  y?: number;
  z?: number;
  rx?: number;
  ry?: number;
  rz?: number;
  sx?: number;
  sy?: number;
  sz?: number;
}

export interface HoloEngineCallbacks {
  onSelectPart: (selection: SelectedPartProjection | null) => void;
  onHoverPart?: (part: HoloPartData | null) => void;
  onProjectionUpdate: (projection: { x: number; y: number; visible: boolean } | null) => void;
  onContextLost?: (lost: boolean) => void;
  onFpsUpdate?: (fps: number) => void;
  onTransformCommit?: (targetId: string, patch: TransformCommitPatch) => void;
  onMeasureUpdate?: (readout: MeasureReadout | null) => void;
}

interface ManagedPart {
  id: string;
  data: HoloPartData;
  group: THREE.Group;
  mesh: THREE.Mesh;
  edges: THREE.LineSegments;
  selectShell: THREE.LineSegments;
  traceLine: THREE.Line;
  baseMaterial: THREE.Material;
  xrayMaterial: THREE.MeshBasicMaterial;
  spawnProgress: number;
  basePos: THREE.Vector3;
  explodeVec: THREE.Vector3;
  baseRot: THREE.Euler;
  baseScale: THREE.Vector3;
  spinOffset: number;
  signature: string;
}

interface ManagedRing {
  id: string;
  data: HoloRingData;
  group: THREE.Group;
  mesh: THREE.Mesh;
  outerHalo: THREE.LineSegments;
  spawnProgress: number;
  signature: string;
}

interface ManagedParticles {
  id: string;
  data: HoloParticlesData;
  points: THREE.Points;
  baseAngles: Float32Array;
  baseRadii: Float32Array;
  baseHeights: Float32Array;
  phases: Float32Array;
  spawnProgress: number;
  signature: string;
}

const _vec3A = new THREE.Vector3();
const _vec3B = new THREE.Vector3();
const _colorA = new THREE.Color();

function detectSoftwareWebGL(): boolean {
  try {
    const canvas = document.createElement("canvas");
    const gl = canvas.getContext("webgl2");
    if (!gl) return true;
    const ext = gl.getExtension("WEBGL_debug_renderer_info");
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension("WEBGL_lose_context")?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

function createGeometryForShape(shape: PartShape): THREE.BufferGeometry {
  return createPartGeometry(shape);
}

function createMaterialForMode(
  mode: PartMaterial,
  hexColor: string,
  isLight: boolean,
  clippingPlanes: THREE.Plane[] = []
): THREE.Material {
  const color = new THREE.Color(hexColor);
  switch (mode) {
    case "metallic":
      return new THREE.MeshPhysicalMaterial({
        color,
        metalness: isLight ? 0.78 : 0.86,
        roughness: isLight ? 0.26 : 0.24,
        clearcoat: 0.45,
        clearcoatRoughness: 0.22,
        emissive: color.clone().multiplyScalar(0.12),
        emissiveIntensity: isLight ? 0.04 : 0.18,
        side: THREE.DoubleSide,
        clippingPlanes,
      });
    case "glass":
      return new THREE.MeshPhysicalMaterial({
        color: isLight
          ? color.clone().multiplyScalar(0.82)
          : color.clone().lerp(new THREE.Color("#e0f2fe"), 0.18),
        metalness: 0.06,
        roughness: 0.1,
        clearcoat: 0.9,
        clearcoatRoughness: 0.08,
        transparent: true,
        opacity: isLight ? 0.2 : 0.22,
        depthWrite: false,
        emissive: color,
        emissiveIntensity: isLight ? 0.02 : 0.12,
        side: THREE.DoubleSide,
        clippingPlanes,
      });
    case "neon":
      return new THREE.MeshStandardMaterial({
        color: isLight
          ? color.clone()
          : color.clone().lerp(new THREE.Color("#ffffff"), 0.14),
        emissive: color,
        emissiveIntensity: isLight ? 0.34 : 0.96,
        roughness: 0.24,
        metalness: 0.12,
        toneMapped: true,
        side: THREE.DoubleSide,
        clippingPlanes,
      });
    case "wireframe":
      return new THREE.MeshBasicMaterial({
        color: isLight ? color.clone().multiplyScalar(0.62) : color,
        wireframe: true,
        transparent: true,
        opacity: isLight ? 0.46 : 0.56,
        clippingPlanes,
      });
    case "hologram":
    default:
      return new THREE.MeshPhysicalMaterial({
        color: isLight ? color.clone().multiplyScalar(0.84) : color,
        metalness: 0.22,
        roughness: 0.3,
        transparent: true,
        opacity: isLight ? 0.52 : 0.38,
        depthWrite: false,
        emissive: color,
        emissiveIntensity: isLight ? 0.06 : 0.26,
        side: THREE.DoubleSide,
        clippingPlanes,
      });
  }
}

function createFloorGridTexture(): THREE.CanvasTexture {
  const size = 1024;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;

  ctx.clearRect(0, 0, size, size);
  const cx = size / 2;
  const cy = size / 2;

  // Fine cartesian sub-grid
  ctx.strokeStyle = "rgba(56, 189, 248, 0.16)";
  ctx.lineWidth = 1;
  const step = size / 32;
  for (let i = 0; i <= 32; i++) {
    const p = i * step;
    ctx.beginPath();
    ctx.moveTo(p, 0);
    ctx.lineTo(p, size);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(0, p);
    ctx.lineTo(size, p);
    ctx.stroke();
  }

  // Major cartesian grid
  ctx.strokeStyle = "rgba(0, 240, 255, 0.28)";
  ctx.lineWidth = 1.5;
  const majorStep = size / 8;
  for (let i = 0; i <= 8; i++) {
    const p = i * majorStep;
    ctx.beginPath();
    ctx.moveTo(p, 0);
    ctx.lineTo(p, size);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(0, p);
    ctx.lineTo(size, p);
    ctx.stroke();
  }

  // Concentric holographic radar rings
  const radii = [90, 175, 270, 370, 465];
  radii.forEach((r, idx) => {
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.strokeStyle = idx % 2 === 0 ? "rgba(0, 240, 255, 0.42)" : "rgba(56, 189, 248, 0.22)";
    ctx.lineWidth = idx === 0 ? 2.4 : 1.5;
    ctx.stroke();
  });

  // Radial degree ticks on outer ring
  ctx.strokeStyle = "rgba(0, 240, 255, 0.48)";
  for (let deg = 0; deg < 360; deg += 5) {
    const rad = (deg * Math.PI) / 180;
    const isMajor = deg % 30 === 0;
    const r0 = isMajor ? 435 : 452;
    const r1 = 468;
    ctx.lineWidth = isMajor ? 2 : 1;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(rad) * r0, cy + Math.sin(rad) * r0);
    ctx.lineTo(cx + Math.cos(rad) * r1, cy + Math.sin(rad) * r1);
    ctx.stroke();
  }

  // Soft radial fade out at edges
  ctx.globalCompositeOperation = "destination-in";
  const mask = ctx.createRadialGradient(cx, cy, 40, cx, cy, size * 0.49);
  mask.addColorStop(0, "rgba(255,255,255,1)");
  mask.addColorStop(0.65, "rgba(255,255,255,0.75)");
  mask.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = mask;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createParticleSpriteTexture(): THREE.CanvasTexture {
  const size = 64;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  grad.addColorStop(0, "rgba(255,255,255,1)");
  grad.addColorStop(0.28, "rgba(255,255,255,0.85)");
  grad.addColorStop(0.65, "rgba(255,255,255,0.22)");
  grad.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createProjectorGlowTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, 8, size / 2, size / 2, size / 2);
  grad.addColorStop(0, "rgba(255,255,255,0.45)");
  grad.addColorStop(0.38, "rgba(255,255,255,0.16)");
  grad.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export class HoloEngine {
  private container: HTMLElement;
  private callbacks: HoloEngineCallbacks;
  private isSoftwareGl: boolean;

  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private controls: OrbitControls;
  private composer: EffectComposer | null = null;
  private bloomPass: UnrealBloomPass | null = null;

  private rootAssembly = new THREE.Group();
  private partsGroup = new THREE.Group();
  private cadGroup = new THREE.Group();
  private beamsGroup = new THREE.Group();
  private ringsGroup = new THREE.Group();
  private particlesGroup = new THREE.Group();
  private traceGroup = new THREE.Group();

  private floorGridMesh: THREE.Mesh;
  private projectorGlowMesh: THREE.Mesh;
  private projectorRingMesh: THREE.Mesh;
  private floorGridMat: THREE.MeshBasicMaterial;
  private projectorGlowMat: THREE.MeshBasicMaterial;
  private projectorRingMat: THREE.MeshBasicMaterial;
  private hemiLight: THREE.HemisphereLight;
  private keyLight: THREE.DirectionalLight;
  private rimLightA: THREE.PointLight;
  private rimLightB: THREE.PointLight;
  private particleSprite: THREE.CanvasTexture;
  private activeTheme: HoloThemeId = "carbon";
  private groundGridVisible = true;
  private hiddenPartIds = new Set<string>();
  private fpsFrames = 0;
  private fpsLastEmit = performance.now();

  private partsMap = new Map<string, ManagedPart>();
  private ringsMap = new Map<string, ManagedRing>();
  private particlesMap = new Map<string, ManagedParticles>();
  private calloutsMap = new Map<string, HoloCalloutData>();
  private objectIndex = new Map<string, { obj: THREE.Object3D; label: string; kind: string }>();
  private lathesList: Array<{ id: string; data: HoloLatheData; group: THREE.Group; basePos: THREE.Vector3; explodeVec: THREE.Vector3; baseRot: THREE.Euler; spinOffset: number; disposables: Array<{ dispose: () => void }> }> = [];
  private tubesList: Array<{ id: string; data: HoloTubeData; group: THREE.Group; curve: THREE.CatmullRomCurve3; pulses: THREE.Mesh[]; explodeVec: THREE.Vector3; disposables: Array<{ dispose: () => void }> }> = [];
  private arraysList: Array<{ id: string; data: HoloArrayData; group: THREE.Group; instances: Array<{ mesh: THREE.Mesh; basePos: THREE.Vector3; explodeDir: THREE.Vector3 }>; spinOffset: number; disposables: Array<{ dispose: () => void }> }> = [];
  private groupsList: Array<{ id: string; data: HoloGroupData; group: THREE.Group; basePos: THREE.Vector3; explodeVec: THREE.Vector3; baseRot: THREE.Euler; spinOffset: number; childTubes: Array<{ curve: THREE.CatmullRomCurve3; pulses: THREE.Mesh[]; flowSpeed: number }>; disposables: Array<{ dispose: () => void }> }> = [];
  private beamsList: Array<{ data: HoloBeamData; line: THREE.Line; pulseDot: THREE.Mesh | null; disposables: Array<{ dispose: () => void }> }> = [];
  private cadSignature = "";

  // Interactive CAD tools: Cutaway, TransformControls, Measure
  private cutawayPlane = new THREE.Plane(new THREE.Vector3(0, -1, 0), 0);
  private cutawayState: HoloCutawayData = { axis: "y", position: 0, enabled: false };
  private cutawayFrame: THREE.LineSegments;
  private transformControls: TransformControls;
  private isDraggingGizmo = false;
  private activeToolMode: HoloToolMode = "orbit";
  private measureIds: [string | null, string | null] = [null, null];
  private measureLine: THREE.Line;
  private measureDotA: THREE.Mesh;
  private measureDotB: THREE.Mesh;

  private targetThemeColor = new THREE.Color("#06b6d4");
  private currentThemeColor = new THREE.Color("#06b6d4");
  private defaultCameraDist = 11.5;
  private targetCameraPos: THREE.Vector3 | null = null;
  private targetOrbitCenter: THREE.Vector3 | null = null;

  private explodeTarget = 0;
  private explodeCurrent = 0;
  private speedMultiplier = 1;
  private wireframeMode = false;
  private bloomStrength = 0.45;
  private autoRotateEnabled = true;

  private raycaster = new THREE.Raycaster();
  private pointerNdc = new THREE.Vector2();
  private pointerDownPos = new THREE.Vector2();
  private lastHoverRaycast = 0;
  private hoveredPartId: string | null = null;
  private selectedPartId: string | null = null;

  private resizeObserver: ResizeObserver;
  private frameId = 0;
  private disposed = false;
  private lastFrameTime = performance.now();
  private elapsed = 0;

  constructor(container: HTMLElement, callbacks: HoloEngineCallbacks) {
    this.container = container;
    this.callbacks = callbacks;
    this.isSoftwareGl = detectSoftwareWebGL();

    const width = Math.max(1, container.clientWidth);
    const height = Math.max(1, container.clientHeight);

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: "high-performance",
      alpha: false,
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2)
    );
    this.renderer.setSize(width, height);
    this.renderer.domElement.style.display = "block";
    this.renderer.domElement.style.width = "100%";
    this.renderer.domElement.style.height = "100%";
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color("#030712");
    this.scene.fog = new THREE.FogExp2(0x030712, 0.022);

    // Procedural Studio PMREM Environment for crisp metallic & glass reflections
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    this.camera = new THREE.PerspectiveCamera(44, width / height, 0.1, 120);
    const initD = this.getEffectiveCameraDist();
    this.camera.position.set(initD * 0.66, initD * 0.36, initD * 0.72);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = !this.isSoftwareGl;
    this.controls.dampingFactor = 0.06;
    this.controls.minDistance = 4;
    this.controls.maxDistance = 30;
    this.controls.maxPolarAngle = Math.PI * 0.82;
    this.controls.autoRotate = !this.isSoftwareGl;
    this.controls.autoRotateSpeed = 0.85;
    this.controls.addEventListener("start", () => {
      // Cancel scripted camera glide when the user manually orbits
      this.targetCameraPos = null;
      this.targetOrbitCenter = null;
    });

    // Balanced 3-point holographic lighting rig
    this.hemiLight = new THREE.HemisphereLight(0x7dd3fc, 0x0b1120, 0.75);
    this.scene.add(this.hemiLight);

    this.keyLight = new THREE.DirectionalLight(0xfff7ed, 1.55);
    this.keyLight.position.set(8, 12, 9);
    this.scene.add(this.keyLight);

    this.rimLightA = new THREE.PointLight(0x00f0ff, 3.2, 28, 1.4);
    this.rimLightA.position.set(-7, 4, -6);
    this.scene.add(this.rimLightA);

    this.rimLightB = new THREE.PointLight(0x38bdf8, 2.4, 26, 1.4);
    this.rimLightB.position.set(7, -2.5, 5);
    this.scene.add(this.rimLightB);

    // Chamber Floor Holographic Grid + Projector Base
    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    const floorTex = createFloorGridTexture();
    floorTex.anisotropy = maxAniso;

    this.floorGridMat = new THREE.MeshBasicMaterial({
      map: floorTex,
      color: new THREE.Color("#00f0ff"),
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.floorGridMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(24, 24),
      this.floorGridMat
    );
    this.floorGridMesh.rotation.x = -Math.PI / 2;
    this.floorGridMesh.position.y = -3.25;
    this.scene.add(this.floorGridMesh);

    const glowTex = createProjectorGlowTexture();
    this.projectorGlowMat = new THREE.MeshBasicMaterial({
      map: glowTex,
      color: new THREE.Color("#00f0ff"),
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.projectorGlowMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(8.5, 8.5),
      this.projectorGlowMat
    );
    this.projectorGlowMesh.rotation.x = -Math.PI / 2;
    this.projectorGlowMesh.position.y = -3.23;
    this.scene.add(this.projectorGlowMesh);

    this.projectorRingMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color("#06b6d4"),
      transparent: true,
      opacity: 0.48,
      blending: THREE.AdditiveBlending,
    });
    this.projectorRingMesh = new THREE.Mesh(
      new THREE.RingGeometry(2.6, 2.7, 72),
      this.projectorRingMat
    );
    this.projectorRingMesh.rotation.x = -Math.PI / 2;
    this.projectorRingMesh.position.y = -3.21;
    this.scene.add(this.projectorRingMesh);

    this.particleSprite = createParticleSpriteTexture();

    this.rootAssembly.add(
      this.partsGroup,
      this.cadGroup,
      this.beamsGroup,
      this.ringsGroup,
      this.particlesGroup,
      this.traceGroup
    );
    this.scene.add(this.rootAssembly);

    // Cutaway section plane wireframe guide
    const cutGeo = new THREE.EdgesGeometry(new THREE.PlaneGeometry(10, 10));
    const cutMat = new THREE.LineBasicMaterial({
      color: new THREE.Color("#22d3ee"),
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
    });
    this.cutawayFrame = new THREE.LineSegments(cutGeo, cutMat);
    this.cutawayFrame.visible = false;
    this.scene.add(this.cutawayFrame);

    // Measure tool 3D line + endpoints
    const measGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(),
      new THREE.Vector3(),
    ]);
    const measMat = new THREE.LineDashedMaterial({
      color: new THREE.Color("#22d3ee"),
      dashSize: 0.22,
      gapSize: 0.14,
      transparent: true,
      opacity: 0.95,
      depthTest: false,
    });
    this.measureLine = new THREE.Line(measGeo, measMat);
    this.measureLine.visible = false;
    this.measureLine.renderOrder = 20;
    this.scene.add(this.measureLine);

    const dotGeo = new THREE.SphereGeometry(0.11, 16, 12);
    const dotMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color("#22d3ee"),
      depthTest: false,
    });
    this.measureDotA = new THREE.Mesh(dotGeo, dotMat);
    this.measureDotB = new THREE.Mesh(dotGeo, dotMat);
    this.measureDotA.visible = false;
    this.measureDotB.visible = false;
    this.measureDotA.renderOrder = 21;
    this.measureDotB.renderOrder = 21;
    this.scene.add(this.measureDotA, this.measureDotB);

    // TransformControls 3D CAD gizmo
    this.transformControls = new TransformControls(this.camera, this.renderer.domElement);
    this.transformControls.setSize(0.75);
    this.transformControls.addEventListener("dragging-changed", (event) => {
      const dragging = Boolean((event as unknown as { value: boolean }).value);
      this.isDraggingGizmo = dragging;
      this.controls.enabled = !dragging;
      if (!dragging) {
        this.commitGizmoTransform();
      }
    });
    this.scene.add(this.transformControls.getHelper());

    this.renderer.localClippingEnabled = false;

    // Post-processing UnrealBloomPass on GPU (calibrated threshold to avoid white washout)
    if (!this.isSoftwareGl) {
      this.composer = new EffectComposer(this.renderer);
      this.composer.addPass(new RenderPass(this.scene, this.camera));
      this.bloomPass = new UnrealBloomPass(
        new THREE.Vector2(width, height),
        this.bloomStrength * 0.62,
        0.34,
        0.64
      );
      this.composer.addPass(this.bloomPass);
    }

    this.bindEvents();

    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(this.container);

    this.startLoop();
  }

  private bindEvents(): void {
    const canvas = this.renderer.domElement;

    canvas.addEventListener("pointerdown", this.onPointerDown);
    canvas.addEventListener("pointerup", this.onPointerUp);
    canvas.addEventListener("pointermove", this.onPointerMove);
    canvas.addEventListener("webglcontextlost", this.onContextLost);
    canvas.addEventListener("webglcontextrestored", this.onContextRestored);
  }

  private onContextLost = (e: Event): void => {
    e.preventDefault();
    this.callbacks.onContextLost?.(true);
  };

  private onContextRestored = (): void => {
    this.callbacks.onContextLost?.(false);
  };

  private updatePointerNdc(e: PointerEvent): void {
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
  }

  private getIntersectedObject(): { id: string; obj: THREE.Object3D; label: string } | null {
    const meshes: THREE.Object3D[] = [];
    for (const managed of this.partsMap.values()) {
      if (!this.hiddenPartIds.has(managed.id)) {
        meshes.push(managed.mesh);
      }
    }
    for (const l of this.lathesList) {
      l.group.traverse((c) => {
        if (c instanceof THREE.Mesh) {
          c.userData.cadId = l.id;
          meshes.push(c);
        }
      });
    }
    for (const g of this.groupsList) {
      g.group.traverse((c) => {
        if (c instanceof THREE.Mesh) {
          if (!c.userData.cadId) c.userData.cadId = g.id;
          meshes.push(c);
        }
      });
    }
    if (meshes.length === 0) return null;
    this.raycaster.setFromCamera(this.pointerNdc, this.camera);
    const hits = this.raycaster.intersectObjects(meshes, false);
    if (hits.length === 0) return null;
    const hitObj = hits[0].object;
    const id = (hitObj.userData.partId || hitObj.userData.cadId) as string | undefined;
    if (!id) return null;
    const entry = this.objectIndex.get(id);
    if (!entry) return null;
    return { id, obj: entry.obj, label: entry.label };
  }

  private getIntersectedPartId(): string | null {
    const hit = this.getIntersectedObject();
    if (!hit) return null;
    return this.partsMap.has(hit.id) ? hit.id : hit.id;
  }

  private onPointerDown = (e: PointerEvent): void => {
    this.pointerDownPos.set(e.clientX, e.clientY);
  };

  private onPointerUp = (e: PointerEvent): void => {
    if (this.isDraggingGizmo) return;
    const moved = Math.hypot(
      e.clientX - this.pointerDownPos.x,
      e.clientY - this.pointerDownPos.y
    );
    if (moved > 6) return; // Was an orbit drag, not a click
    this.updatePointerNdc(e);
    const hit = this.getIntersectedObject();

    if (this.activeToolMode === "measure") {
      if (!hit) {
        this.clearMeasure();
        return;
      }
      if (!this.measureIds[0] || (this.measureIds[0] && this.measureIds[1])) {
        this.measureIds = [hit.id, null];
        this.measureDotA.visible = true;
        this.measureDotB.visible = false;
        this.measureLine.visible = false;
        this.callbacks.onMeasureUpdate?.(null);
      } else if (hit.id !== this.measureIds[0]) {
        this.measureIds = [this.measureIds[0], hit.id];
        this.updateMeasureVisuals();
      }
      return;
    }

    if (hit && (this.activeToolMode === "translate" || this.activeToolMode === "rotate" || this.activeToolMode === "scale")) {
      this.transformControls.attach(hit.obj);
      this.selectPartById(this.partsMap.has(hit.id) ? hit.id : null);
      return;
    }

    if (!hit) {
      this.transformControls.detach();
      this.selectPartById(null);
      return;
    }

    this.selectPartById(hit.id);
  };

  private onPointerMove = (e: PointerEvent): void => {
    if (this.isDraggingGizmo) return;
    const now = performance.now();
    if (now - this.lastHoverRaycast < 45) return;
    this.lastHoverRaycast = now;

    this.updatePointerNdc(e);
    const hitId = this.getIntersectedPartId();
    if (hitId !== this.hoveredPartId) {
      this.hoveredPartId = hitId;
      this.renderer.domElement.style.cursor =
        this.activeToolMode === "measure"
          ? "crosshair"
          : hitId
          ? "pointer"
          : "grab";
      const managed = hitId ? this.partsMap.get(hitId) : undefined;
      this.callbacks.onHoverPart?.(managed ? managed.data : null);
    }
  };

  private commitGizmoTransform(): void {
    const obj = this.transformControls.object;
    if (!obj) return;
    const targetId = obj.userData.transformTargetId as string | undefined;
    if (!targetId) return;

    const managedPart = this.partsMap.get(targetId);
    if (managedPart) {
      managedPart.basePos.copy(obj.position).addScaledVector(managedPart.explodeVec, -this.explodeCurrent);
      managedPart.baseRot.copy(obj.rotation);
      managedPart.baseScale.copy(obj.scale);
      this.callbacks.onTransformCommit?.(targetId, {
        x: managedPart.basePos.x,
        y: managedPart.basePos.y,
        z: managedPart.basePos.z,
        rx: managedPart.baseRot.x,
        ry: managedPart.baseRot.y,
        rz: managedPart.baseRot.z,
        sx: managedPart.baseScale.x,
        sy: managedPart.baseScale.y,
        sz: managedPart.baseScale.z,
      });
      return;
    }

    const lathe = this.lathesList.find((l) => l.id === targetId);
    if (lathe) {
      lathe.basePos.copy(obj.position).addScaledVector(lathe.explodeVec, -this.explodeCurrent);
      lathe.baseRot.copy(obj.rotation);
      this.callbacks.onTransformCommit?.(targetId, {
        x: lathe.basePos.x,
        y: lathe.basePos.y,
        z: lathe.basePos.z,
        rx: lathe.baseRot.x,
        ry: lathe.baseRot.y,
        rz: lathe.baseRot.z,
      });
      return;
    }

    const grp = this.groupsList.find((g) => g.id === targetId);
    if (grp) {
      grp.basePos.copy(obj.position).addScaledVector(grp.explodeVec, -this.explodeCurrent);
      grp.baseRot.copy(obj.rotation);
      this.callbacks.onTransformCommit?.(targetId, {
        x: grp.basePos.x,
        y: grp.basePos.y,
        z: grp.basePos.z,
        rx: grp.baseRot.x,
        ry: grp.baseRot.y,
        rz: grp.baseRot.z,
      });
    }
  }

  public setToolMode(mode: HoloToolMode): void {
    this.activeToolMode = mode;
    if (mode === "translate" || mode === "rotate" || mode === "scale") {
      this.transformControls.setMode(mode);
      if (this.selectedPartId) {
        const entry = this.objectIndex.get(this.selectedPartId);
        if (entry) this.transformControls.attach(entry.obj);
      }
      this.clearMeasure();
    } else if (mode === "measure") {
      this.transformControls.detach();
      this.renderer.domElement.style.cursor = "crosshair";
    } else {
      this.transformControls.detach();
      this.renderer.domElement.style.cursor = "grab";
      this.clearMeasure();
    }
  }

  public clearMeasure(): void {
    this.measureIds = [null, null];
    this.measureLine.visible = false;
    this.measureDotA.visible = false;
    this.measureDotB.visible = false;
    this.callbacks.onMeasureUpdate?.(null);
  }

  private updateMeasureVisuals(): void {
    const [idA, idB] = this.measureIds;
    if (!idA) return;
    const entA = this.objectIndex.get(idA);
    if (!entA) return;
    const posA = new THREE.Vector3();
    entA.obj.getWorldPosition(posA);
    this.measureDotA.position.copy(posA);
    this.measureDotA.visible = true;

    if (!idB) return;
    const entB = this.objectIndex.get(idB);
    if (!entB) return;
    const posB = new THREE.Vector3();
    entB.obj.getWorldPosition(posB);
    this.measureDotB.position.copy(posB);
    this.measureDotB.visible = true;

    const attr = this.measureLine.geometry.getAttribute("position") as THREE.BufferAttribute;
    attr.setXYZ(0, posA.x, posA.y, posA.z);
    attr.setXYZ(1, posB.x, posB.y, posB.z);
    attr.needsUpdate = true;
    this.measureLine.computeLineDistances();
    this.measureLine.visible = true;

    const mid = posA.clone().add(posB).multiplyScalar(0.5);
    const projected = mid.clone().project(this.camera);
    const w = this.container.clientWidth;
    const h = this.container.clientHeight;
    this.callbacks.onMeasureUpdate?.({
      fromId: idA,
      fromLabel: entA.label,
      toId: idB,
      toLabel: entB.label,
      distance: Number(posA.distanceTo(posB).toFixed(2)),
      dx: Number(Math.abs(posB.x - posA.x).toFixed(2)),
      dy: Number(Math.abs(posB.y - posA.y).toFixed(2)),
      dz: Number(Math.abs(posB.z - posA.z).toFixed(2)),
      midScreenX: (projected.x + 1) * 0.5 * w,
      midScreenY: (-projected.y + 1) * 0.5 * h,
      visible: projected.z > -1 && projected.z < 1,
    });
  }

  public setCutaway(cut: HoloCutawayData): void {
    this.cutawayState = {
      axis: cut.axis,
      position: Math.max(-4, Math.min(4, cut.position)),
      enabled: cut.enabled,
    };
    this.renderer.localClippingEnabled = this.cutawayState.enabled;
    this.cutawayFrame.visible = this.cutawayState.enabled;

    if (this.cutawayState.axis === "x") {
      this.cutawayPlane.normal.set(-1, 0, 0);
      this.cutawayPlane.constant = this.cutawayState.position;
      this.cutawayFrame.position.set(this.cutawayState.position, 0, 0);
      this.cutawayFrame.rotation.set(0, Math.PI / 2, 0);
    } else if (this.cutawayState.axis === "z") {
      this.cutawayPlane.normal.set(0, 0, -1);
      this.cutawayPlane.constant = this.cutawayState.position;
      this.cutawayFrame.position.set(0, 0, this.cutawayState.position);
      this.cutawayFrame.rotation.set(0, 0, 0);
    } else {
      this.cutawayPlane.normal.set(0, -1, 0);
      this.cutawayPlane.constant = this.cutawayState.position;
      this.cutawayFrame.position.set(0, this.cutawayState.position, 0);
      this.cutawayFrame.rotation.set(Math.PI / 2, 0, 0);
    }
  }

  public selectPartById(id: string | null): void {
    if (this.selectedPartId && this.selectedPartId !== id) {
      const prev = this.partsMap.get(this.selectedPartId);
      if (prev) prev.selectShell.visible = false;
    }

    this.selectedPartId = id;
    if (!id) {
      this.callbacks.onSelectPart(null);
      this.callbacks.onProjectionUpdate(null);
      return;
    }

    const managed = this.partsMap.get(id);
    if (!managed) {
      const entry = this.objectIndex.get(id);
      const callout = this.calloutsMap.get(id) ?? null;
      if (entry && callout) {
        const proj = this.projectObjectToScreen(entry.obj);
        this.callbacks.onSelectPart({
          part: {
            id,
            label: entry.label,
            shape: "box",
            color: "#38bdf8",
            x: entry.obj.position.x,
            y: entry.obj.position.y,
            z: entry.obj.position.z,
            rx: 0, ry: 0, rz: 0, sx: 1, sy: 1, sz: 1,
            material: "metallic",
            anim: "none",
            explodeX: 0, explodeY: 0, explodeZ: 0,
          },
          callout,
          screenX: proj.x,
          screenY: proj.y,
          visible: proj.visible,
        });
        return;
      }
      this.selectedPartId = null;
      this.callbacks.onSelectPart(null);
      return;
    }

    managed.selectShell.visible = true;
    const proj = this.projectObjectToScreen(managed.group);
    this.callbacks.onSelectPart({
      part: managed.data,
      callout: this.calloutsMap.get(id) ?? null,
      screenX: proj.x,
      screenY: proj.y,
      visible: proj.visible,
    });
  }

  private projectObjectToScreen(obj: THREE.Object3D): {
    x: number;
    y: number;
    visible: boolean;
  } {
    obj.getWorldPosition(_vec3A);
    _vec3A.project(this.camera);
    const w = this.container.clientWidth;
    const h = this.container.clientHeight;
    const visible = _vec3A.z < 1 && _vec3A.z > -1;
    return {
      x: ((_vec3A.x + 1) * 0.5) * w,
      y: ((-_vec3A.y + 1) * 0.5) * h,
      visible,
    };
  }

  private clearCadObjects(): void {
    for (const item of this.lathesList) {
      this.cadGroup.remove(item.group);
      item.disposables.forEach((d) => d.dispose());
    }
    this.lathesList = [];
    for (const item of this.tubesList) {
      this.cadGroup.remove(item.group);
      item.disposables.forEach((d) => d.dispose());
    }
    this.tubesList = [];
    for (const item of this.arraysList) {
      this.cadGroup.remove(item.group);
      item.disposables.forEach((d) => d.dispose());
    }
    this.arraysList = [];
    for (const item of this.groupsList) {
      this.cadGroup.remove(item.group);
      item.disposables.forEach((d) => d.dispose());
    }
    this.groupsList = [];
    for (const item of this.beamsList) {
      this.beamsGroup.remove(item.line);
      if (item.pulseDot) this.beamsGroup.remove(item.pulseDot);
      item.disposables.forEach((d) => d.dispose());
    }
    this.beamsList = [];
    this.cadSignature = "";
  }

  public clearScene(): void {
    this.transformControls.detach();
    this.clearMeasure();
    for (const part of this.partsMap.values()) {
      this.disposeManagedPart(part);
    }
    this.partsMap.clear();
    this.clearCadObjects();
    this.objectIndex.clear();

    for (const ring of this.ringsMap.values()) {
      this.disposeManagedRing(ring);
    }
    this.ringsMap.clear();

    for (const pt of this.particlesMap.values()) {
      this.disposeManagedParticles(pt);
    }
    this.particlesMap.clear();

    this.calloutsMap.clear();
    this.hiddenPartIds.clear();
    this.selectedPartId = null;
    this.hoveredPartId = null;
    this.callbacks.onSelectPart(null);
    this.callbacks.onProjectionUpdate(null);
  }

  public reconcile(rawState: HoloSceneState, resetCameraOnNewScene = false): void {
    const state = validateHoloScene(rawState);
    this.targetThemeColor.set(state.themeColor || "#00f0ff");
    if (resetCameraOnNewScene || Math.abs(state.cameraDist - this.defaultCameraDist) > 0.25) {
      this.defaultCameraDist = state.cameraDist;
      if (resetCameraOnNewScene) {
        this.resetCamera();
      }
    }
    if (resetCameraOnNewScene && state.cutaway) {
      this.setCutaway(state.cutaway);
    } else if (resetCameraOnNewScene && !state.cutaway) {
      this.setCutaway({ axis: this.cutawayState.axis, position: 0, enabled: false });
    }

    // Update callout index
    this.calloutsMap.clear();
    for (const c of state.callouts) {
      this.calloutsMap.set(c.targetId, c);
    }

    // Reconcile HoloParts by ID without rebuilding unchanged meshes
    const incomingPartIds = new Set<string>();
    for (const p of state.parts) {
      incomingPartIds.add(p.id);
      const existing = this.partsMap.get(p.id);
      const sig = `${p.shape}|${p.material}|${p.color}`;

      if (!existing) {
        const managed = this.createManagedPart(p, sig);
        this.partsMap.set(p.id, managed);
        this.partsGroup.add(managed.group);
        this.traceGroup.add(managed.traceLine);
      } else if (existing.signature !== sig) {
        // Rebuild mesh in-place keeping spawn progress smooth
        const prevSpawn = existing.spawnProgress;
        this.disposeManagedPart(existing);
        const replacement = this.createManagedPart(p, sig);
        replacement.spawnProgress = prevSpawn;
        this.partsMap.set(p.id, replacement);
        this.partsGroup.add(replacement.group);
        this.traceGroup.add(replacement.traceLine);
      } else {
        existing.data = p;
        existing.basePos.set(p.x, p.y, p.z);
        existing.explodeVec.set(p.explodeX, p.explodeY, p.explodeZ);
        existing.baseRot.set(p.rx, p.ry, p.rz);
        existing.baseScale.set(p.sx, p.sy, p.sz);
      }
    }

    for (const [id, managed] of this.partsMap.entries()) {
      if (!incomingPartIds.has(id)) {
        if (this.selectedPartId === id) this.selectPartById(null);
        this.disposeManagedPart(managed);
        this.partsMap.delete(id);
      }
    }
    this.applyBloomSettings();

    // Reconcile HoloRings by ID
    const incomingRingIds = new Set<string>();
    for (const r of state.rings) {
      incomingRingIds.add(r.id);
      const existing = this.ringsMap.get(r.id);
      const sig = `${r.radius}|${r.tube}|${r.color}`;
      if (!existing) {
        const managed = this.createManagedRing(r, sig);
        this.ringsMap.set(r.id, managed);
        this.ringsGroup.add(managed.group);
      } else if (existing.signature !== sig) {
        const prevSpawn = existing.spawnProgress;
        this.disposeManagedRing(existing);
        const replacement = this.createManagedRing(r, sig);
        replacement.spawnProgress = prevSpawn;
        this.ringsMap.set(r.id, replacement);
        this.ringsGroup.add(replacement.group);
      } else {
        existing.data = r;
        existing.group.position.y = r.y;
        existing.group.rotation.x = r.tiltX;
        existing.group.rotation.z = r.tiltZ;
      }
    }

    for (const [id, managed] of this.ringsMap.entries()) {
      if (!incomingRingIds.has(id)) {
        this.disposeManagedRing(managed);
        this.ringsMap.delete(id);
      }
    }

    // Reconcile HoloParticles by ID
    const incomingParticleIds = new Set<string>();
    for (const pt of state.particles) {
      incomingParticleIds.add(pt.id);
      const existing = this.particlesMap.get(pt.id);
      const sig = `${pt.mode}|${pt.color}|${pt.count}|${pt.radius}`;
      if (!existing) {
        const managed = this.createManagedParticles(pt, sig);
        this.particlesMap.set(pt.id, managed);
        this.particlesGroup.add(managed.points);
      } else if (existing.signature !== sig) {
        this.disposeManagedParticles(existing);
        const replacement = this.createManagedParticles(pt, sig);
        this.particlesMap.set(pt.id, replacement);
        this.particlesGroup.add(replacement.points);
      } else {
        existing.data = pt;
      }
    }

    for (const [id, managed] of this.particlesMap.entries()) {
      if (!incomingParticleIds.has(id)) {
        this.disposeManagedParticles(managed);
        this.particlesMap.delete(id);
      }
    }

    // Rebuild CAD structures (lathes, tubes, arrays, groups, beams) when changed
    const nextCadSig = JSON.stringify({
      l: state.lathes,
      t: state.tubes,
      a: state.arrays,
      g: state.groups,
      b: state.beams,
      theme: this.activeTheme,
    });
    if (nextCadSig !== this.cadSignature) {
      this.rebuildCadObjects(state);
      this.cadSignature = nextCadSig;
    }

    // Rebuild objectIndex for beams, gizmo, measure, and callouts
    this.objectIndex.clear();
    for (const [id, m] of this.partsMap.entries()) {
      m.group.userData.transformTargetId = id;
      this.objectIndex.set(id, { obj: m.group, label: m.data.label, kind: "part" });
    }
    for (const l of this.lathesList) {
      l.group.userData.transformTargetId = l.id;
      this.objectIndex.set(l.id, { obj: l.group, label: l.data.label, kind: "lathe" });
    }
    for (const t of this.tubesList) {
      this.objectIndex.set(t.id, { obj: t.group, label: t.data.label, kind: "tube" });
    }
    for (const a of this.arraysList) {
      this.objectIndex.set(a.id, { obj: a.group, label: a.data.label, kind: "array" });
    }
    for (const g of this.groupsList) {
      g.group.userData.transformTargetId = g.id;
      this.objectIndex.set(g.id, { obj: g.group, label: g.data.label, kind: "group" });
    }

    // Refresh selected callout content if it streamed in after selection
    if (this.selectedPartId) {
      const selected = this.partsMap.get(this.selectedPartId);
      if (selected) {
        const proj = this.projectObjectToScreen(selected.group);
        this.callbacks.onSelectPart({
          part: selected.data,
          callout: this.calloutsMap.get(this.selectedPartId) ?? null,
          screenX: proj.x,
          screenY: proj.y,
          visible: proj.visible,
        });
      }
    }
  }

  private buildChildMeshes(
    child: HoloGroupChild,
    parentGroup: THREE.Group,
    disposables: Array<{ dispose: () => void }>,
    childTubes: Array<{ curve: THREE.CatmullRomCurve3; pulses: THREE.Mesh[]; flowSpeed: number }>,
    clipPlanes: THREE.Plane[]
  ): void {
    if (child.kind === "part") {
      const d = child.data;
      const g = new THREE.Group();
      g.position.set(d.x, d.y, d.z);
      g.rotation.set(d.rx, d.ry, d.rz);
      g.scale.set(d.sx, d.sy, d.sz);
      const geo = createPartGeometry(d.shape);
      const mat = createCadMaterial(d.material, d.color, { clippingPlanes: clipPlanes });
      const mesh = new THREE.Mesh(geo, mat);
      disposables.push(geo, mat);
      g.add(mesh);
      if (d.material !== "wireframe") {
        const edges = createEdgeLines(geo, d.color, d.material, clipPlanes);
        disposables.push(edges.geometry, edges.material as THREE.Material);
        g.add(edges);
      }
      parentGroup.add(g);
    } else if (child.kind === "lathe") {
      const d = child.data;
      const g = new THREE.Group();
      g.position.set(d.x, d.y, d.z);
      g.rotation.set(d.rx, d.ry, d.rz);
      const geo = createLatheGeometry(d);
      const mat = createCadMaterial(d.material, d.color, { clippingPlanes: clipPlanes });
      disposables.push(geo, mat);
      g.add(new THREE.Mesh(geo, mat));
      if (d.material !== "wireframe") {
        const edges = createEdgeLines(geo, d.color, d.material, clipPlanes, 26);
        disposables.push(edges.geometry, edges.material as THREE.Material);
        g.add(edges);
      }
      parentGroup.add(g);
    } else if (child.kind === "tube") {
      const d = child.data;
      const { geometry, curve } = createTubeGeometry(d);
      const mat = createCadMaterial(d.material, d.color, { clippingPlanes: clipPlanes });
      disposables.push(geometry, mat);
      parentGroup.add(new THREE.Mesh(geometry, mat));
      if (d.flowSpeed > 0) {
        const pulses: THREE.Mesh[] = [];
        const pGeo = new THREE.SphereGeometry(d.radius * 1.45, 10, 8);
        const pMat = new THREE.MeshBasicMaterial({
          color: new THREE.Color("#ffffff"),
          transparent: true,
          opacity: 0.92,
          clippingPlanes: clipPlanes,
        });
        disposables.push(pGeo, pMat);
        for (let i = 0; i < 3; i++) {
          const pm = new THREE.Mesh(pGeo, pMat);
          pulses.push(pm);
          parentGroup.add(pm);
        }
        childTubes.push({ curve, pulses, flowSpeed: d.flowSpeed });
      }
    } else if (child.kind === "array") {
      const d = child.data;
      const geo = createPartGeometry(d.shape);
      const mat = createCadMaterial(d.material, d.color, { clippingPlanes: clipPlanes });
      disposables.push(geo, mat);
      for (const pl of computeArrayPlacements(d)) {
        const mesh = new THREE.Mesh(geo, mat);
        mesh.position.copy(pl.position);
        mesh.rotation.copy(pl.rotation);
        mesh.scale.set(d.sx, d.sy, d.sz);
        parentGroup.add(mesh);
      }
    }
  }

  private rebuildCadObjects(state: HoloSceneState): void {
    this.clearCadObjects();
    const clipPlanes = [this.cutawayPlane];

    for (const d of state.lathes) {
      const disposables: Array<{ dispose: () => void }> = [];
      const group = new THREE.Group();
      group.position.set(d.x, d.y, d.z);
      group.rotation.set(d.rx, d.ry, d.rz);
      const geo = createLatheGeometry(d);
      const mat = createCadMaterial(d.material, d.color, { clippingPlanes: clipPlanes });
      disposables.push(geo, mat);
      group.add(new THREE.Mesh(geo, mat));
      if (d.material !== "wireframe") {
        const edges = createEdgeLines(geo, d.color, d.material, clipPlanes, 26);
        disposables.push(edges.geometry, edges.material as THREE.Material);
        group.add(edges);
      }
      this.cadGroup.add(group);
      this.lathesList.push({
        id: d.id,
        data: d,
        group,
        basePos: new THREE.Vector3(d.x, d.y, d.z),
        explodeVec: new THREE.Vector3(d.explodeX, d.explodeY, d.explodeZ),
        baseRot: new THREE.Euler(d.rx, d.ry, d.rz),
        spinOffset: 0,
        disposables,
      });
    }

    for (const d of state.tubes) {
      const disposables: Array<{ dispose: () => void }> = [];
      const group = new THREE.Group();
      const { geometry, curve } = createTubeGeometry(d);
      const mat = createCadMaterial(d.material, d.color, { clippingPlanes: clipPlanes });
      disposables.push(geometry, mat);
      group.add(new THREE.Mesh(geometry, mat));
      const pulses: THREE.Mesh[] = [];
      if (d.flowSpeed > 0) {
        const pGeo = new THREE.SphereGeometry(d.radius * 1.4, 10, 8);
        const pMat = new THREE.MeshBasicMaterial({
          color: new THREE.Color("#ffffff"),
          transparent: true,
          opacity: 0.92,
          clippingPlanes: clipPlanes,
        });
        disposables.push(pGeo, pMat);
        for (let i = 0; i < 4; i++) {
          const pm = new THREE.Mesh(pGeo, pMat);
          pulses.push(pm);
          group.add(pm);
        }
      }
      this.cadGroup.add(group);
      this.tubesList.push({
        id: d.id,
        data: d,
        group,
        curve,
        pulses,
        explodeVec: new THREE.Vector3(d.explodeX, d.explodeY, d.explodeZ),
        disposables,
      });
    }

    for (const d of state.arrays) {
      const disposables: Array<{ dispose: () => void }> = [];
      const group = new THREE.Group();
      const geo = createPartGeometry(d.shape);
      const mat = createCadMaterial(d.material, d.color, { clippingPlanes: clipPlanes });
      disposables.push(geo, mat);
      const instances: Array<{ mesh: THREE.Mesh; basePos: THREE.Vector3; explodeDir: THREE.Vector3 }> = [];
      for (const pl of computeArrayPlacements(d)) {
        const mesh = new THREE.Mesh(geo, mat);
        mesh.position.copy(pl.position);
        mesh.rotation.copy(pl.rotation);
        mesh.scale.set(d.sx, d.sy, d.sz);
        group.add(mesh);
        instances.push({ mesh, basePos: pl.position.clone(), explodeDir: pl.explodeDir.clone() });
      }
      this.cadGroup.add(group);
      this.arraysList.push({ id: d.id, data: d, group, instances, spinOffset: 0, disposables });
    }

    for (const d of state.groups) {
      const disposables: Array<{ dispose: () => void }> = [];
      const group = new THREE.Group();
      group.position.set(d.x, d.y, d.z);
      group.rotation.set(d.rx, d.ry, d.rz);
      const childTubes: Array<{ curve: THREE.CatmullRomCurve3; pulses: THREE.Mesh[]; flowSpeed: number }> = [];
      for (const child of d.children) {
        this.buildChildMeshes(child, group, disposables, childTubes, clipPlanes);
      }
      this.cadGroup.add(group);
      this.groupsList.push({
        id: d.id,
        data: d,
        group,
        basePos: new THREE.Vector3(d.x, d.y, d.z),
        explodeVec: new THREE.Vector3(d.explodeX, d.explodeY, d.explodeZ),
        baseRot: new THREE.Euler(d.rx, d.ry, d.rz),
        spinOffset: 0,
        childTubes,
        disposables,
      });
    }

    for (const d of state.beams) {
      const disposables: Array<{ dispose: () => void }> = [];
      const geo = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(),
        new THREE.Vector3(),
        new THREE.Vector3(),
      ]);
      const mat =
        d.style === "laser"
          ? new THREE.LineBasicMaterial({ color: new THREE.Color(d.color), transparent: true, opacity: 0.9 })
          : new THREE.LineDashedMaterial({ color: new THREE.Color(d.color), dashSize: 0.18, gapSize: 0.12, transparent: true, opacity: 0.92 });
      const line = new THREE.Line(geo, mat);
      disposables.push(geo, mat);
      let pulseDot: THREE.Mesh | null = null;
      if (d.style === "pulse" || d.style === "arc") {
        const pGeo = new THREE.SphereGeometry(0.08, 12, 10);
        const pMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(d.color) });
        pulseDot = new THREE.Mesh(pGeo, pMat);
        disposables.push(pGeo, pMat);
        this.beamsGroup.add(pulseDot);
      }
      this.beamsGroup.add(line);
      this.beamsList.push({ data: d, line, pulseDot, disposables });
    }
  }

  private createManagedPart(data: HoloPartData, signature: string): ManagedPart {
    const group = new THREE.Group();
    group.position.set(data.x, data.y + 0.9, data.z);
    group.rotation.set(data.rx, data.ry, data.rz);
    group.scale.set(0.01, 0.01, 0.01);

    const isLight = this.activeTheme === "light";
    const clipPlanes = [this.cutawayPlane];
    const geom = createGeometryForShape(data.shape);
    const baseMaterial = createMaterialForMode(data.material, data.color, isLight, clipPlanes);
    const xrayMaterial = new THREE.MeshBasicMaterial({
      color: new THREE.Color(
        isLight ? "#1d4ed8" : this.activeTheme === "gold" ? "#f59e0b" : "#22d3ee"
      ),
      wireframe: true,
      transparent: true,
      opacity: isLight ? 0.34 : 0.28,
      depthWrite: false,
      clippingPlanes: clipPlanes,
    });

    const mesh = new THREE.Mesh(
      geom,
      this.wireframeMode ? xrayMaterial : baseMaterial
    );
    mesh.userData.partId = data.id;
    if (data.material === "glass") {
      mesh.renderOrder = 2;
    }
    group.add(mesh);

    // Crisp holographic edge highlight
    const edgeGeom = new THREE.EdgesGeometry(geom, data.shape === "sphere" ? 26 : 18);
    const edgeColor = new THREE.Color(data.color).lerp(new THREE.Color("#ffffff"), 0.18);
    const edgeOpacity =
      data.material === "hologram"
        ? 0.58
        : data.material === "wireframe"
        ? 0.65
        : data.material === "glass"
        ? 0.45
        : data.material === "neon"
        ? 0.45
        : 0.28;

    const edgeMat = new THREE.LineBasicMaterial({
      color: isLight
        ? new THREE.Color(data.color).multiplyScalar(0.5)
        : edgeColor,
      transparent: true,
      opacity: isLight ? Math.min(0.62, edgeOpacity) : edgeOpacity,
      blending: isLight ? THREE.NormalBlending : THREE.AdditiveBlending,
      depthWrite: false,
      clippingPlanes: clipPlanes,
    });
    const edges = new THREE.LineSegments(edgeGeom, edgeMat);
    edges.scale.setScalar(1.004);
    group.add(edges);

    // Pulsing selection outline shell (hidden until clicked)
    const selectMat = new THREE.LineBasicMaterial({
      color: new THREE.Color("#ffffff"),
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const selectShell = new THREE.LineSegments(edgeGeom.clone(), selectMat);
    selectShell.scale.setScalar(1.09);
    selectShell.visible = this.selectedPartId === data.id;
    group.add(selectShell);

    // Explode trace vector line from assembled position to exploded position
    const traceGeom = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(data.x, data.y, data.z),
      new THREE.Vector3(data.x, data.y, data.z),
    ]);
    const traceMat = new THREE.LineBasicMaterial({
      color: new THREE.Color(data.color),
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const traceLine = new THREE.Line(traceGeom, traceMat);

    return {
      id: data.id,
      data,
      group,
      mesh,
      edges,
      selectShell,
      traceLine,
      baseMaterial,
      xrayMaterial,
      spawnProgress: 0,
      basePos: new THREE.Vector3(data.x, data.y, data.z),
      explodeVec: new THREE.Vector3(data.explodeX, data.explodeY, data.explodeZ),
      baseRot: new THREE.Euler(data.rx, data.ry, data.rz),
      baseScale: new THREE.Vector3(data.sx, data.sy, data.sz),
      spinOffset: 0,
      signature,
    };
  }

  private disposeManagedPart(part: ManagedPart): void {
    this.partsGroup.remove(part.group);
    this.traceGroup.remove(part.traceLine);
    part.mesh.geometry.dispose();
    part.baseMaterial.dispose();
    part.xrayMaterial.dispose();
    part.edges.geometry.dispose();
    (part.edges.material as THREE.Material).dispose();
    part.selectShell.geometry.dispose();
    (part.selectShell.material as THREE.Material).dispose();
    part.traceLine.geometry.dispose();
    (part.traceLine.material as THREE.Material).dispose();
  }

  private createManagedRing(data: HoloRingData, signature: string): ManagedRing {
    const group = new THREE.Group();
    group.position.set(0, data.y, 0);
    group.rotation.set(data.tiltX, 0, data.tiltZ);
    group.scale.setScalar(0.01);

    const isLight = this.activeTheme === "light";
    const torusGeom = new THREE.TorusGeometry(data.radius, data.tube, 14, 96);
    const ringColor = new THREE.Color(data.color);
    const mat = new THREE.MeshBasicMaterial({
      color: isLight ? ringColor.clone().multiplyScalar(0.72) : ringColor,
      transparent: true,
      opacity: isLight ? 0.5 : 0.62,
      blending: isLight ? THREE.NormalBlending : THREE.AdditiveBlending,
      depthWrite: false,
    });
    const mesh = new THREE.Mesh(torusGeom, mat);
    group.add(mesh);

    // Delicate concentric tick halo
    const tickPoints: THREE.Vector3[] = [];
    const segs = 48;
    const rIn = data.radius + data.tube * 3.5;
    const rOut = rIn + 0.14;
    for (let i = 0; i < segs; i++) {
      const a = (i / segs) * Math.PI * 2;
      tickPoints.push(new THREE.Vector3(Math.cos(a) * rIn, Math.sin(a) * rIn, 0));
      tickPoints.push(new THREE.Vector3(Math.cos(a) * rOut, Math.sin(a) * rOut, 0));
    }
    const tickGeom = new THREE.BufferGeometry().setFromPoints(tickPoints);
    const tickMat = new THREE.LineBasicMaterial({
      color: isLight ? ringColor.clone().multiplyScalar(0.65) : ringColor,
      transparent: true,
      opacity: isLight ? 0.28 : 0.3,
      blending: isLight ? THREE.NormalBlending : THREE.AdditiveBlending,
      depthWrite: false,
    });
    const outerHalo = new THREE.LineSegments(tickGeom, tickMat);
    group.add(outerHalo);

    return {
      id: data.id,
      data,
      group,
      mesh,
      outerHalo,
      spawnProgress: 0,
      signature,
    };
  }

  private disposeManagedRing(ring: ManagedRing): void {
    this.ringsGroup.remove(ring.group);
    ring.mesh.geometry.dispose();
    (ring.mesh.material as THREE.Material).dispose();
    ring.outerHalo.geometry.dispose();
    (ring.outerHalo.material as THREE.Material).dispose();
  }

  private createManagedParticles(
    data: HoloParticlesData,
    signature: string
  ): ManagedParticles {
    const count = data.count;
    const positions = new Float32Array(count * 3);
    const baseAngles = new Float32Array(count);
    const baseRadii = new Float32Array(count);
    const baseHeights = new Float32Array(count);
    const phases = new Float32Array(count);

    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const phase = Math.random();
      baseAngles[i] = a;
      phases[i] = phase;

      if (data.mode === "stars") {
        const u = Math.random();
        const v = Math.random();
        const theta = u * 2 * Math.PI;
        const phi = Math.acos(2 * v - 1);
        const r = data.radius * (0.45 + Math.random() * 0.75);
        baseRadii[i] = r;
        baseHeights[i] = phi;
        positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
        positions[i * 3 + 1] = r * Math.cos(phi);
        positions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
      } else if (data.mode === "exhaust") {
        const spread = Math.random() * data.radius * 0.65;
        baseRadii[i] = spread;
        baseHeights[i] = Math.random();
        positions[i * 3] = 2.6 + phase * 4.5;
        positions[i * 3 + 1] = Math.cos(a) * spread * (0.35 + phase * 0.9);
        positions[i * 3 + 2] = Math.sin(a) * spread * (0.35 + phase * 0.9);
      } else if (data.mode === "vortex") {
        const r = data.radius * (0.55 + Math.random() * 0.5);
        const h = (Math.random() - 0.5) * 1.4;
        baseRadii[i] = r;
        baseHeights[i] = h;
        positions[i * 3] = Math.cos(a) * r;
        positions[i * 3 + 1] = h;
        positions[i * 3 + 2] = Math.sin(a) * r;
      } else if (data.mode === "spark") {
        const r = data.radius * (0.35 + Math.random() * 0.75);
        const h = (Math.random() - 0.5) * data.radius * 0.9;
        baseRadii[i] = r;
        baseHeights[i] = h;
        positions[i * 3] = Math.cos(a) * r;
        positions[i * 3 + 1] = h;
        positions[i * 3 + 2] = Math.sin(a) * r;
      } else {
        // orbit
        const r = data.radius * (0.82 + Math.random() * 0.34);
        const h = (Math.random() - 0.5) * 0.55;
        baseRadii[i] = r;
        baseHeights[i] = h;
        positions[i * 3] = Math.cos(a) * r;
        positions[i * 3 + 1] = h;
        positions[i * 3 + 2] = Math.sin(a) * r;
      }
    }

    const geom = new THREE.BufferGeometry();
    geom.setAttribute("position", new THREE.BufferAttribute(positions, 3));

    const isLight = this.activeTheme === "light";
    const mat = new THREE.PointsMaterial({
      color: isLight
        ? new THREE.Color(data.color).multiplyScalar(0.72)
        : new THREE.Color(data.color),
      map: this.particleSprite,
      size: data.mode === "stars" ? 0.14 : data.mode === "exhaust" ? 0.24 : 0.17,
      transparent: true,
      opacity: isLight ? 0.65 : 0.85,
      blending: isLight ? THREE.NormalBlending : THREE.AdditiveBlending,
      depthWrite: false,
      sizeAttenuation: true,
    });

    const points = new THREE.Points(geom, mat);
    points.frustumCulled = false;

    return {
      id: data.id,
      data,
      points,
      baseAngles,
      baseRadii,
      baseHeights,
      phases,
      spawnProgress: 0,
      signature,
    };
  }

  private disposeManagedParticles(pt: ManagedParticles): void {
    this.particlesGroup.remove(pt.points);
    pt.points.geometry.dispose();
    (pt.points.material as THREE.Material).dispose();
  }

  public setParam(param: ControlParam, value: number): void {
    switch (param) {
      case "explode":
        this.explodeTarget = Math.max(0, Math.min(1, value));
        break;
      case "speed":
        this.speedMultiplier = Math.max(0, Math.min(4, value));
        break;
      case "wireframe": {
        const nextWire = value >= 0.5;
        if (nextWire !== this.wireframeMode) {
          this.wireframeMode = nextWire;
          for (const part of this.partsMap.values()) {
            part.mesh.material = this.wireframeMode
              ? part.xrayMaterial
              : part.baseMaterial;
            const edgeMat = part.edges.material as THREE.LineBasicMaterial;
            edgeMat.opacity = this.wireframeMode ? 0.95 : 0.65;
          }
        }
        break;
      }
      case "bloom":
        this.bloomStrength = Math.max(0, Math.min(2.2, value));
        this.applyBloomSettings();
        break;
      case "autoRotate":
        this.autoRotateEnabled = value >= 0.5;
        this.controls.autoRotate = !this.isSoftwareGl && this.autoRotateEnabled;
        break;
    }
  }

  private applyBloomSettings(): void {
    const isLight = this.activeTheme === "light";
    // Scale neon emissives subtly with the bloom slider so lowering glow truly reduces radiance
    const glowFactor = Math.max(0, Math.min(1.5, this.bloomStrength));
    for (const part of this.partsMap.values()) {
      if (part.data.material === "neon" && part.baseMaterial instanceof THREE.MeshStandardMaterial) {
        part.baseMaterial.emissiveIntensity = isLight
          ? 0.16 + glowFactor * 0.24
          : 0.35 + glowFactor * 0.85;
      } else if (
        part.data.material === "hologram" &&
        part.baseMaterial instanceof THREE.MeshPhysicalMaterial
      ) {
        part.baseMaterial.emissiveIntensity = isLight
          ? 0.03 + glowFactor * 0.04
          : 0.12 + glowFactor * 0.22;
      }
    }

    if (!this.bloomPass) return;
    if (this.bloomStrength <= 0.02) {
      this.bloomPass.enabled = false;
      this.bloomPass.strength = 0;
      return;
    }

    if (isLight) {
      // Strictly above #eef3f9 background luminance so white studio backdrop never blooms
      this.bloomPass.enabled = this.bloomStrength > 0.15;
      this.bloomPass.threshold = 1.08;
      this.bloomPass.radius = 0.24;
      this.bloomPass.strength = Math.min(0.24, this.bloomStrength * 0.14);
    } else if (this.activeTheme === "gold") {
      this.bloomPass.enabled = true;
      this.bloomPass.threshold = 0.66;
      this.bloomPass.radius = 0.34;
      this.bloomPass.strength = this.bloomStrength * 0.6;
    } else {
      this.bloomPass.enabled = true;
      this.bloomPass.threshold = 0.64;
      this.bloomPass.radius = 0.34;
      this.bloomPass.strength = this.bloomStrength * 0.62;
    }
  }

  public setTheme(theme: HoloThemeId): void {
    this.activeTheme = theme;
    const isLight = theme === "light";
    const isBlueprint = theme === "blueprint";
    const isGold = theme === "gold";

    if (isLight) {
      this.scene.background = new THREE.Color("#f4f7fa");
      this.scene.fog = new THREE.FogExp2(0xf4f7fa, 0.012);
      this.renderer.toneMappingExposure = 0.96;
      this.hemiLight.color.setHex(0xffffff);
      this.hemiLight.groundColor.setHex(0xcbd5e1);
      this.hemiLight.intensity = 1.25;
      this.keyLight.intensity = 1.75;
      this.rimLightA.color.setHex(0x0891b2);
      this.rimLightA.intensity = 1.2;
      this.rimLightB.color.setHex(0x6366f1);
      this.rimLightB.intensity = 0.95;

      this.floorGridMat.blending = THREE.NormalBlending;
      this.floorGridMat.color.set("#0891b2");
      this.floorGridMat.opacity = 0.24;
      this.floorGridMat.needsUpdate = true;

      this.projectorGlowMat.blending = THREE.NormalBlending;
      this.projectorGlowMat.color.set("#0891b2");
      this.projectorGlowMat.opacity = 0.1;
      this.projectorGlowMat.needsUpdate = true;

      this.projectorRingMat.blending = THREE.NormalBlending;
      this.projectorRingMat.color.set("#0891b2");
      this.projectorRingMat.opacity = 0.34;
      this.projectorRingMat.needsUpdate = true;
    } else if (isBlueprint) {
      this.scene.background = new THREE.Color("#071324");
      this.scene.fog = new THREE.FogExp2(0x071324, 0.019);
      this.renderer.toneMappingExposure = 1.04;
      this.hemiLight.color.setHex(0x93c5fd);
      this.hemiLight.groundColor.setHex(0x0a1c35);
      this.hemiLight.intensity = 0.9;
      this.keyLight.intensity = 1.45;
      this.rimLightA.color.setHex(0x22d3ee);
      this.rimLightA.intensity = 2.4;
      this.rimLightB.color.setHex(0x3b82f6);
      this.rimLightB.intensity = 2.0;

      this.floorGridMat.blending = THREE.AdditiveBlending;
      this.floorGridMat.color.set("#22d3ee");
      this.floorGridMat.opacity = 0.56;
      this.floorGridMat.needsUpdate = true;

      this.projectorGlowMat.blending = THREE.AdditiveBlending;
      this.projectorGlowMat.color.set("#22d3ee");
      this.projectorGlowMat.opacity = 0.26;
      this.projectorGlowMat.needsUpdate = true;

      this.projectorRingMat.blending = THREE.AdditiveBlending;
      this.projectorRingMat.color.set("#67e8f9");
      this.projectorRingMat.opacity = 0.56;
      this.projectorRingMat.needsUpdate = true;
    } else if (isGold) {
      this.scene.background = new THREE.Color("#0b0b0f");
      this.scene.fog = new THREE.FogExp2(0x0b0b0f, 0.02);
      this.renderer.toneMappingExposure = 1.06;
      this.hemiLight.color.setHex(0xfde68a);
      this.hemiLight.groundColor.setHex(0x181512);
      this.hemiLight.intensity = 0.85;
      this.keyLight.intensity = 1.55;
      this.rimLightA.color.setHex(0xf59e0b);
      this.rimLightA.intensity = 2.4;
      this.rimLightB.color.setHex(0xd97706);
      this.rimLightB.intensity = 1.9;

      this.floorGridMat.blending = THREE.AdditiveBlending;
      this.floorGridMat.opacity = 0.36;
      this.floorGridMat.needsUpdate = true;

      this.projectorGlowMat.blending = THREE.AdditiveBlending;
      this.projectorGlowMat.opacity = 0.24;
      this.projectorGlowMat.needsUpdate = true;

      this.projectorRingMat.blending = THREE.AdditiveBlending;
      this.projectorRingMat.opacity = 0.44;
      this.projectorRingMat.needsUpdate = true;
    } else {
      // Carbon Slate default
      this.scene.background = new THREE.Color("#0b0f17");
      this.scene.fog = new THREE.FogExp2(0x0b0f17, 0.02);
      this.renderer.toneMappingExposure = 1.05;
      this.hemiLight.color.setHex(0x7dd3fc);
      this.hemiLight.groundColor.setHex(0x111622);
      this.hemiLight.intensity = 0.82;
      this.keyLight.intensity = 1.5;
      this.rimLightA.color.setHex(0x06b6d4);
      this.rimLightA.intensity = 2.4;
      this.rimLightB.color.setHex(0x38bdf8);
      this.rimLightB.intensity = 1.9;

      this.floorGridMat.blending = THREE.AdditiveBlending;
      this.floorGridMat.opacity = 0.34;
      this.floorGridMat.needsUpdate = true;

      this.projectorGlowMat.blending = THREE.AdditiveBlending;
      this.projectorGlowMat.opacity = 0.22;
      this.projectorGlowMat.needsUpdate = true;

      this.projectorRingMat.blending = THREE.AdditiveBlending;
      this.projectorRingMat.opacity = 0.42;
      this.projectorRingMat.needsUpdate = true;
    }

    // Update existing parts' materials, edges, rings, and particles for instant theme switch
    for (const part of this.partsMap.values()) {
      const nextMat = createMaterialForMode(part.data.material, part.data.color, isLight);
      part.baseMaterial.dispose();
      part.baseMaterial = nextMat;
      if (!this.wireframeMode) {
        part.mesh.material = part.baseMaterial;
      }

      const edgeMat = part.edges.material as THREE.LineBasicMaterial;
      edgeMat.blending = isLight ? THREE.NormalBlending : THREE.AdditiveBlending;
      edgeMat.color.copy(
        isLight
          ? new THREE.Color(part.data.color).multiplyScalar(0.5)
          : new THREE.Color(part.data.color).lerp(new THREE.Color("#ffffff"), 0.18)
      );
      edgeMat.needsUpdate = true;

      part.xrayMaterial.color.set(
        isLight ? "#1d4ed8" : isGold ? "#f59e0b" : "#22d3ee"
      );
      const selMat = part.selectShell.material as THREE.LineBasicMaterial;
      selMat.blending = isLight ? THREE.NormalBlending : THREE.AdditiveBlending;
      selMat.needsUpdate = true;
    }

    for (const ring of this.ringsMap.values()) {
      const baseColor = new THREE.Color(ring.data.color);
      const mat = ring.mesh.material as THREE.MeshBasicMaterial;
      mat.blending = isLight ? THREE.NormalBlending : THREE.AdditiveBlending;
      mat.color.copy(isLight ? baseColor.clone().multiplyScalar(0.72) : baseColor);
      mat.opacity = isLight ? 0.5 : 0.62;
      mat.needsUpdate = true;

      const haloMat = ring.outerHalo.material as THREE.LineBasicMaterial;
      haloMat.blending = isLight ? THREE.NormalBlending : THREE.AdditiveBlending;
      haloMat.color.copy(isLight ? baseColor.clone().multiplyScalar(0.65) : baseColor);
      haloMat.opacity = isLight ? 0.28 : 0.3;
      haloMat.needsUpdate = true;
    }

    for (const pt of this.particlesMap.values()) {
      const mat = pt.points.material as THREE.PointsMaterial;
      mat.blending = isLight ? THREE.NormalBlending : THREE.AdditiveBlending;
      mat.color.copy(
        isLight
          ? new THREE.Color(pt.data.color).multiplyScalar(0.68)
          : new THREE.Color(pt.data.color)
      );
      mat.needsUpdate = true;
    }

    this.applyBloomSettings();
  }

  public getParam(param: ControlParam): number {
    switch (param) {
      case "explode":
        return this.explodeTarget;
      case "speed":
        return this.speedMultiplier;
      case "wireframe":
        return this.wireframeMode ? 1 : 0;
      case "bloom":
        return this.bloomStrength;
      case "autoRotate":
        return this.autoRotateEnabled ? 1 : 0;
    }
  }

  public setGroundGridVisible(visible: boolean): void {
    this.groundGridVisible = visible;
    this.floorGridMesh.visible = visible;
    this.projectorGlowMesh.visible = visible;
    this.projectorRingMesh.visible = visible;
  }

  public getGroundGridVisible(): boolean {
    return this.groundGridVisible;
  }

  public setPartVisibility(partId: string, visible: boolean): void {
    const managed = this.partsMap.get(partId);
    if (visible) {
      this.hiddenPartIds.delete(partId);
    } else {
      this.hiddenPartIds.add(partId);
      if (this.selectedPartId === partId) {
        this.selectPartById(null);
      }
    }
    if (managed) {
      managed.group.visible = visible;
      managed.traceLine.visible = visible && this.explodeCurrent > 0.03;
    }
  }

  public focusPart(partId: string): void {
    const managed = this.partsMap.get(partId);
    if (!managed) return;
    if (this.hiddenPartIds.has(partId)) {
      this.setPartVisibility(partId, true);
    }
    this.selectPartById(partId);
    const target = managed.group.getWorldPosition(_vec3B).clone();
    const dir = this.camera.position.clone().sub(this.controls.target).normalize();
    if (dir.lengthSq() < 0.001) dir.set(0.66, 0.36, 0.72).normalize();
    const dist = Math.max(5.5, this.defaultCameraDist * 0.78);
    this.targetOrbitCenter = target;
    this.targetCameraPos = target.clone().addScaledVector(dir, dist);
  }

  private getEffectiveCameraDist(): number {
    const aspect = this.camera.aspect || 1;
    // On narrow portrait viewports (mobile), pull back so horizontal FOV keeps the entire assembly inside frame below the titleplate
    const portraitBoost =
      aspect < 1 ? Math.min(2.65, (1 / Math.max(0.4, aspect)) * 1.18) : 1;
    return this.defaultCameraDist * Math.max(1, portraitBoost);
  }

  public setCameraView(view: HoloCameraView): void {
    const d = this.getEffectiveCameraDist();
    this.targetOrbitCenter = new THREE.Vector3(0, 0, 0);
    if (view === "front") {
      this.targetCameraPos = new THREE.Vector3(0, d * 0.14, d * 1.02);
    } else if (view === "top") {
      this.targetCameraPos = new THREE.Vector3(0.01, d * 1.08, 0.6);
    } else if (view === "side") {
      this.targetCameraPos = new THREE.Vector3(d * 1.02, d * 0.14, 0.01);
    } else {
      this.targetCameraPos = new THREE.Vector3(d * 0.66, d * 0.36, d * 0.72);
    }
  }

  public resetCamera(): void {
    this.setCameraView("iso");
  }

  public captureSnapshot(): string {
    if (this.isSoftwareGl || !this.composer) {
      this.renderer.render(this.scene, this.camera);
    } else {
      this.composer.render();
    }
    return this.renderer.domElement.toDataURL("image/png");
  }

  public exportGlb(): Promise<Blob> {
    return new Promise((resolve, reject) => {
      const exportRoot = new THREE.Group();
      exportRoot.add(this.partsGroup.clone(true), this.cadGroup.clone(true));
      const exporter = new GLTFExporter();
      exporter.parse(
        exportRoot,
        (result) => {
          if (result instanceof ArrayBuffer) {
            resolve(new Blob([result], { type: "model/gltf-binary" }));
          } else {
            const json = JSON.stringify(result);
            resolve(new Blob([json], { type: "model/gltf+json" }));
          }
        },
        (err) => reject(err instanceof Error ? err : new Error("GLB export failed")),
        { binary: true }
      );
    });
  }

  public exportStl(): Blob {
    const exportRoot = new THREE.Group();
    exportRoot.add(this.partsGroup.clone(true), this.cadGroup.clone(true));
    const exporter = new STLExporter();
    const buf = exporter.parse(exportRoot, { binary: true });
    const bytes = new Uint8Array(buf.buffer, buf.byteOffset, buf.byteLength);
    return new Blob([bytes as BlobPart], { type: "model/stl" });
  }

  public getObjectCounts(): { parts: number; rings: number; particles: number; total: number } {
    const parts =
      this.partsMap.size +
      this.lathesList.length +
      this.tubesList.length +
      this.arraysList.length +
      this.groupsList.length;
    const rings = this.ringsMap.size;
    const particles = this.particlesMap.size;
    return { parts, rings, particles, total: parts + rings + particles };
  }

  private handleResize(): void {
    const width = Math.max(1, this.container.clientWidth);
    const height = Math.max(1, this.container.clientHeight);
    const wasPortrait = (this.camera.aspect || 1) < 1;
    const nextAspect = width / height;
    const isPortrait = nextAspect < 1;
    this.camera.aspect = nextAspect;
    this.camera.updateProjectionMatrix();
    if (wasPortrait !== isPortrait) {
      const targetDist = this.getEffectiveCameraDist();
      const offset = this.camera.position.clone().sub(this.controls.target);
      if (offset.lengthSq() > 0.001) {
        this.camera.position
          .copy(this.controls.target)
          .add(offset.normalize().multiplyScalar(targetDist));
      }
      this.targetCameraPos = null;
      this.targetOrbitCenter = null;
    }
    this.renderer.setSize(width, height);
    if (this.composer) {
      this.composer.setSize(width, height);
    }
    if (this.bloomPass) {
      this.bloomPass.resolution.set(width, height);
    }
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) return;
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private startLoop(): void {
    const tick = () => {
      if (this.disposed) return;
      const now = performance.now();
      const dt = Math.min(0.05, Math.max(0.001, (now - this.lastFrameTime) / 1000));
      this.lastFrameTime = now;
      this.elapsed += dt;

      this.updateScene(dt);

      if (this.isSoftwareGl || !this.composer) {
        this.renderer.render(this.scene, this.camera);
      } else {
        this.composer.render();
      }

      if (this.isSoftwareGl) {
        this.afterDraw(tick);
      } else {
        this.frameId = requestAnimationFrame(tick);
      }
    };
    tick();
  }

  private updateScene(dt: number): void {
    // Smoothly damp global explode factor
    this.explodeCurrent = THREE.MathUtils.damp(
      this.explodeCurrent,
      this.explodeTarget,
      7.5,
      dt
    );

    // Track FPS gently (~1Hz) to avoid React re-render overhead
    this.fpsFrames += 1;
    const nowMs = performance.now();
    if (nowMs - this.fpsLastEmit >= 1000) {
      const fps = Math.round((this.fpsFrames * 1000) / Math.max(1, nowMs - this.fpsLastEmit));
      this.fpsFrames = 0;
      this.fpsLastEmit = nowMs;
      this.callbacks.onFpsUpdate?.(fps);
    }

    // Smoothly lerp chamber theme color according to active UI theme
    this.currentThemeColor.lerp(this.targetThemeColor, 1 - Math.exp(-4 * dt));
    if (this.activeTheme === "light") {
      this.floorGridMat.color.set("#0891b2");
      this.projectorGlowMat.color.set("#0891b2");
      this.projectorRingMat.color.set("#0891b2");
      this.rimLightA.color.set("#0891b2");
    } else if (this.activeTheme === "blueprint") {
      this.floorGridMat.color.set("#22d3ee");
      this.projectorGlowMat.color.set("#22d3ee");
      this.projectorRingMat.color.set("#67e8f9");
      this.rimLightA.color.set("#22d3ee");
    } else if (this.activeTheme === "gold") {
      _colorA.set("#f59e0b").lerp(this.currentThemeColor, 0.28);
      this.floorGridMat.color.copy(_colorA);
      this.projectorGlowMat.color.copy(_colorA);
      this.projectorRingMat.color.copy(_colorA);
      this.rimLightA.color.copy(_colorA);
    } else {
      this.floorGridMat.color.copy(this.currentThemeColor);
      this.projectorGlowMat.color.copy(this.currentThemeColor);
      this.projectorRingMat.color.copy(this.currentThemeColor);
      this.rimLightA.color.copy(this.currentThemeColor);
    }

    // Smooth scripted camera reset glide
    if (this.targetCameraPos && this.targetOrbitCenter) {
      const k = 1 - Math.exp(-5.5 * dt);
      this.camera.position.lerp(this.targetCameraPos, k);
      this.controls.target.lerp(this.targetOrbitCenter, k);
      if (this.camera.position.distanceTo(this.targetCameraPos) < 0.04) {
        this.targetCameraPos = null;
        this.targetOrbitCenter = null;
      }
    }

    this.controls.update();

    // Animate HoloParts
    for (const part of this.partsMap.values()) {
      // Smooth holographic materialization spring
      part.spawnProgress = Math.min(1, part.spawnProgress + dt * 2.4);
      const easeOut = 1 - Math.pow(1 - part.spawnProgress, 3);
      const overshoot =
        part.spawnProgress < 1
          ? easeOut + Math.sin(part.spawnProgress * Math.PI) * 0.06
          : 1;

      // Target position = assembled position + damped explode vector + subtle spawn drop
      const spawnLift = (1 - easeOut) * 0.9;
      _vec3A
        .copy(part.basePos)
        .addScaledVector(part.explodeVec, this.explodeCurrent);
      _vec3A.y += spawnLift;

      // Float animation
      if (part.data.anim === "float") {
        _vec3A.y += Math.sin(this.elapsed * 2.2 * this.speedMultiplier + part.basePos.x) * 0.16;
      }

      part.group.position.lerp(_vec3A, 1 - Math.exp(-10 * dt));

      // Scale + pulse animation
      let pulseFactor = 1;
      if (part.data.anim === "pulse") {
        pulseFactor =
          1 + Math.sin(this.elapsed * 3.8 * this.speedMultiplier) * 0.055;
      }
      const finalScale = Math.max(0.001, overshoot * pulseFactor);
      part.group.scale.set(
        part.baseScale.x * finalScale,
        part.baseScale.y * finalScale,
        part.baseScale.z * finalScale
      );

      // Rotation animations
      part.spinOffset += dt * 1.45 * this.speedMultiplier;
      part.group.rotation.set(
        part.baseRot.x + (part.data.anim === "spinX" ? part.spinOffset : 0),
        part.baseRot.y + (part.data.anim === "spinY" ? part.spinOffset : 0),
        part.baseRot.z + (part.data.anim === "spinZ" ? part.spinOffset : 0)
      );

      // Hover & selection highlight feedback
      const isSelected = this.selectedPartId === part.id;
      const isHovered = this.hoveredPartId === part.id;
      const edgeMat = part.edges.material as THREE.LineBasicMaterial;
      const isLight = this.activeTheme === "light";
      if (part.spawnProgress < 0.95) {
        edgeMat.opacity = isLight ? 0.75 : 0.9;
      } else if (isSelected || isHovered) {
        edgeMat.opacity = 0.95;
      } else {
        edgeMat.opacity = this.wireframeMode
          ? 0.85
          : part.data.material === "metallic"
          ? isLight ? 0.26 : 0.28
          : isLight ? 0.44 : 0.52;
      }

      if (isSelected) {
        part.selectShell.visible = true;
        const pulse = 1.07 + Math.sin(this.elapsed * 6.5) * 0.025;
        part.selectShell.scale.setScalar(pulse);
        const selMat = part.selectShell.material as THREE.LineBasicMaterial;
        selMat.color.copy(this.currentThemeColor).lerp(_colorA.set("#ffffff"), 0.55);
        selMat.opacity = 0.65 + Math.sin(this.elapsed * 6.5) * 0.3;
      }

      // Update explode trace vector line
      const traceMat = part.traceLine.material as THREE.LineBasicMaterial;
      const isVisible = !this.hiddenPartIds.has(part.id);
      part.group.visible = isVisible;
      const hasExplode =
        isVisible && part.explodeVec.lengthSq() > 0.01 && this.explodeCurrent > 0.03;
      part.traceLine.visible = hasExplode;
      if (hasExplode) {
        traceMat.opacity = Math.min(0.45, this.explodeCurrent * 0.45);
        const posAttr = part.traceLine.geometry.getAttribute("position") as THREE.BufferAttribute;
        posAttr.setXYZ(0, part.basePos.x, part.basePos.y, part.basePos.z);
        posAttr.setXYZ(
          1,
          part.group.position.x,
          part.group.position.y,
          part.group.position.z
        );
        posAttr.needsUpdate = true;
      }
    }

    // Animate HoloRings
    for (const ring of this.ringsMap.values()) {
      ring.spawnProgress = Math.min(1, ring.spawnProgress + dt * 2.0);
      const ease = 1 - Math.pow(1 - ring.spawnProgress, 3);
      ring.group.scale.setScalar(Math.max(0.001, ease));
      ring.mesh.rotation.z += dt * ring.data.speed * this.speedMultiplier;
      ring.outerHalo.rotation.z -= dt * ring.data.speed * 0.5 * this.speedMultiplier;
    }

    // Animate HoloParticles
    for (const pt of this.particlesMap.values()) {
      pt.spawnProgress = Math.min(1, pt.spawnProgress + dt * 1.6);
      const mat = pt.points.material as THREE.PointsMaterial;
      mat.opacity = (this.activeTheme === "light" ? 0.52 : 0.78) * pt.spawnProgress;

      const posAttr = pt.points.geometry.getAttribute("position") as THREE.BufferAttribute;
      const arr = posAttr.array as Float32Array;
      const count = pt.data.count;
      const spd = pt.data.speed * this.speedMultiplier;

      if (pt.data.mode === "stars") {
        pt.points.rotation.y += dt * 0.08 * spd;
      } else if (pt.data.mode === "orbit") {
        for (let i = 0; i < count; i++) {
          const r = pt.baseRadii[i];
          const a = pt.baseAngles[i] + this.elapsed * spd * (1.3 / Math.sqrt(r));
          arr[i * 3] = Math.cos(a) * r;
          arr[i * 3 + 1] = pt.baseHeights[i] + Math.sin(this.elapsed * 1.4 + pt.phases[i] * 6.28) * 0.08;
          arr[i * 3 + 2] = Math.sin(a) * r;
        }
        posAttr.needsUpdate = true;
      } else if (pt.data.mode === "vortex") {
        for (let i = 0; i < count; i++) {
          const a = pt.baseAngles[i] + this.elapsed * spd * 1.15;
          const swirl = Math.sin(this.elapsed * 2.2 + pt.phases[i] * 6.28) * 0.22;
          const r = pt.baseRadii[i] + swirl;
          arr[i * 3] = Math.cos(a) * r;
          arr[i * 3 + 1] = pt.baseHeights[i] * Math.cos(this.elapsed * 0.8 + pt.phases[i] * 4);
          arr[i * 3 + 2] = Math.sin(a) * r;
        }
        posAttr.needsUpdate = true;
      } else if (pt.data.mode === "exhaust") {
        for (let i = 0; i < count; i++) {
          const p = (pt.phases[i] + this.elapsed * 0.55 * spd) % 1;
          const spread = pt.baseRadii[i] * (0.28 + p * 0.95);
          const a = pt.baseAngles[i] + p * 3.2;
          arr[i * 3] = 2.65 + p * 5.2;
          arr[i * 3 + 1] = Math.cos(a) * spread;
          arr[i * 3 + 2] = Math.sin(a) * spread;
        }
        posAttr.needsUpdate = true;
      } else if (pt.data.mode === "spark") {
        for (let i = 0; i < count; i++) {
          const cycle = (pt.phases[i] + this.elapsed * 0.35 * spd) % 1;
          const r = pt.baseRadii[i] * (0.5 + cycle * 0.75);
          const a = pt.baseAngles[i] + this.elapsed * 0.45 * spd;
          arr[i * 3] = Math.cos(a) * r;
          arr[i * 3 + 1] = pt.baseHeights[i] + Math.sin(cycle * Math.PI) * 0.65;
          arr[i * 3 + 2] = Math.sin(a) * r;
        }
        posAttr.needsUpdate = true;
      }
    }

    // Animate HoloLathes
    for (const l of this.lathesList) {
      if (this.isDraggingGizmo && this.transformControls.object === l.group) continue;
      _vec3A.copy(l.basePos).addScaledVector(l.explodeVec, this.explodeCurrent);
      l.group.position.lerp(_vec3A, 1 - Math.exp(-10 * dt));
      l.spinOffset += dt * 1.45 * this.speedMultiplier;
      l.group.rotation.set(
        l.baseRot.x + (l.data.anim === "spinX" ? l.spinOffset : 0),
        l.baseRot.y + (l.data.anim === "spinY" ? l.spinOffset : 0),
        l.baseRot.z + (l.data.anim === "spinZ" ? l.spinOffset : 0)
      );
    }

    // Animate HoloTubes (with flowing pulse beads)
    for (const t of this.tubesList) {
      _vec3A.copy(t.explodeVec).multiplyScalar(this.explodeCurrent);
      t.group.position.lerp(_vec3A, 1 - Math.exp(-10 * dt));
      if (t.pulses.length > 0 && t.data.flowSpeed > 0) {
        t.pulses.forEach((pm, i) => {
          const u = (this.elapsed * 0.28 * t.data.flowSpeed * this.speedMultiplier + i / t.pulses.length) % 1;
          t.curve.getPointAt(u, pm.position);
        });
      }
    }

    // Animate HoloArrays (radial/linear/grid explode outward)
    for (const a of this.arraysList) {
      a.spinOffset += dt * 1.45 * this.speedMultiplier;
      a.group.rotation.set(
        a.data.axis === "x" && a.data.anim === "spinX" ? a.spinOffset : 0,
        a.data.axis === "y" && a.data.anim === "spinY" ? a.spinOffset : 0,
        a.data.axis === "z" && a.data.anim === "spinZ" ? a.spinOffset : 0
      );
      for (const inst of a.instances) {
        _vec3A.copy(inst.basePos).addScaledVector(inst.explodeDir, this.explodeCurrent * a.data.explodeDist);
        inst.mesh.position.lerp(_vec3A, 1 - Math.exp(-10 * dt));
      }
    }

    // Animate HoloGroups (cohesive sub-assemblies)
    for (const g of this.groupsList) {
      if (this.isDraggingGizmo && this.transformControls.object === g.group) continue;
      _vec3A.copy(g.basePos).addScaledVector(g.explodeVec, this.explodeCurrent);
      g.group.position.lerp(_vec3A, 1 - Math.exp(-10 * dt));
      g.spinOffset += dt * 1.2 * this.speedMultiplier;
      g.group.rotation.set(
        g.baseRot.x + (g.data.anim === "spinX" ? g.spinOffset : 0),
        g.baseRot.y + (g.data.anim === "spinY" ? g.spinOffset : 0),
        g.baseRot.z + (g.data.anim === "spinZ" ? g.spinOffset : 0)
      );
      for (const ct of g.childTubes) {
        ct.pulses.forEach((pm, i) => {
          const u = (this.elapsed * 0.28 * ct.flowSpeed * this.speedMultiplier + i / ct.pulses.length) % 1;
          ct.curve.getPointAt(u, pm.position);
        });
      }
    }

    // Animate HoloBeams tracking dynamic world positions (even during Explode View)
    for (const b of this.beamsList) {
      const entA = this.objectIndex.get(b.data.fromId);
      const entB = this.objectIndex.get(b.data.toId);
      if (!entA || !entB) {
        b.line.visible = false;
        if (b.pulseDot) b.pulseDot.visible = false;
        continue;
      }
      entA.obj.getWorldPosition(_vec3A);
      entB.obj.getWorldPosition(_vec3B);
      const midX = (_vec3A.x + _vec3B.x) * 0.5;
      const midY = (_vec3A.y + _vec3B.y) * 0.5 + (b.data.style === "arc" ? 0.85 : 0);
      const midZ = (_vec3A.z + _vec3B.z) * 0.5;
      const posAttr = b.line.geometry.getAttribute("position") as THREE.BufferAttribute;
      posAttr.setXYZ(0, _vec3A.x, _vec3A.y, _vec3A.z);
      posAttr.setXYZ(1, midX, midY, midZ);
      posAttr.setXYZ(2, _vec3B.x, _vec3B.y, _vec3B.z);
      posAttr.needsUpdate = true;
      b.line.visible = true;
      if (b.data.style !== "laser") {
        b.line.computeLineDistances();
      }
      if (b.pulseDot) {
        const u = (this.elapsed * 0.85 * Math.max(0.2, this.speedMultiplier)) % 1;
        const inv = 1 - u;
        b.pulseDot.position.set(
          inv * inv * _vec3A.x + 2 * inv * u * midX + u * u * _vec3B.x,
          inv * inv * _vec3A.y + 2 * inv * u * midY + u * u * _vec3B.y,
          inv * inv * _vec3A.z + 2 * inv * u * midZ + u * u * _vec3B.z
        );
        b.pulseDot.visible = true;
      }
    }

    // Keep measure readout live during orbit / explode
    if (this.measureIds[0] && this.measureIds[1]) {
      this.updateMeasureVisuals();
    }

    // Update live 2D projection for laser connector line if a part is selected
    if (this.selectedPartId) {
      const selected = this.partsMap.get(this.selectedPartId);
      if (selected) {
        const proj = this.projectObjectToScreen(selected.group);
        this.callbacks.onProjectionUpdate(proj);
      }
    }
  }

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    this.resizeObserver.disconnect();

    const canvas = this.renderer.domElement;
    canvas.removeEventListener("pointerdown", this.onPointerDown);
    canvas.removeEventListener("pointerup", this.onPointerUp);
    canvas.removeEventListener("pointermove", this.onPointerMove);
    canvas.removeEventListener("webglcontextlost", this.onContextLost);
    canvas.removeEventListener("webglcontextrestored", this.onContextRestored);

    this.clearScene();
    this.cutawayFrame.geometry.dispose();
    (this.cutawayFrame.material as THREE.Material).dispose();
    this.measureLine.geometry.dispose();
    (this.measureLine.material as THREE.Material).dispose();
    this.measureDotA.geometry.dispose();
    (this.measureDotA.material as THREE.Material).dispose();
    this.transformControls.dispose();
    this.floorGridMesh.geometry.dispose();
    this.floorGridMat.map?.dispose();
    this.floorGridMat.dispose();
    this.projectorGlowMesh.geometry.dispose();
    this.projectorGlowMat.map?.dispose();
    this.projectorGlowMat.dispose();
    this.projectorRingMesh.geometry.dispose();
    this.projectorRingMat.dispose();
    this.particleSprite.dispose();
    this.controls.dispose();
    this.renderer.dispose();
    if (canvas.parentElement === this.container) {
      this.container.removeChild(canvas);
    }
  }
}

// Keep unused scratch vector referenced cleanly for TS strictness
void _vec3B;
