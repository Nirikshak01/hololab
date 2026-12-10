import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import type {
  ControlParam,
  HoloCalloutData,
  HoloPartData,
  HoloParticlesData,
  HoloRingData,
  HoloSceneState,
  PartMaterial,
  PartShape,
} from "./library";
import type { HoloThemeId } from "./llmClient";

export interface SelectedPartProjection {
  part: HoloPartData;
  callout: HoloCalloutData | null;
  screenX: number;
  screenY: number;
  visible: boolean;
}

export interface HoloEngineCallbacks {
  onSelectPart: (selection: SelectedPartProjection | null) => void;
  onHoverPart?: (part: HoloPartData | null) => void;
  onProjectionUpdate: (projection: { x: number; y: number; visible: boolean } | null) => void;
  onContextLost?: (lost: boolean) => void;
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
  switch (shape) {
    case "box":
      return new THREE.BoxGeometry(1, 1, 1, 2, 2, 2);
    case "sphere":
      return new THREE.SphereGeometry(0.5, 32, 24);
    case "cylinder":
      return new THREE.CylinderGeometry(0.5, 0.5, 1, 32, 1);
    case "cone":
      return new THREE.ConeGeometry(0.5, 1, 32, 1);
    case "torus":
      return new THREE.TorusGeometry(0.5, 0.105, 24, 64);
    case "octahedron":
      return new THREE.OctahedronGeometry(0.55, 0);
    case "icosahedron":
      return new THREE.IcosahedronGeometry(0.55, 1);
    case "capsule":
      return new THREE.CapsuleGeometry(0.35, 0.55, 12, 24);
    default:
      return new THREE.BoxGeometry(1, 1, 1);
  }
}

function createMaterialForMode(
  mode: PartMaterial,
  hexColor: string,
  isLight: boolean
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
      });
    case "wireframe":
      return new THREE.MeshBasicMaterial({
        color: isLight ? color.clone().multiplyScalar(0.62) : color,
        wireframe: true,
        transparent: true,
        opacity: isLight ? 0.46 : 0.56,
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
  private ringsGroup = new THREE.Group();
  private particlesGroup = new THREE.Group();
  private traceGroup = new THREE.Group();

  private floorGridMesh: THREE.Mesh;
  private floorGridMat: THREE.MeshBasicMaterial;
  private projectorGlowMat: THREE.MeshBasicMaterial;
  private projectorRingMat: THREE.MeshBasicMaterial;
  private hemiLight: THREE.HemisphereLight;
  private keyLight: THREE.DirectionalLight;
  private rimLightA: THREE.PointLight;
  private rimLightB: THREE.PointLight;
  private particleSprite: THREE.CanvasTexture;
  private activeTheme: HoloThemeId = "neon";

  private partsMap = new Map<string, ManagedPart>();
  private ringsMap = new Map<string, ManagedRing>();
  private particlesMap = new Map<string, ManagedParticles>();
  private calloutsMap = new Map<string, HoloCalloutData>();

  private targetThemeColor = new THREE.Color("#00f0ff");
  private currentThemeColor = new THREE.Color("#00f0ff");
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
    this.camera.position.set(7.2, 4.4, 8.8);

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
    const projectorGlow = new THREE.Mesh(
      new THREE.PlaneGeometry(8.5, 8.5),
      this.projectorGlowMat
    );
    projectorGlow.rotation.x = -Math.PI / 2;
    projectorGlow.position.y = -3.23;
    this.scene.add(projectorGlow);

    this.projectorRingMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color("#00f0ff"),
      transparent: true,
      opacity: 0.55,
      blending: THREE.AdditiveBlending,
    });
    const projectorRing = new THREE.Mesh(
      new THREE.RingGeometry(2.6, 2.7, 72),
      this.projectorRingMat
    );
    projectorRing.rotation.x = -Math.PI / 2;
    projectorRing.position.y = -3.21;
    this.scene.add(projectorRing);

    this.particleSprite = createParticleSpriteTexture();

    this.rootAssembly.add(
      this.partsGroup,
      this.ringsGroup,
      this.particlesGroup,
      this.traceGroup
    );
    this.scene.add(this.rootAssembly);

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

  private getIntersectedPartId(): string | null {
    const meshes: THREE.Object3D[] = [];
    for (const managed of this.partsMap.values()) {
      meshes.push(managed.mesh);
    }
    if (meshes.length === 0) return null;
    this.raycaster.setFromCamera(this.pointerNdc, this.camera);
    const hits = this.raycaster.intersectObjects(meshes, false);
    if (hits.length === 0) return null;
    const id = hits[0].object.userData.partId as string | undefined;
    return id ?? null;
  }

  private onPointerDown = (e: PointerEvent): void => {
    this.pointerDownPos.set(e.clientX, e.clientY);
  };

  private onPointerUp = (e: PointerEvent): void => {
    const moved = Math.hypot(
      e.clientX - this.pointerDownPos.x,
      e.clientY - this.pointerDownPos.y
    );
    if (moved > 6) return; // Was an orbit drag, not a click
    this.updatePointerNdc(e);
    const hitId = this.getIntersectedPartId();
    this.selectPartById(hitId);
  };

  private onPointerMove = (e: PointerEvent): void => {
    const now = performance.now();
    if (now - this.lastHoverRaycast < 45) return;
    this.lastHoverRaycast = now;

    this.updatePointerNdc(e);
    const hitId = this.getIntersectedPartId();
    if (hitId !== this.hoveredPartId) {
      this.hoveredPartId = hitId;
      this.renderer.domElement.style.cursor = hitId ? "pointer" : "grab";
      const managed = hitId ? this.partsMap.get(hitId) : undefined;
      this.callbacks.onHoverPart?.(managed ? managed.data : null);
    }
  };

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

  public clearScene(): void {
    for (const part of this.partsMap.values()) {
      this.disposeManagedPart(part);
    }
    this.partsMap.clear();

    for (const ring of this.ringsMap.values()) {
      this.disposeManagedRing(ring);
    }
    this.ringsMap.clear();

    for (const pt of this.particlesMap.values()) {
      this.disposeManagedParticles(pt);
    }
    this.particlesMap.clear();

    this.calloutsMap.clear();
    this.selectedPartId = null;
    this.hoveredPartId = null;
    this.callbacks.onSelectPart(null);
    this.callbacks.onProjectionUpdate(null);
  }

  public reconcile(state: HoloSceneState, resetCameraOnNewScene = false): void {
    this.targetThemeColor.set(state.themeColor || "#00f0ff");
    if (resetCameraOnNewScene || Math.abs(state.cameraDist - this.defaultCameraDist) > 0.25) {
      this.defaultCameraDist = state.cameraDist;
      if (resetCameraOnNewScene) {
        this.resetCamera();
      }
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

  private createManagedPart(data: HoloPartData, signature: string): ManagedPart {
    const group = new THREE.Group();
    group.position.set(data.x, data.y + 0.9, data.z);
    group.rotation.set(data.rx, data.ry, data.rz);
    group.scale.set(0.01, 0.01, 0.01);

    const isLight = this.activeTheme === "light";
    const geom = createGeometryForShape(data.shape);
    const baseMaterial = createMaterialForMode(data.material, data.color, isLight);
    const xrayMaterial = new THREE.MeshBasicMaterial({
      color: new THREE.Color(
        isLight ? "#1d4ed8" : this.activeTheme === "gold" ? "#f59e0b" : "#22d3ee"
      ),
      wireframe: true,
      transparent: true,
      opacity: isLight ? 0.34 : 0.28,
      depthWrite: false,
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
    const isGold = theme === "gold";

    if (isLight) {
      this.scene.background = new THREE.Color("#eef3f9");
      this.scene.fog = new THREE.FogExp2(0xeef3f9, 0.012);
      this.renderer.toneMappingExposure = 0.96;
      this.hemiLight.color.setHex(0xffffff);
      this.hemiLight.groundColor.setHex(0xcbd5e1);
      this.hemiLight.intensity = 1.2;
      this.keyLight.intensity = 1.75;
      this.rimLightA.intensity = 1.25;
      this.rimLightB.color.setHex(0x2563eb);
      this.rimLightB.intensity = 1.0;

      this.floorGridMat.blending = THREE.NormalBlending;
      this.floorGridMat.color.set("#1d4ed8");
      this.floorGridMat.opacity = 0.26;
      this.floorGridMat.needsUpdate = true;

      this.projectorGlowMat.blending = THREE.NormalBlending;
      this.projectorGlowMat.color.set("#3b82f6");
      this.projectorGlowMat.opacity = 0.12;
      this.projectorGlowMat.needsUpdate = true;

      this.projectorRingMat.blending = THREE.NormalBlending;
      this.projectorRingMat.color.set("#2563eb");
      this.projectorRingMat.opacity = 0.38;
      this.projectorRingMat.needsUpdate = true;
    } else if (isGold) {
      this.scene.background = new THREE.Color("#090705");
      this.scene.fog = new THREE.FogExp2(0x090705, 0.021);
      this.renderer.toneMappingExposure = 1.06;
      this.hemiLight.color.setHex(0xfde68a);
      this.hemiLight.groundColor.setHex(0x1c1208);
      this.hemiLight.intensity = 0.85;
      this.keyLight.intensity = 1.55;
      this.rimLightA.intensity = 2.6;
      this.rimLightB.color.setHex(0xf59e0b);
      this.rimLightB.intensity = 2.0;

      this.floorGridMat.blending = THREE.AdditiveBlending;
      this.floorGridMat.opacity = 0.4;
      this.floorGridMat.needsUpdate = true;

      this.projectorGlowMat.blending = THREE.AdditiveBlending;
      this.projectorGlowMat.opacity = 0.28;
      this.projectorGlowMat.needsUpdate = true;

      this.projectorRingMat.blending = THREE.AdditiveBlending;
      this.projectorRingMat.opacity = 0.5;
      this.projectorRingMat.needsUpdate = true;
    } else {
      // neon default
      this.scene.background = new THREE.Color("#030712");
      this.scene.fog = new THREE.FogExp2(0x030712, 0.022);
      this.renderer.toneMappingExposure = 1.05;
      this.hemiLight.color.setHex(0x7dd3fc);
      this.hemiLight.groundColor.setHex(0x0b1120);
      this.hemiLight.intensity = 0.78;
      this.keyLight.intensity = 1.5;
      this.rimLightA.intensity = 2.6;
      this.rimLightB.color.setHex(0x38bdf8);
      this.rimLightB.intensity = 2.0;

      this.floorGridMat.blending = THREE.AdditiveBlending;
      this.floorGridMat.opacity = 0.38;
      this.floorGridMat.needsUpdate = true;

      this.projectorGlowMat.blending = THREE.AdditiveBlending;
      this.projectorGlowMat.opacity = 0.28;
      this.projectorGlowMat.needsUpdate = true;

      this.projectorRingMat.blending = THREE.AdditiveBlending;
      this.projectorRingMat.opacity = 0.48;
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

  public resetCamera(): void {
    const d = this.defaultCameraDist;
    this.targetCameraPos = new THREE.Vector3(d * 0.66, d * 0.36, d * 0.72);
    this.targetOrbitCenter = new THREE.Vector3(0, 0, 0);
  }

  public getObjectCounts(): { parts: number; rings: number; particles: number; total: number } {
    const parts = this.partsMap.size;
    const rings = this.ringsMap.size;
    const particles = this.particlesMap.size;
    return { parts, rings, particles, total: parts + rings + particles };
  }

  private handleResize(): void {
    const width = Math.max(1, this.container.clientWidth);
    const height = Math.max(1, this.container.clientHeight);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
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

    // Smoothly lerp chamber theme color according to active UI theme
    this.currentThemeColor.lerp(this.targetThemeColor, 1 - Math.exp(-4 * dt));
    if (this.activeTheme === "light") {
      this.floorGridMat.color.set("#1d4ed8");
      this.projectorGlowMat.color.set("#3b82f6");
      this.projectorRingMat.color.set("#2563eb");
      this.rimLightA.color.set("#2563eb");
    } else if (this.activeTheme === "gold") {
      _colorA.set("#f59e0b").lerp(this.currentThemeColor, 0.3);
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
      const hasExplode = part.explodeVec.lengthSq() > 0.01 && this.explodeCurrent > 0.03;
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
    this.floorGridMesh.geometry.dispose();
    this.floorGridMat.map?.dispose();
    this.floorGridMat.dispose();
    this.projectorGlowMat.map?.dispose();
    this.projectorGlowMat.dispose();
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
