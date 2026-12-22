import * as THREE from "three";
import type { AxisValue, HoloArrayData, HoloLatheData, HoloTubeData, PartMaterial, PartShape } from "../library";

/**
 * Shared procedural geometry & material factory used by both HoloEngine
 * and the offscreen presetThumbnailRenderer so live viewport and 3D previews match identically.
 */

function createGearGeometry(): THREE.ExtrudeGeometry {
  const teeth = 12;
  const innerR = 0.36;
  const outerR = 0.5;
  const boreR = 0.16;
  const shape = new THREE.Shape();
  const step = (Math.PI * 2) / teeth;

  for (let i = 0; i < teeth; i++) {
    const a0 = i * step;
    const a1 = a0 + step * 0.18;
    const a2 = a0 + step * 0.34;
    const a3 = a0 + step * 0.62;
    const a4 = a0 + step * 0.78;
    if (i === 0) {
      shape.moveTo(Math.cos(a0) * innerR, Math.sin(a0) * innerR);
    } else {
      shape.lineTo(Math.cos(a0) * innerR, Math.sin(a0) * innerR);
    }
    shape.lineTo(Math.cos(a1) * innerR, Math.sin(a1) * innerR);
    shape.lineTo(Math.cos(a2) * outerR, Math.sin(a2) * outerR);
    shape.lineTo(Math.cos(a3) * outerR, Math.sin(a3) * outerR);
    shape.lineTo(Math.cos(a4) * innerR, Math.sin(a4) * innerR);
  }
  shape.closePath();

  const hole = new THREE.Path();
  hole.absarc(0, 0, boreR, 0, Math.PI * 2, true);
  shape.holes.push(hole);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.44,
    bevelEnabled: true,
    bevelThickness: 0.03,
    bevelSize: 0.025,
    bevelSegments: 2,
    curveSegments: 12,
  });
  geo.center();
  return geo;
}

function createWasherRingGeometry(): THREE.ExtrudeGeometry {
  const outer = new THREE.Shape();
  outer.absarc(0, 0, 0.5, 0, Math.PI * 2, false);
  const inner = new THREE.Path();
  inner.absarc(0, 0, 0.32, 0, Math.PI * 2, true);
  outer.holes.push(inner);

  const geo = new THREE.ExtrudeGeometry(outer, {
    depth: 0.28,
    bevelEnabled: true,
    bevelThickness: 0.02,
    bevelSize: 0.02,
    bevelSegments: 2,
    curveSegments: 32,
  });
  geo.center();
  return geo;
}

export function createPartGeometry(shape: PartShape): THREE.BufferGeometry {
  switch (shape) {
    case "box":
      return new THREE.BoxGeometry(1, 1, 1);
    case "sphere":
      return new THREE.SphereGeometry(0.5, 28, 20);
    case "cylinder":
      return new THREE.CylinderGeometry(0.5, 0.5, 1, 28, 1);
    case "cone":
      return new THREE.ConeGeometry(0.5, 1, 28, 1);
    case "torus":
      return new THREE.TorusGeometry(0.5, 0.105, 20, 48);
    case "octahedron":
      return new THREE.OctahedronGeometry(0.55, 0);
    case "icosahedron":
      return new THREE.IcosahedronGeometry(0.55, 1);
    case "capsule":
      return new THREE.CapsuleGeometry(0.35, 0.55, 10, 20);
    case "gear":
      return createGearGeometry();
    case "dome":
      return new THREE.SphereGeometry(0.5, 32, 18, 0, Math.PI * 2, 0, Math.PI / 2);
    case "ring":
      return createWasherRingGeometry();
    case "torusKnot":
      return new THREE.TorusKnotGeometry(0.38, 0.095, 72, 12, 2, 3);
    default:
      return new THREE.BoxGeometry(1, 1, 1);
  }
}

export function createLatheGeometry(data: Pick<HoloLatheData, "profile" | "segments">): THREE.LatheGeometry {
  const pts: THREE.Vector2[] = [];
  for (let i = 0; i + 1 < data.profile.length; i += 2) {
    const r = Math.max(0.004, data.profile[i]);
    const y = data.profile[i + 1];
    pts.push(new THREE.Vector2(r, y));
  }
  if (pts.length < 2) {
    pts.push(new THREE.Vector2(0.25, -0.5), new THREE.Vector2(0.5, 0.5));
  }
  return new THREE.LatheGeometry(pts, Math.max(12, Math.min(64, Math.round(data.segments))));
}

export function createTubeCurve(points: number[]): THREE.CatmullRomCurve3 {
  const vecs: THREE.Vector3[] = [];
  for (let i = 0; i + 2 < points.length; i += 3) {
    vecs.push(new THREE.Vector3(points[i], points[i + 1], points[i + 2]));
  }
  if (vecs.length < 2) {
    vecs.push(new THREE.Vector3(-0.5, 0, 0), new THREE.Vector3(0.5, 0, 0));
  }
  return new THREE.CatmullRomCurve3(vecs, false, "catmullrom", 0.5);
}

export function createTubeGeometry(data: Pick<HoloTubeData, "points" | "radius">): {
  geometry: THREE.TubeGeometry;
  curve: THREE.CatmullRomCurve3;
} {
  const curve = createTubeCurve(data.points);
  const tabularSegs = Math.max(24, Math.min(96, Math.round(data.points.length * 4)));
  const geometry = new THREE.TubeGeometry(curve, tabularSegs, Math.max(0.015, data.radius), 12, false);
  return { geometry, curve };
}

export interface ArrayInstancePlacement {
  position: THREE.Vector3;
  rotation: THREE.Euler;
  explodeDir: THREE.Vector3;
}

export function computeArrayPlacements(data: HoloArrayData): ArrayInstancePlacement[] {
  const out: ArrayInstancePlacement[] = [];
  const count = Math.max(1, data.count);
  const axis: AxisValue = data.axis;

  if (data.mode === "radial") {
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2;
      const c = Math.cos(angle);
      const s = Math.sin(angle);
      let pos: THREE.Vector3;
      let rot: THREE.Euler;
      let exp: THREE.Vector3;
      if (axis === "x") {
        pos = new THREE.Vector3(0, c * data.radius, s * data.radius);
        rot = new THREE.Euler(data.rx + angle, data.ry, data.rz);
        exp = new THREE.Vector3(0, c, s);
      } else if (axis === "z") {
        pos = new THREE.Vector3(c * data.radius, s * data.radius, 0);
        rot = new THREE.Euler(data.rx, data.ry, data.rz + angle);
        exp = new THREE.Vector3(c, s, 0);
      } else {
        pos = new THREE.Vector3(c * data.radius, 0, s * data.radius);
        rot = new THREE.Euler(data.rx, data.ry - angle, data.rz);
        exp = new THREE.Vector3(c, 0, s);
      }
      out.push({ position: pos, rotation: rot, explodeDir: exp.normalize() });
    }
  } else if (data.mode === "linear") {
    const half = ((count - 1) * data.spacing) / 2;
    for (let i = 0; i < count; i++) {
      const offset = i * data.spacing - half;
      const sign = offset >= 0 ? 1 : -1;
      const pos =
        axis === "x"
          ? new THREE.Vector3(offset, 0, 0)
          : axis === "z"
          ? new THREE.Vector3(0, 0, offset)
          : new THREE.Vector3(0, offset, 0);
      const exp =
        axis === "x"
          ? new THREE.Vector3(sign, 0, 0)
          : axis === "z"
          ? new THREE.Vector3(0, 0, sign)
          : new THREE.Vector3(0, sign, 0);
      out.push({
        position: pos,
        rotation: new THREE.Euler(data.rx, data.ry, data.rz),
        explodeDir: exp,
      });
    }
  } else {
    // grid mode
    const cols = Math.max(1, Math.ceil(Math.sqrt(count)));
    const rows = Math.max(1, Math.ceil(count / cols));
    const halfX = ((cols - 1) * data.spacing) / 2;
    const halfZ = ((rows - 1) * data.spacing) / 2;
    for (let i = 0; i < count; i++) {
      const col = i % cols;
      const row = Math.floor(i / cols);
      const u = col * data.spacing - halfX;
      const v = row * data.spacing - halfZ;
      const pos =
        axis === "x"
          ? new THREE.Vector3(0, u, v)
          : axis === "z"
          ? new THREE.Vector3(u, v, 0)
          : new THREE.Vector3(u, 0, v);
      const exp = pos.lengthSq() > 0.001 ? pos.clone().normalize() : new THREE.Vector3(0, 1, 0);
      out.push({
        position: pos,
        rotation: new THREE.Euler(data.rx, data.ry, data.rz),
        explodeDir: exp,
      });
    }
  }

  return out;
}

export function createCadMaterial(
  mode: PartMaterial,
  hexColor: string,
  opts?: {
    clippingPlanes?: THREE.Plane[];
    opacityScale?: number;
    forThumbnail?: boolean;
  }
): THREE.Material {
  const color = new THREE.Color(hexColor);
  const clip = opts?.clippingPlanes ?? [];
  const thumb = Boolean(opts?.forThumbnail);

  switch (mode) {
    case "metallic":
      return new THREE.MeshPhysicalMaterial({
        color,
        metalness: 0.78,
        roughness: thumb ? 0.25 : 0.24,
        clearcoat: thumb ? 0.45 : 0.55,
        clearcoatRoughness: 0.22,
        emissive: color.clone().multiplyScalar(thumb ? 0.1 : 0.08),
        emissiveIntensity: thumb ? 0.16 : 0.14,
        side: THREE.DoubleSide,
        clippingPlanes: clip,
      });
    case "glass":
      return new THREE.MeshPhysicalMaterial({
        color: color.clone().lerp(new THREE.Color("#e0f2fe"), thumb ? 0.18 : 0.15),
        metalness: 0.08,
        roughness: 0.12,
        clearcoat: 0.9,
        transparent: true,
        opacity: thumb ? 0.3 : 0.28,
        depthWrite: false,
        emissive: color,
        emissiveIntensity: 0.14,
        side: THREE.DoubleSide,
        clippingPlanes: clip,
      });
    case "neon":
      return new THREE.MeshStandardMaterial({
        color: color.clone().lerp(new THREE.Color("#ffffff"), thumb ? 0.18 : 0.2),
        emissive: color,
        emissiveIntensity: thumb ? 0.85 : 1.05,
        roughness: 0.22,
        metalness: 0.1,
        side: THREE.DoubleSide,
        clippingPlanes: clip,
      });
    case "wireframe":
      return new THREE.MeshBasicMaterial({
        color,
        wireframe: true,
        transparent: true,
        opacity: thumb ? 0.68 : 0.56,
        clippingPlanes: clip,
      });
    case "hologram":
    default:
      return new THREE.MeshPhysicalMaterial({
        color,
        metalness: 0.22,
        roughness: 0.28,
        transparent: true,
        opacity: thumb ? 0.54 : 0.5,
        depthWrite: false,
        emissive: color,
        emissiveIntensity: 0.26,
        side: THREE.DoubleSide,
        clippingPlanes: clip,
      });
  }
}

export function createEdgeLines(
  geo: THREE.BufferGeometry,
  colorHex: string,
  material: PartMaterial,
  clippingPlanes?: THREE.Plane[],
  thresholdAngle = 22
): THREE.LineSegments {
  const edgesGeo = new THREE.EdgesGeometry(geo, thresholdAngle);
  const edgeColor = new THREE.Color(colorHex).lerp(new THREE.Color("#ffffff"), 0.35);
  const edgesMat = new THREE.LineBasicMaterial({
    color: edgeColor,
    transparent: true,
    opacity: material === "metallic" ? 0.25 : material === "neon" ? 0.4 : 0.44,
    clippingPlanes: clippingPlanes ?? [],
  });
  return new THREE.LineSegments(edgesGeo, edgesMat);
}
