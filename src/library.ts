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
  "gear",
  "dome",
  "ring",
  "torusKnot",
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

export const ARRAY_MODES = ["radial", "linear", "grid"] as const;
export const AXIS_VALUES = ["x", "y", "z"] as const;
export const BEAM_STYLES = ["laser", "pulse", "arc"] as const;

export type PartShape = (typeof PART_SHAPES)[number];
export type PartMaterial = (typeof PART_MATERIALS)[number];
export type PartAnim = (typeof PART_ANIMS)[number];
export type ParticleMode = (typeof PARTICLE_MODES)[number];
export type ControlParam = (typeof CONTROL_PARAMS)[number];
export type ArrayMode = (typeof ARRAY_MODES)[number];
export type AxisValue = (typeof AXIS_VALUES)[number];
export type BeamStyle = (typeof BEAM_STYLES)[number];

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

export const HoloArraySchema = z.object({
  id: z.string(),
  label: z.string(),
  shape: z.enum(PART_SHAPES),
  count: z.number(),
  mode: z.enum(ARRAY_MODES),
  radius: z.number(),
  spacing: z.number(),
  axis: z.enum(AXIS_VALUES),
  color: z.string(),
  sx: z.number(),
  sy: z.number(),
  sz: z.number(),
  rx: z.number(),
  ry: z.number(),
  rz: z.number(),
  material: z.enum(PART_MATERIALS),
  anim: z.enum(PART_ANIMS),
  explodeDist: z.number(),
});

export const HoloLatheSchema = z.object({
  id: z.string(),
  label: z.string(),
  profile: z.array(z.number()),
  segments: z.number(),
  color: z.string(),
  x: z.number(),
  y: z.number(),
  z: z.number(),
  rx: z.number(),
  ry: z.number(),
  rz: z.number(),
  material: z.enum(PART_MATERIALS),
  anim: z.enum(PART_ANIMS),
  explodeX: z.number(),
  explodeY: z.number(),
  explodeZ: z.number(),
});

export const HoloTubeSchema = z.object({
  id: z.string(),
  label: z.string(),
  points: z.array(z.number()),
  radius: z.number(),
  color: z.string(),
  material: z.enum(PART_MATERIALS),
  flowSpeed: z.number(),
  explodeX: z.number(),
  explodeY: z.number(),
  explodeZ: z.number(),
});

export const HoloCutawaySchema = z.object({
  axis: z.enum(AXIS_VALUES),
  position: z.number(),
  enabled: z.boolean(),
});

export const HoloMetricSchema = z.object({
  id: z.string(),
  label: z.string(),
  value: z.number(),
  unit: z.string(),
  targetId: z.string(),
  scaleParam: z.string(),
  scaleFactor: z.number(),
});

export const HoloBeamSchema = z.object({
  id: z.string(),
  fromId: z.string(),
  toId: z.string(),
  color: z.string(),
  style: z.enum(BEAM_STYLES),
});

export const HoloPartComponent = defineComponent({
  name: "HoloPart",
  props: HoloPartSchema,
  description:
    "Renders a 3D mesh part positioned at (x,y,z), rotated by radians (rx,ry,rz), scaled by (sx,sy,sz). Shapes: box, sphere, cylinder, cone, torus, octahedron, icosahedron, capsule, gear, dome, ring, torusKnot.",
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
    "Dynamically mounts a live HUD slider in the Inspect panel bound to a scene parameter: explode, speed, wireframe, bloom, or autoRotate.",
  component: () => null,
});

export const HoloCalloutComponent = defineComponent({
  name: "HoloCallout",
  props: HoloCalloutSchema,
  description:
    "Attaches an interactive engineering inspection card to a HoloPart, HoloLathe, HoloTube, HoloArray, or HoloGroup matching targetId.",
  component: () => null,
});

export const HoloArrayComponent = defineComponent({
  name: "HoloArray",
  props: HoloArraySchema,
  description:
    "High-precision 1-line procedural instancing in radial, linear, or grid layout along axis (x, y, z). Great for fan blades, D-coils, cooling fins, solar arrays, or micro-bumps.",
  component: () => null,
});

export const HoloLatheComponent = defineComponent({
  name: "HoloLathe",
  props: HoloLatheSchema,
  description:
    "CAD revolved surface (THREE.LatheGeometry) from flat [r0, y0, r1, y1, ...] profile pairs. Ideal for rocket bell nozzles, jet nacelles, thermal shields, domes, and lenses.",
  component: () => null,
});

export const HoloTubeComponent = defineComponent({
  name: "HoloTube",
  props: HoloTubeSchema,
  description:
    "Smooth 3D spline conduit (CatmullRomCurve3 + TubeGeometry) from flat [x0, y0, z0, x1, y1, z1, ...] points with optional glowing flow pulse when flowSpeed > 0.",
  component: () => null,
});

export const HoloCutawayComponent = defineComponent({
  name: "HoloCutaway",
  props: HoloCutawaySchema,
  description:
    "Configures a live section-cut clipping plane slicing the assembly along axis (x, y, z) at position with enabled boolean.",
  component: () => null,
});

export const HoloMetricComponent = defineComponent({
  name: "HoloMetric",
  props: HoloMetricSchema,
  description:
    "Live engineering telemetry readout pill (e.g. Thrust, 340, kN, nozzle, speed, 1.0) that dynamically scales with bound HoloControl sliders.",
  component: () => null,
});

export const HoloBeamComponent = defineComponent({
  name: "HoloBeam",
  props: HoloBeamSchema,
  description:
    "Animated 3D vector/energy beam (laser, pulse, or arc) dynamically connecting the world centers of fromId and toId even during Explode View.",
  component: () => null,
});

export const HoloGroupSchema = z.object({
  id: z.string(),
  label: z.string(),
  x: z.number(),
  y: z.number(),
  z: z.number(),
  rx: z.number(),
  ry: z.number(),
  rz: z.number(),
  anim: z.enum(PART_ANIMS),
  explodeX: z.number(),
  explodeY: z.number(),
  explodeZ: z.number(),
  children: z.array(
    z.union([
      HoloPartComponent.ref,
      HoloLatheComponent.ref,
      HoloTubeComponent.ref,
      HoloArrayComponent.ref,
    ])
  ),
});

export const HoloGroupComponent = defineComponent({
  name: "HoloGroup",
  props: HoloGroupSchema,
  description:
    "Hierarchical sub-assembly container (THREE.Group) that moves, animates, and explodes nested HoloPart/HoloLathe/HoloTube/HoloArray children cohesively.",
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
  groups: z.array(HoloGroupComponent.ref).optional(),
  arrays: z.array(HoloArrayComponent.ref).optional(),
  lathes: z.array(HoloLatheComponent.ref).optional(),
  tubes: z.array(HoloTubeComponent.ref).optional(),
  metrics: z.array(HoloMetricComponent.ref).optional(),
  beams: z.array(HoloBeamComponent.ref).optional(),
  cutaway: z.optional(HoloCutawayComponent.ref),
});

export const HoloSceneComponent = defineComponent({
  name: "HoloScene",
  props: HoloSceneSchema,
  description:
    "Root 3D holographic CAD chamber mounting parts, rings, particles, controls, callouts, and optional groups, arrays, lathes, tubes, metrics, beams, and cutaway.",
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
    HoloGroupComponent,
    HoloArrayComponent,
    HoloLatheComponent,
    HoloTubeComponent,
    HoloCutawayComponent,
    HoloMetricComponent,
    HoloBeamComponent,
  ],
  componentGroups: [
    {
      name: "3D Scene Root",
      components: ["HoloScene"],
      notes: [
        "Always start with `root = HoloScene(...)` on line 1 using forward references so geometry materializes progressively as each line streams.",
      ],
    },
    {
      name: "CAD Geometry & Sub-Assemblies",
      components: ["HoloPart", "HoloGroup", "HoloArray", "HoloLathe", "HoloTube"],
      notes: [
        "Use HoloLathe for curved shells, nozzles, nacelles, and domes instead of stacked cylinders.",
        "Use HoloArray for repeating blades, coils, fins, ribs, or bumps in a single concise statement.",
        "Use HoloTube for arteries, coolant loops, exhaust headers, fuel lines, and conduits.",
        "Use HoloGroup for articulated or rotating sub-assemblies (rotors, robot joints, valves).",
      ],
    },
    {
      name: "Atmosphere, Telemetry & Inspection",
      components: ["HoloRing", "HoloParticles", "HoloBeam", "HoloCutaway", "HoloMetric", "HoloControl", "HoloCallout"],
      notes: [
        "Include 3–4 HoloMetric specs, 1–2 HoloBeam links where meaningful, 4–5 HoloControl sliders, and 5–8 HoloCallout entries.",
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

export interface HoloArrayData {
  id: string;
  label: string;
  shape: PartShape;
  count: number;
  mode: ArrayMode;
  radius: number;
  spacing: number;
  axis: AxisValue;
  color: string;
  sx: number;
  sy: number;
  sz: number;
  rx: number;
  ry: number;
  rz: number;
  material: PartMaterial;
  anim: PartAnim;
  explodeDist: number;
}

export interface HoloLatheData {
  id: string;
  label: string;
  profile: number[];
  segments: number;
  color: string;
  x: number;
  y: number;
  z: number;
  rx: number;
  ry: number;
  rz: number;
  material: PartMaterial;
  anim: PartAnim;
  explodeX: number;
  explodeY: number;
  explodeZ: number;
}

export interface HoloTubeData {
  id: string;
  label: string;
  points: number[];
  radius: number;
  color: string;
  material: PartMaterial;
  flowSpeed: number;
  explodeX: number;
  explodeY: number;
  explodeZ: number;
}

export interface HoloCutawayData {
  axis: AxisValue;
  position: number;
  enabled: boolean;
}

export interface HoloMetricData {
  id: string;
  label: string;
  value: number;
  unit: string;
  targetId: string;
  scaleParam: string;
  scaleFactor: number;
}

export interface HoloBeamData {
  id: string;
  fromId: string;
  toId: string;
  color: string;
  style: BeamStyle;
}

export type HoloGroupChild =
  | { kind: "part"; data: HoloPartData }
  | { kind: "lathe"; data: HoloLatheData }
  | { kind: "tube"; data: HoloTubeData }
  | { kind: "array"; data: HoloArrayData };

export interface HoloGroupData {
  id: string;
  label: string;
  x: number;
  y: number;
  z: number;
  rx: number;
  ry: number;
  rz: number;
  anim: PartAnim;
  explodeX: number;
  explodeY: number;
  explodeZ: number;
  children: HoloGroupChild[];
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
  groups: HoloGroupData[];
  arrays: HoloArrayData[];
  lathes: HoloLatheData[];
  tubes: HoloTubeData[];
  metrics: HoloMetricData[];
  beams: HoloBeamData[];
  cutaway: HoloCutawayData | null;
}

function asNum(value: unknown, fallback: number): number {
  return typeof value === "number" && Number.isFinite(value) ? value : fallback;
}

function asNumArray(value: unknown): number[] {
  if (!Array.isArray(value)) return [];
  return value.filter((v): v is number => typeof v === "number" && Number.isFinite(v));
}

function asBool(value: unknown, fallback: boolean): boolean {
  if (typeof value === "boolean") return value;
  if (typeof value === "number") return value !== 0;
  return fallback;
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

function parsePartNode(node: ElementNode): HoloPartData | null {
  if (node.typeName !== "HoloPart") return null;
  const np = node.props;
  const id = asStr(np.id, node.statementId ?? "");
  if (!id) return null;
  return {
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
    sx: Math.max(0.04, asNum(np.sx, 1)),
    sy: Math.max(0.04, asNum(np.sy, 1)),
    sz: Math.max(0.04, asNum(np.sz, 1)),
    material: asEnum(np.material, PART_MATERIALS, "hologram"),
    anim: asEnum(np.anim, PART_ANIMS, "none"),
    explodeX: asNum(np.explodeX, 0),
    explodeY: asNum(np.explodeY, 0),
    explodeZ: asNum(np.explodeZ, 0),
  };
}

function parseArrayNode(node: ElementNode): HoloArrayData | null {
  if (node.typeName !== "HoloArray") return null;
  const np = node.props;
  const id = asStr(np.id, node.statementId ?? "");
  if (!id) return null;
  return {
    id,
    label: asStr(np.label, id),
    shape: asEnum(np.shape, PART_SHAPES, "box"),
    count: Math.max(2, Math.min(72, Math.round(asNum(np.count, 8)))),
    mode: asEnum(np.mode, ARRAY_MODES, "radial"),
    radius: Math.max(0, asNum(np.radius, 1.5)),
    spacing: Math.max(0.05, asNum(np.spacing, 0.6)),
    axis: asEnum(np.axis, AXIS_VALUES, "y"),
    color: asStr(np.color, "#38bdf8"),
    sx: Math.max(0.03, asNum(np.sx, 0.25)),
    sy: Math.max(0.03, asNum(np.sy, 0.25)),
    sz: Math.max(0.03, asNum(np.sz, 0.25)),
    rx: asNum(np.rx, 0),
    ry: asNum(np.ry, 0),
    rz: asNum(np.rz, 0),
    material: asEnum(np.material, PART_MATERIALS, "metallic"),
    anim: asEnum(np.anim, PART_ANIMS, "none"),
    explodeDist: Math.max(0, asNum(np.explodeDist, 1.2)),
  };
}

function parseLatheNode(node: ElementNode): HoloLatheData | null {
  if (node.typeName !== "HoloLathe") return null;
  const np = node.props;
  const id = asStr(np.id, node.statementId ?? "");
  if (!id) return null;
  const profile = asNumArray(np.profile);
  if (profile.length < 4) return null;
  return {
    id,
    label: asStr(np.label, id),
    profile,
    segments: Math.max(12, Math.min(64, Math.round(asNum(np.segments, 36)))),
    color: asStr(np.color, "#94a3b8"),
    x: asNum(np.x, 0),
    y: asNum(np.y, 0),
    z: asNum(np.z, 0),
    rx: asNum(np.rx, 0),
    ry: asNum(np.ry, 0),
    rz: asNum(np.rz, 0),
    material: asEnum(np.material, PART_MATERIALS, "metallic"),
    anim: asEnum(np.anim, PART_ANIMS, "none"),
    explodeX: asNum(np.explodeX, 0),
    explodeY: asNum(np.explodeY, 0),
    explodeZ: asNum(np.explodeZ, 0),
  };
}

function parseTubeNode(node: ElementNode): HoloTubeData | null {
  if (node.typeName !== "HoloTube") return null;
  const np = node.props;
  const id = asStr(np.id, node.statementId ?? "");
  if (!id) return null;
  const points = asNumArray(np.points);
  if (points.length < 6) return null;
  return {
    id,
    label: asStr(np.label, id),
    points,
    radius: Math.max(0.015, Math.min(0.6, asNum(np.radius, 0.08))),
    color: asStr(np.color, "#00f0ff"),
    material: asEnum(np.material, PART_MATERIALS, "metallic"),
    flowSpeed: Math.max(0, Math.min(8, asNum(np.flowSpeed, 0))),
    explodeX: asNum(np.explodeX, 0),
    explodeY: asNum(np.explodeY, 0),
    explodeZ: asNum(np.explodeZ, 0),
  };
}

export function extractHoloScene(result: ParseResult): HoloSceneState | null {
  const root = result.root;
  if (!root || root.typeName !== "HoloScene") return null;

  const p = root.props;

  const parts: HoloPartData[] = [];
  const seenPartIds = new Set<string>();
  for (const node of extractElementArray(p.parts)) {
    const data = parsePartNode(node);
    if (!data || seenPartIds.has(data.id)) continue;
    seenPartIds.add(data.id);
    parts.push(data);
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

  const arrays: HoloArrayData[] = [];
  const seenArrayIds = new Set<string>();
  for (const node of extractElementArray(p.arrays)) {
    const data = parseArrayNode(node);
    if (!data || seenArrayIds.has(data.id)) continue;
    seenArrayIds.add(data.id);
    arrays.push(data);
  }

  const lathes: HoloLatheData[] = [];
  const seenLatheIds = new Set<string>();
  for (const node of extractElementArray(p.lathes)) {
    const data = parseLatheNode(node);
    if (!data || seenLatheIds.has(data.id)) continue;
    seenLatheIds.add(data.id);
    lathes.push(data);
  }

  const tubes: HoloTubeData[] = [];
  const seenTubeIds = new Set<string>();
  for (const node of extractElementArray(p.tubes)) {
    const data = parseTubeNode(node);
    if (!data || seenTubeIds.has(data.id)) continue;
    seenTubeIds.add(data.id);
    tubes.push(data);
  }

  const groups: HoloGroupData[] = [];
  const seenGroupIds = new Set<string>();
  for (const node of extractElementArray(p.groups)) {
    if (node.typeName !== "HoloGroup") continue;
    const np = node.props;
    const id = asStr(np.id, node.statementId ?? "");
    if (!id || seenGroupIds.has(id)) continue;
    seenGroupIds.add(id);

    const children: HoloGroupChild[] = [];
    for (const cNode of extractElementArray(np.children)) {
      if (cNode.typeName === "HoloPart") {
        const d = parsePartNode(cNode);
        if (d) children.push({ kind: "part", data: d });
      } else if (cNode.typeName === "HoloLathe") {
        const d = parseLatheNode(cNode);
        if (d) children.push({ kind: "lathe", data: d });
      } else if (cNode.typeName === "HoloTube") {
        const d = parseTubeNode(cNode);
        if (d) children.push({ kind: "tube", data: d });
      } else if (cNode.typeName === "HoloArray") {
        const d = parseArrayNode(cNode);
        if (d) children.push({ kind: "array", data: d });
      }
    }

    groups.push({
      id,
      label: asStr(np.label, id),
      x: asNum(np.x, 0),
      y: asNum(np.y, 0),
      z: asNum(np.z, 0),
      rx: asNum(np.rx, 0),
      ry: asNum(np.ry, 0),
      rz: asNum(np.rz, 0),
      anim: asEnum(np.anim, PART_ANIMS, "none"),
      explodeX: asNum(np.explodeX, 0),
      explodeY: asNum(np.explodeY, 0),
      explodeZ: asNum(np.explodeZ, 0),
      children,
    });
  }

  const metrics: HoloMetricData[] = [];
  const seenMetricIds = new Set<string>();
  for (const node of extractElementArray(p.metrics)) {
    if (node.typeName !== "HoloMetric") continue;
    const np = node.props;
    const id = asStr(np.id, node.statementId ?? "");
    if (!id || seenMetricIds.has(id)) continue;
    seenMetricIds.add(id);

    metrics.push({
      id,
      label: asStr(np.label, id),
      value: asNum(np.value, 0),
      unit: typeof np.unit === "string" ? np.unit : "",
      targetId: asStr(np.targetId, ""),
      scaleParam: asStr(np.scaleParam, "none"),
      scaleFactor: asNum(np.scaleFactor, 0),
    });
  }

  const beams: HoloBeamData[] = [];
  const seenBeamIds = new Set<string>();
  for (const node of extractElementArray(p.beams)) {
    if (node.typeName !== "HoloBeam") continue;
    const np = node.props;
    const id = asStr(np.id, node.statementId ?? "");
    const fromId = asStr(np.fromId, "");
    const toId = asStr(np.toId, "");
    if (!id || !fromId || !toId || seenBeamIds.has(id)) continue;
    seenBeamIds.add(id);

    beams.push({
      id,
      fromId,
      toId,
      color: asStr(np.color, "#00f0ff"),
      style: asEnum(np.style, BEAM_STYLES, "laser"),
    });
  }

  let cutaway: HoloCutawayData | null = null;
  if (isElementNode(p.cutaway) && p.cutaway.typeName === "HoloCutaway") {
    const cp = p.cutaway.props;
    cutaway = {
      axis: asEnum(cp.axis, AXIS_VALUES, "y"),
      position: Math.max(-4, Math.min(4, asNum(cp.position, 0))),
      enabled: asBool(cp.enabled, false),
    };
  }

  return {
    title: asStr(p.title, "Holographic Construct"),
    subtitle: asStr(p.subtitle, "OpenUI Lang Spatial Assembly"),
    themeColor: asStr(p.themeColor, "#00f0ff"),
    cameraDist: Math.max(5, Math.min(28, asNum(p.cameraDist, 11))),
    parts,
    rings,
    particles,
    controls,
    callouts,
    groups,
    arrays,
    lathes,
    tubes,
    metrics,
    beams,
    cutaway,
  };
}

export function buildHoloSystemPrompt(): string {
  return holoLibrary.prompt({
    preamble:
      "You are OPENUI // HOLOLAB, an elite mechanical & scientific 3D CAD architect. Output ONLY valid OpenUI Lang statements—no markdown code fences, no prose, no explanations. Every response must assemble an ultra-accurate, recognizable 3D CAD hologram centered around (0, 0, 0).",
    additionalRules: [
      "Output raw OpenUI Lang statements ONLY. Never wrap in ``` fences or add conversational text.",
      "Line 1 MUST be `root = HoloScene(title, subtitle, themeColor, cameraDist, [parts], [rings], [particles], [controls], [callouts], [groups], [arrays], [lathes], [tubes], [metrics], [beams], cutaway)` using forward references (trailing optional args may be omitted).",
      "Prefer HoloLathe for curved shells, rocket bell nozzles, jet nacelles, reactor domes, and lenses instead of stacked cylinders.",
      "Prefer HoloArray for repeating features (blades, D-coils, cooling fins, gear teeth, ribs, solar panels, TSV bumps) in ONE line.",
      "Prefer HoloTube for pipes, arteries, coolant loops, exhaust headers, fuel lines, and cabling (set flowSpeed > 0 for glowing flow).",
      "Use HoloGroup to organize articulated or rotating sub-assemblies (rotors, robot joints, turrets) so they animate and explode cohesively.",
      "New HoloPart shapes available: gear, dome, ring, torusKnot (plus box, sphere, cylinder, cone, torus, octahedron, icosahedron, capsule).",
      "Keep coordinates cohesive within [-4.5, 4.5] on X/Z and [-2.5, 3.0] on Y above the floor grid at y = -3.2.",
      "Include 3–4 HoloMetric real engineering specs (e.g. Thrust, RPM, Temp, Pressure), 1–2 HoloBeam links where helpful, 4–5 HoloControl sliders (explode, speed, bloom default 0.45, wireframe, autoRotate), and 5–7 HoloCallout entries.",
    ],
    examples: [
      `root = HoloScene("RAPTOR-3 MINI", "Full-Flow Staged Combustion Engine", "#38bdf8", 11.2, [chamber, throat, core], [syncRing], [plume], [cExplode, cSpeed, cBloom, cWire], [calBell, calLines], [gimbalGrp], [bolts], [bellNozzle], [loxLine], [mThrust, mPress], [bFlow], cut)
bellNozzle = HoloLathe("bell_nozzle", "Regenerative Bell Nozzle", [0.46, 0.7, 0.34, 0.2, 0.62, -0.5, 1.08, -1.5, 1.38, -2.5], 36, "#94a3b8", 0, -0.1, 0, 0, 0, 0, "metallic", "none", 0, -1.8, 0)
chamber = HoloPart("chamber", "Main Combustion Chamber", "cylinder", "#64748b", 0, 1.05, 0, 0, 0, 0, 0.96, 0.9, 0.96, "metallic", "none", 0, 0.6, 0)
throat = HoloPart("throat", "Nozzle Throat Collar", "ring", "#00f0ff", 0, 0.12, 0, 1.5708, 0, 0, 0.92, 0.92, 0.18, "neon", "pulse", 0, -0.3, 0)
core = HoloPart("core", "LOX Injector Plate", "dome", "#38bdf8", 0, 1.52, 0, 0, 0, 0, 0.92, 0.75, 0.92, "glass", "none", 0, 1.6, 0)
bolts = HoloArray("flange_bolts", "Chamber Clamp Bolts", "cylinder", 12, "radial", 0.62, 0.2, "y", "#cbd5e1", 0.08, 0.24, 0.08, 0, 0, 0, "metallic", "none", 1.2)
loxLine = HoloTube("lox_line", "LOX Feed Manifold", [0.9, 2.0, 0, 1.05, 1.3, 0, 0.78, 0.6, 0, 0.62, -0.2, 0], 0.08, "#38bdf8", "neon", 2.0, 1.4, 0, 0)
gimbalGrp = HoloGroup("gimbal_grp", "Gimbal Actuator Assembly", 0, 1.95, 0, 0, 0, 0, "none", 0, 2.1, 0, [chamber])
syncRing = HoloRing("sync_ring", 2.3, 0.024, "#00f0ff", 1.5708, 0, 0.6, -1.2)
plume = HoloParticles("plume", "exhaust", "#f97316", 420, 1.2, 2.4)
cExplode = HoloControl("ctrl_explode", "Explode", "explode", 0, 1, 0, "%")
cSpeed = HoloControl("ctrl_speed", "Throttle", "speed", 0, 3, 1.2, "x")
cBloom = HoloControl("ctrl_bloom", "Holo Bloom", "bloom", 0, 1.5, 0.45, "")
cWire = HoloControl("ctrl_wire", "X-Ray Mode", "wireframe", 0, 1, 0, "")
calBell = HoloCallout("bell_nozzle", "Regenerative Bell Nozzle", "Milled copper-alloy cooling channels expanding exhaust at 35:1 area ratio.")
calLines = HoloCallout("lox_line", "LOX Feed Manifold", "High-pressure cryogenic oxygen feed routing from turbopump to pintle injector.")
mThrust = HoloMetric("m_thrust", "Sea-Level Thrust", 280, "tf", "bell_nozzle", "speed", 0.85)
mPress = HoloMetric("m_press", "Chamber Pressure", 350, "bar", "chamber", "speed", 0.6)
bFlow = HoloBeam("b_flow", "core", "throat", "#00f0ff", "pulse")
cut = HoloCutaway("z", 0, false)`,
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
    return { openuiTokens: 0, jsonTokens: 0, savedPercent: 68 };
  }
  const openuiTokens = Math.max(1, Math.ceil(trimmed.length / 4));
  if (!scene) {
    return { openuiTokens, jsonTokens: Math.round(openuiTokens * 3.1), savedPercent: 68 };
  }
  // Account for instanced items in HoloArray expanding into explicit JSON objects
  const expandedArrayCount = scene.arrays.reduce((acc, a) => acc + a.count, 0) +
    scene.groups.reduce(
      (acc, g) => acc + g.children.reduce((s, c) => s + (c.kind === "array" ? c.data.count : 0), 0),
      0
    );
  const equivalentJson = JSON.stringify(
    {
      component: "HoloScene",
      props: {
        title: scene.title,
        subtitle: scene.subtitle,
        themeColor: scene.themeColor,
        cameraDist: scene.cameraDist,
        parts: scene.parts.map((part) => ({ component: "HoloPart", props: part })),
        groups: scene.groups.map((g) => ({ component: "HoloGroup", props: g })),
        arrays: scene.arrays.map((a) => ({ component: "HoloArray", props: a })),
        lathes: scene.lathes.map((l) => ({ component: "HoloLathe", props: l })),
        tubes: scene.tubes.map((t) => ({ component: "HoloTube", props: t })),
        rings: scene.rings.map((ring) => ({ component: "HoloRing", props: ring })),
        particles: scene.particles.map((pt) => ({ component: "HoloParticles", props: pt })),
        metrics: scene.metrics.map((m) => ({ component: "HoloMetric", props: m })),
        beams: scene.beams.map((b) => ({ component: "HoloBeam", props: b })),
        controls: scene.controls.map((ctrl) => ({ component: "HoloControl", props: ctrl })),
        callouts: scene.callouts.map((cal) => ({ component: "HoloCallout", props: cal })),
        cutaway: scene.cutaway ? { component: "HoloCutaway", props: scene.cutaway } : undefined,
      },
    },
    null,
    2
  );
  // Each instanced element adds ~220 chars in verbose JSON form
  const jsonChars = equivalentJson.length + expandedArrayCount * 220;
  const jsonTokens = Math.max(openuiTokens + 1, Math.ceil(jsonChars / 4));
  const savedPercent = Math.max(
    45,
    Math.min(86, Math.round(((jsonTokens - openuiTokens) / jsonTokens) * 100))
  );
  return { openuiTokens, jsonTokens, savedPercent };
}
