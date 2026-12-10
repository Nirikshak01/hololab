import {
  createLibrary,
  createParser,
  createStreamingParser,
  defineComponent,
  isElementNode,
  type ElementNode,
  type ParseResult,
  type Parser,
  type StreamParser,
} from "@openuidev/lang-core";
import { z } from "zod";

export const PART_SHAPES = [
  "box",
  "sphere",
  "cylinder",
  "cone",
  "torus",
  "octahedron",
  "icosahedron",
  "capsule",
] as const;

export const PART_MATERIALS = [
  "hologram",
  "metallic",
  "glass",
  "neon",
  "wireframe",
] as const;

export const PART_ANIMS = [
  "none",
  "spinX",
  "spinY",
  "spinZ",
  "pulse",
  "float",
] as const;

export const PARTICLE_MODES = [
  "stars",
  "vortex",
  "exhaust",
  "spark",
  "orbit",
] as const;

export const CONTROL_PARAMS = [
  "explode",
  "speed",
  "wireframe",
  "bloom",
  "autoRotate",
] as const;

export type PartShape = (typeof PART_SHAPES)[number];
export type PartMaterial = (typeof PART_MATERIALS)[number];
export type PartAnim = (typeof PART_ANIMS)[number];
export type ParticleMode = (typeof PARTICLE_MODES)[number];
export type ControlParam = (typeof CONTROL_PARAMS)[number];

export const HoloPartSchema = z.object({
  id: z.string(),
  label: z.string(),
  shape: z.enum(PART_SHAPES),
  color: z.string(),
  x: z.number(),
  y: z.number(),
  z: z.number(),
  rx: z.number(),
  ry: z.number(),
  rz: z.number(),
  sx: z.number(),
  sy: z.number(),
  sz: z.number(),
  material: z.enum(PART_MATERIALS),
  anim: z.enum(PART_ANIMS),
  explodeX: z.number(),
  explodeY: z.number(),
  explodeZ: z.number(),
});

export const HoloRingSchema = z.object({
  id: z.string(),
  radius: z.number(),
  tube: z.number(),
  color: z.string(),
  tiltX: z.number(),
  tiltZ: z.number(),
  speed: z.number(),
  y: z.number(),
});

export const HoloParticlesSchema = z.object({
  id: z.string(),
  mode: z.enum(PARTICLE_MODES),
  color: z.string(),
  count: z.number(),
  radius: z.number(),
  speed: z.number(),
});

export const HoloControlSchema = z.object({
  id: z.string(),
  label: z.string(),
  param: z.enum(CONTROL_PARAMS),
  min: z.number(),
  max: z.number(),
  value: z.number(),
  unit: z.string(),
});

export const HoloCalloutSchema = z.object({
  targetId: z.string(),
  title: z.string(),
  detail: z.string(),
});

export const HoloPartComponent = defineComponent({
  name: "HoloPart",
  props: HoloPartSchema,
  description:
    "Renders a 3D mesh part positioned at (x,y,z), rotated by radians (rx,ry,rz), scaled by (sx,sy,sz), with holographic/PBR material, live animation, and explode vector (explodeX, explodeY, explodeZ).",
  component: () => null,
});

export const HoloRingComponent = defineComponent({
  name: "HoloRing",
  props: HoloRingSchema,
  description:
    "Renders a glowing orbital or gyroscope energy ring with radius, tube thickness, hex color, tilt angles in radians (tiltX, tiltZ), rotation speed, and vertical y offset.",
  component: () => null,
});

export const HoloParticlesComponent = defineComponent({
  name: "HoloParticles",
  props: HoloParticlesSchema,
  description:
    "Renders a real-time 3D THREE.Points particle system in one of 5 spatial physics modes: stars, vortex, exhaust, spark, or orbit.",
  component: () => null,
});

export const HoloControlComponent = defineComponent({
  name: "HoloControl",
  props: HoloControlSchema,
  description:
    "Dynamically mounts a live HUD slider in the bottom holographic dock bound to a scene parameter: explode, speed, wireframe, bloom, or autoRotate.",
  component: () => null,
});

export const HoloCalloutComponent = defineComponent({
  name: "HoloCallout",
  props: HoloCalloutSchema,
  description:
    "Attaches an interactive engineering inspection card to a HoloPart matching targetId, displayed with a laser connector line when clicked in 3D.",
  component: () => null,
});

export const HoloSceneSchema = z.object({
  title: z.string(),
  subtitle: z.string(),
  themeColor: z.string(),
  cameraDist: z.number(),
  parts: z.array(HoloPartComponent.ref),
  rings: z.array(HoloRingComponent.ref).optional(),
  particles: z.array(HoloParticlesComponent.ref).optional(),
  controls: z.array(HoloControlComponent.ref).optional(),
  callouts: z.array(HoloCalloutComponent.ref).optional(),
});

export const HoloSceneComponent = defineComponent({
  name: "HoloScene",
  props: HoloSceneSchema,
  description:
    "Root 3D holographic chamber container that sets title, subtitle, primary glow themeColor (hex), cameraDist, and mounts parts, rings, particles, HUD controls, and clickable callouts.",
  component: () => null,
});

export const holoLibrary = createLibrary({
  id: "openui-hololab-3d",
  root: "HoloScene",
  components: [
    HoloSceneComponent,
    HoloPartComponent,
    HoloRingComponent,
    HoloParticlesComponent,
    HoloControlComponent,
    HoloCalloutComponent,
  ],
  componentGroups: [
    {
      name: "3D Scene Root",
      components: ["HoloScene"],
      notes: [
        "Always start with `root = HoloScene(...)` on line 1 using forward references to parts, rings, particles, controls, and callouts so 3D geometry materializes progressively as each line streams.",
      ],
    },
    {
      name: "3D Geometry & Effects",
      components: ["HoloPart", "HoloRing", "HoloParticles"],
      notes: [
        "Compose recognizable 3D assemblies out of 14 to 24 interlocking HoloPart meshes positioned cohesively around origin (0, 0, 0).",
        "Use radians for rotations (e.g. 1.57 for 90 degrees). Give every HoloPart meaningful explodeX/explodeY/explodeZ vectors pointing outward from the assembly center.",
      ],
    },
    {
      name: "Interactive HUD & Inspection",
      components: ["HoloControl", "HoloCallout"],
      notes: [
        "Include 4 to 5 HoloControl sliders (explode, speed, bloom, wireframe, autoRotate) and 5 to 8 HoloCallout entries linked to key HoloPart IDs.",
      ],
    },
  ],
});

export const holoLibraryJSONSchema = holoLibrary.toJSONSchema();

export function createHoloParser(): Parser {
  return createParser(holoLibraryJSONSchema, "HoloScene");
}

export function createHoloStreamingParser(): StreamParser {
  return createStreamingParser(holoLibraryJSONSchema, "HoloScene");
}

export interface HoloPartData {
  id: string;
  label: string;
  shape: PartShape;
  color: string;
  x: number;
  y: number;
  z: number;
  rx: number;
  ry: number;
  rz: number;
  sx: number;
  sy: number;
  sz: number;
  material: PartMaterial;
  anim: PartAnim;
  explodeX: number;
  explodeY: number;
  explodeZ: number;
}

export interface HoloRingData {
  id: string;
  radius: number;
  tube: number;
  color: string;
  tiltX: number;
  tiltZ: number;
  speed: number;
  y: number;
}

export interface HoloParticlesData {
  id: string;
  mode: ParticleMode;
  color: string;
  count: number;
  radius: number;
  speed: number;
}

export interface HoloControlData {
  id: string;
  label: string;
  param: ControlParam;
  min: number;
  max: number;
  value: number;
  unit: string;
}

export interface HoloCalloutData {
  targetId: string;
  title: string;
  detail: string;
}

export interface HoloSceneState {
  title: string;
  subtitle: string;
  themeColor: string;
  cameraDist: number;
  parts: HoloPartData[];
  rings: HoloRingData[];
  particles: HoloParticlesData[];
  controls: HoloControlData[];
  callouts: HoloCalloutData[];
}

function asNum(value: unknown, fallback: number): number {
  return typeof value === "number" && Number.isFinite(value) ? value : fallback;
}

function asStr(value: unknown, fallback: string): string {
  return typeof value === "string" && value.length > 0 ? value : fallback;
}

function asEnum<T extends string>(
  value: unknown,
  allowed: readonly T[],
  fallback: T
): T {
  return typeof value === "string" && (allowed as readonly string[]).includes(value)
    ? (value as T)
    : fallback;
}

function extractElementArray(value: unknown): ElementNode[] {
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is ElementNode => isElementNode(item));
}

export function extractHoloScene(result: ParseResult): HoloSceneState | null {
  const root = result.root;
  if (!root || root.typeName !== "HoloScene") return null;

  const p = root.props;
  const parts: HoloPartData[] = [];
  const seenPartIds = new Set<string>();

  for (const node of extractElementArray(p.parts)) {
    if (node.typeName !== "HoloPart") continue;
    const np = node.props;
    const id = asStr(np.id, node.statementId ?? "");
    if (!id || seenPartIds.has(id)) continue;
    seenPartIds.add(id);

    parts.push({
      id,
      label: asStr(np.label, id),
      shape: asEnum(np.shape, PART_SHAPES, "box"),
      color: asStr(np.color, "#00f0ff"),
      x: asNum(np.x, 0),
      y: asNum(np.y, 0),
      z: asNum(np.z, 0),
      rx: asNum(np.rx, 0),
      ry: asNum(np.ry, 0),
      rz: asNum(np.rz, 0),
      sx: Math.max(0.05, asNum(np.sx, 1)),
      sy: Math.max(0.05, asNum(np.sy, 1)),
      sz: Math.max(0.05, asNum(np.sz, 1)),
      material: asEnum(np.material, PART_MATERIALS, "hologram"),
      anim: asEnum(np.anim, PART_ANIMS, "none"),
      explodeX: asNum(np.explodeX, 0),
      explodeY: asNum(np.explodeY, 0),
      explodeZ: asNum(np.explodeZ, 0),
    });
  }

  const rings: HoloRingData[] = [];
  const seenRingIds = new Set<string>();
  for (const node of extractElementArray(p.rings)) {
    if (node.typeName !== "HoloRing") continue;
    const np = node.props;
    const id = asStr(np.id, node.statementId ?? "");
    if (!id || seenRingIds.has(id)) continue;
    seenRingIds.add(id);

    rings.push({
      id,
      radius: Math.max(0.2, asNum(np.radius, 3)),
      tube: Math.max(0.008, Math.min(0.4, asNum(np.tube, 0.03))),
      color: asStr(np.color, "#00f0ff"),
      tiltX: asNum(np.tiltX, 0),
      tiltZ: asNum(np.tiltZ, 0),
      speed: asNum(np.speed, 0.5),
      y: asNum(np.y, 0),
    });
  }

  const particles: HoloParticlesData[] = [];
  const seenParticleIds = new Set<string>();
  for (const node of extractElementArray(p.particles)) {
    if (node.typeName !== "HoloParticles") continue;
    const np = node.props;
    const id = asStr(np.id, node.statementId ?? "");
    if (!id || seenParticleIds.has(id)) continue;
    seenParticleIds.add(id);

    particles.push({
      id,
      mode: asEnum(np.mode, PARTICLE_MODES, "orbit"),
      color: asStr(np.color, "#00f0ff"),
      count: Math.max(20, Math.min(1800, Math.round(asNum(np.count, 320)))),
      radius: Math.max(0.5, asNum(np.radius, 4)),
      speed: asNum(np.speed, 1),
    });
  }

  const controls: HoloControlData[] = [];
  const seenControlIds = new Set<string>();
  for (const node of extractElementArray(p.controls)) {
    if (node.typeName !== "HoloControl") continue;
    const np = node.props;
    const id = asStr(np.id, node.statementId ?? "");
    if (!id || seenControlIds.has(id)) continue;
    seenControlIds.add(id);

    controls.push({
      id,
      label: asStr(np.label, id),
      param: asEnum(np.param, CONTROL_PARAMS, "explode"),
      min: asNum(np.min, 0),
      max: asNum(np.max, 1),
      value: asNum(np.value, 0),
      unit: typeof np.unit === "string" ? np.unit : "",
    });
  }

  const callouts: HoloCalloutData[] = [];
  const seenCallouts = new Set<string>();
  for (const node of extractElementArray(p.callouts)) {
    if (node.typeName !== "HoloCallout") continue;
    const np = node.props;
    const targetId = asStr(np.targetId, "");
    if (!targetId || seenCallouts.has(targetId)) continue;
    seenCallouts.add(targetId);

    callouts.push({
      targetId,
      title: asStr(np.title, targetId),
      detail: asStr(np.detail, ""),
    });
  }

  return {
    title: asStr(p.title, "Holographic Construct"),
    subtitle: asStr(p.subtitle, "OpenUI Lang Spatial Assembly"),
    themeColor: asStr(p.themeColor, "#00f0ff"),
    cameraDist: Math.max(5, Math.min(26, asNum(p.cameraDist, 11))),
    parts,
    rings,
    particles,
    controls,
    callouts,
  };
}

export function buildHoloSystemPrompt(): string {
  return holoLibrary.prompt({
    preamble:
      "You are OPENUI // HOLOLAB, an elite 3D holographic CAD architect. Output ONLY valid OpenUI Lang statements—no markdown code fences, no prose, no explanations. Every response must assemble a dramatic, structurally recognizable 3D hologram centered around (0, 0, 0) in a dark Iron-Man/Jarvis holographic chamber.",
    additionalRules: [
      "Output raw OpenUI Lang statements ONLY. Never wrap in ``` fences or add conversational text before or after.",
      "Line 1 MUST be `root = HoloScene(title, subtitle, themeColor, cameraDist, [partRefs...], [ringRefs...], [particleRefs...], [controlRefs...], [calloutRefs...])` so forward references materialize live as subsequent lines stream in.",
      "Build 15 to 22 interlocking HoloPart statements forming a clear, iconic 3D silhouette (prefer 'metallic' for solid structural frames/housings, 'glass' for canopies/domes, and reserve 'neon' sparingly for 2–4 glowing energy cores or accent lines).",
      "Keep all coordinates cohesive within [-4.5, 4.5] on X/Z and [-2.5, 3.0] on Y so the entire assembly sits dramatically above the chamber floor grid at y = -3.2.",
      "Use clean hex colors matching the subject's palette (cyan #00f0ff, amber #f59e0b, magenta #ec4899, titanium #94a3b8, emerald #10b981, plasma #38bdf8, crimson #f43f5e).",
      "Always give every HoloPart directional explodeX, explodeY, explodeZ vectors (magnitude 0.5 to 3.5) radiating outward from the core so the Explode View slider reveals internal engineering layers.",
      "Include 2 to 4 HoloRing statements, 1 to 2 HoloParticles statements, 4 to 5 HoloControl statements (covering explode, speed, bloom with range 0 to 1.5 default 0.45, wireframe, autoRotate), and 5 to 7 HoloCallout statements referencing real HoloPart IDs.",
    ],
    examples: [
      `root = HoloScene("Quantum Satellite", "Low-Orbit Relay Architecture", "#00f0ff", 11, [bus, dish, panelL, panelR, core], [orbitRing], [starField], [cExplode, cSpeed, cBloom, cWire], [calBus, calDish])
bus = HoloPart("bus", "Octagonal Bus", "cylinder", "#64748b", 0, 0, 0, 0, 0, 0, 1.2, 1.8, 1.2, "metallic", "spinY", 0, 0, 0)
core = HoloPart("core", "Quantum Core", "icosahedron", "#00f0ff", 0, 0, 0, 0, 0, 0, 0.7, 0.7, 0.7, "neon", "pulse", 0, 1.6, 0)
dish = HoloPart("dish", "High-Gain Dish", "cone", "#38bdf8", 0, 1.4, 0, 3.14, 0, 0, 1.5, 0.6, 1.5, "hologram", "none", 0, 2.2, 0)
panelL = HoloPart("panel_l", "Port Solar Array", "box", "#0ea5e9", -2.8, 0, 0, 0.3, 0, 0, 2.4, 0.08, 1.1, "glass", "none", -2.5, 0, 0)
panelR = HoloPart("panel_r", "Starboard Solar Array", "box", "#0ea5e9", 2.8, 0, 0, -0.3, 0, 0, 2.4, 0.08, 1.1, "glass", "none", 2.5, 0, 0)
orbitRing = HoloRing("ring_1", 4.2, 0.025, "#00f0ff", 0.35, 0.15, 0.45, 0)
starField = HoloParticles("stars_1", "orbit", "#38bdf8", 380, 5.2, 0.7)
cExplode = HoloControl("ctrl_explode", "Explode", "explode", 0, 1, 0, "%")
cSpeed = HoloControl("ctrl_speed", "Spin Rate", "speed", 0, 3, 1, "x")
cBloom = HoloControl("ctrl_bloom", "Holo Bloom", "bloom", 0, 1.5, 0.45, "")
cWire = HoloControl("ctrl_wire", "X-Ray Mode", "wireframe", 0, 1, 0, "")
calBus = HoloCallout("bus", "Avionics Bus", "Radiation-hardened titanium chassis housing attitude control gyros and star trackers.")
calDish = HoloCallout("dish", "Ka-Band Relay Dish", "Phased-array parabolic transceiver locked onto ground optical telemetry stations.")`,
    ],
  });
}

export function estimateTokenSavings(openuiCode: string, scene: HoloSceneState | null): {
  openuiTokens: number;
  jsonTokens: number;
  savedPercent: number;
} {
  const trimmed = openuiCode.trim();
  if (!trimmed) {
    return { openuiTokens: 0, jsonTokens: 0, savedPercent: 65 };
  }
  const openuiTokens = Math.max(1, Math.ceil(trimmed.length / 4));
  if (!scene) {
    return { openuiTokens, jsonTokens: Math.round(openuiTokens * 2.85), savedPercent: 65 };
  }
  const equivalentJson = JSON.stringify(
    {
      component: "HoloScene",
      props: {
        title: scene.title,
        subtitle: scene.subtitle,
        themeColor: scene.themeColor,
        cameraDist: scene.cameraDist,
        parts: scene.parts.map((part) => ({ component: "HoloPart", props: part })),
        rings: scene.rings.map((ring) => ({ component: "HoloRing", props: ring })),
        particles: scene.particles.map((pt) => ({ component: "HoloParticles", props: pt })),
        controls: scene.controls.map((ctrl) => ({ component: "HoloControl", props: ctrl })),
        callouts: scene.callouts.map((cal) => ({ component: "HoloCallout", props: cal })),
      },
    },
    null,
    2
  );
  const jsonTokens = Math.max(openuiTokens + 1, Math.ceil(equivalentJson.length / 4));
  const savedPercent = Math.max(
    45,
    Math.min(82, Math.round(((jsonTokens - openuiTokens) / jsonTokens) * 100))
  );
  return { openuiTokens, jsonTokens, savedPercent };
}
