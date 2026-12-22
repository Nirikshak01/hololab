import type { HoloSceneState } from "../library";

const MAX_COORD = 12;
const MAX_SCALE = 14;
const MIN_SCALE = 0.04;
const FLOOR_Y_LIMIT = -3.05;

function clamp(n: number, min: number, max: number): number {
  if (!Number.isFinite(n)) return 0;
  return Math.max(min, Math.min(max, n));
}

function autoExplodeVector(
  x: number,
  y: number,
  z: number,
  ex: number,
  ey: number,
  ez: number
): [number, number, number] {
  if (Math.abs(ex) + Math.abs(ey) + Math.abs(ez) > 0.04) {
    return [clamp(ex, -6, 6), clamp(ey, -6, 6), clamp(ez, -6, 6)];
  }
  const dist = Math.hypot(x, y, z);
  // Keep core hub parts anchored near the origin
  if (dist < 0.35) {
    return [0, 0, 0];
  }
  const mag = Math.min(2.6, Math.max(0.85, dist * 0.65));
  return [
    Number(((x / dist) * mag).toFixed(2)),
    Number(((y / dist) * mag).toFixed(2)),
    Number(((z / dist) * mag).toFixed(2)),
  ];
}

/**
 * Validates and sanitizes an extracted HoloSceneState before Three.js reconciliation:
 * - Clamps runaway coordinates & scales so LLM outputs stay inside the chamber.
 * - Auto-computes radial outward explode vectors for non-hub parts with (0,0,0) explode.
 * - Gently lifts assemblies whose lowest part dips below the chamber floor grid.
 */
export function validateHoloScene(raw: HoloSceneState): HoloSceneState {
  const parts = raw.parts.map((p) => {
    const x = clamp(p.x, -MAX_COORD, MAX_COORD);
    const y = clamp(p.y, -MAX_COORD, MAX_COORD);
    const z = clamp(p.z, -MAX_COORD, MAX_COORD);
    const [explodeX, explodeY, explodeZ] = autoExplodeVector(
      x,
      y,
      z,
      p.explodeX,
      p.explodeY,
      p.explodeZ
    );
    return {
      ...p,
      x,
      y,
      z,
      sx: clamp(p.sx, MIN_SCALE, MAX_SCALE),
      sy: clamp(p.sy, MIN_SCALE, MAX_SCALE),
      sz: clamp(p.sz, MIN_SCALE, MAX_SCALE),
      explodeX,
      explodeY,
      explodeZ,
    };
  });

  const lathes = raw.lathes.map((l) => {
    const x = clamp(l.x, -MAX_COORD, MAX_COORD);
    const y = clamp(l.y, -MAX_COORD, MAX_COORD);
    const z = clamp(l.z, -MAX_COORD, MAX_COORD);
    const [explodeX, explodeY, explodeZ] = autoExplodeVector(
      x,
      y,
      z,
      l.explodeX,
      l.explodeY,
      l.explodeZ
    );
    const safeProfile = l.profile.map((v, i) =>
      i % 2 === 0 ? clamp(v, 0.005, 8) : clamp(v, -8, 8)
    );
    return { ...l, x, y, z, profile: safeProfile, explodeX, explodeY, explodeZ };
  });

  const tubes = raw.tubes.map((t) => {
    const safePts = t.points.map((v) => clamp(v, -MAX_COORD, MAX_COORD));
    let cx = 0;
    let cy = 0;
    let cz = 0;
    const count = Math.floor(safePts.length / 3);
    for (let i = 0; i < count; i++) {
      cx += safePts[i * 3];
      cy += safePts[i * 3 + 1];
      cz += safePts[i * 3 + 2];
    }
    if (count > 0) {
      cx /= count;
      cy /= count;
      cz /= count;
    }
    const [explodeX, explodeY, explodeZ] = autoExplodeVector(
      cx,
      cy,
      cz,
      t.explodeX,
      t.explodeY,
      t.explodeZ
    );
    return {
      ...t,
      points: safePts,
      radius: clamp(t.radius, 0.015, 0.6),
      explodeX,
      explodeY,
      explodeZ,
    };
  });

  const groups = raw.groups.map((g) => {
    const x = clamp(g.x, -MAX_COORD, MAX_COORD);
    const y = clamp(g.y, -MAX_COORD, MAX_COORD);
    const z = clamp(g.z, -MAX_COORD, MAX_COORD);
    const [explodeX, explodeY, explodeZ] = autoExplodeVector(
      x,
      y,
      z,
      g.explodeX,
      g.explodeY,
      g.explodeZ
    );
    return { ...g, x, y, z, explodeX, explodeY, explodeZ };
  });

  const arrays = raw.arrays.map((a) => ({
    ...a,
    radius: clamp(a.radius, 0, MAX_COORD),
    spacing: clamp(a.spacing, 0.05, 6),
    sx: clamp(a.sx, MIN_SCALE, MAX_SCALE),
    sy: clamp(a.sy, MIN_SCALE, MAX_SCALE),
    sz: clamp(a.sz, MIN_SCALE, MAX_SCALE),
    explodeDist: clamp(a.explodeDist, 0, 6),
  }));

  // Estimate lowest Y across structural parts to avoid sinking under the grid floor
  let minY = Infinity;
  for (const p of parts) {
    const approxHalf = p.shape === "torus" || p.shape === "ring" ? p.sy * 0.12 : p.sy * 0.5;
    minY = Math.min(minY, p.y - approxHalf);
  }
  const yLift = Number.isFinite(minY) && minY < FLOOR_Y_LIMIT ? Math.min(2.5, FLOOR_Y_LIMIT - minY) : 0;

  if (yLift > 0.05) {
    return {
      ...raw,
      parts: parts.map((p) => ({ ...p, y: Number((p.y + yLift).toFixed(3)) })),
      lathes: lathes.map((l) => ({ ...l, y: Number((l.y + yLift).toFixed(3)) })),
      tubes: tubes.map((t) => ({
        ...t,
        points: t.points.map((v, idx) => (idx % 3 === 1 ? Number((v + yLift).toFixed(3)) : v)),
      })),
      groups: groups.map((g) => ({ ...g, y: Number((g.y + yLift).toFixed(3)) })),
      arrays,
    };
  }

  return {
    ...raw,
    parts,
    lathes,
    tubes,
    groups,
    arrays,
  };
}

/**
 * Surgically updates position, rotation, or scale arguments in an OpenUI Lang statement
 * matching `targetId` for HoloPart, HoloLathe, or HoloGroup when the user drags the 3D gizmo.
 */
export function patchObjectTransformInCode(
  code: string,
  targetId: string,
  patch: {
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
): string {
  const fmt = (n: number) => Number(n.toFixed(2)).toString();
  const lines = code.split(/\r?\n/);

  const splitTopLevelArgs = (argStr: string): string[] => {
    const args: string[] = [];
    let depth = 0;
    let inQuote = false;
    let start = 0;
    for (let i = 0; i < argStr.length; i++) {
      const ch = argStr[i];
      if (ch === '"' && argStr[i - 1] !== "\\") {
        inQuote = !inQuote;
      } else if (!inQuote) {
        if (ch === "[" || ch === "(") depth++;
        else if (ch === "]" || ch === ")") depth--;
        else if (ch === "," && depth === 0) {
          args.push(argStr.slice(start, i).trim());
          start = i + 1;
        }
      }
    }
    args.push(argStr.slice(start).trim());
    return args;
  };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const match = line.match(/^(\s*[A-Za-z_]\w*\s*=\s*(HoloPart|HoloLathe|HoloGroup)\()(.+)\)(\s*)$/);
    if (!match) continue;
    const [, prefix, typeName, argBody, suffix] = match;
    const args = splitTopLevelArgs(argBody);
    const idArg = args[0]?.replace(/^"|"$/g, "");
    if (idArg !== targetId) continue;

    if (typeName === "HoloPart" && args.length >= 13) {
      if (patch.x !== undefined) args[4] = fmt(patch.x);
      if (patch.y !== undefined) args[5] = fmt(patch.y);
      if (patch.z !== undefined) args[6] = fmt(patch.z);
      if (patch.rx !== undefined) args[7] = fmt(patch.rx);
      if (patch.ry !== undefined) args[8] = fmt(patch.ry);
      if (patch.rz !== undefined) args[9] = fmt(patch.rz);
      if (patch.sx !== undefined) args[10] = fmt(Math.max(0.05, patch.sx));
      if (patch.sy !== undefined) args[11] = fmt(Math.max(0.05, patch.sy));
      if (patch.sz !== undefined) args[12] = fmt(Math.max(0.05, patch.sz));
    } else if (typeName === "HoloLathe" && args.length >= 11) {
      if (patch.x !== undefined) args[5] = fmt(patch.x);
      if (patch.y !== undefined) args[6] = fmt(patch.y);
      if (patch.z !== undefined) args[7] = fmt(patch.z);
      if (patch.rx !== undefined) args[8] = fmt(patch.rx);
      if (patch.ry !== undefined) args[9] = fmt(patch.ry);
      if (patch.rz !== undefined) args[10] = fmt(patch.rz);
    } else if (typeName === "HoloGroup" && args.length >= 8) {
      if (patch.x !== undefined) args[2] = fmt(patch.x);
      if (patch.y !== undefined) args[3] = fmt(patch.y);
      if (patch.z !== undefined) args[4] = fmt(patch.z);
      if (patch.rx !== undefined) args[5] = fmt(patch.rx);
      if (patch.ry !== undefined) args[6] = fmt(patch.ry);
      if (patch.rz !== undefined) args[7] = fmt(patch.rz);
    } else {
      return code;
    }

    lines[i] = `${prefix}${args.join(", ")})${suffix}`;
    return lines.join("\n");
  }

  return code;
}

/**
 * Evaluates a HoloMetric live readout given active control parameter values.
 */
export function evaluateMetricValue(
  baseValue: number,
  scaleParam: string,
  scaleFactor: number,
  params: { explode: number; speed: number; bloom: number; wireframe: number; autoRotate: number }
): number {
  let factor = 1;
  if (scaleParam === "speed") {
    factor = 1 + (params.speed - 1) * scaleFactor;
  } else if (scaleParam === "explode") {
    factor = 1 + params.explode * scaleFactor;
  } else if (scaleParam === "bloom") {
    factor = 1 + (params.bloom - 0.45) * scaleFactor;
  } else if (scaleParam === "wireframe") {
    factor = 1 + params.wireframe * scaleFactor;
  }
  const result = baseValue * Math.max(0.05, factor);
  return Math.abs(result) >= 100 ? Math.round(result) : Number(result.toFixed(1));
}
