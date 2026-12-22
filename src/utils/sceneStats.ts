import type { HoloPartData, PartMaterial } from "../library";

export type PresetCategory =
  | "All"
  | "Aerospace"
  | "Energy"
  | "Space"
  | "Bio-Med"
  | "Robotics"
  | "Computing"
  | "Automotive";

export interface FilterablePreset {
  id: string;
  shortLabel: string;
  title?: string;
  promptHint: string;
  category: Exclude<PresetCategory, "All">;
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant" | "system";
  content: string;
  mode?: "new" | "edit";
  imageDataUrl?: string;
  timestamp: number;
}

export interface DesignBundleV1 {
  format: "hololab-design";
  version: 1;
  title: string;
  code: string;
  chatHistory: ChatMessage[];
  exportedAt: string;
}

export type MaterialDistribution = Record<PartMaterial, number>;

export function computeMaterialDistribution(
  parts: Pick<HoloPartData, "material">[]
): MaterialDistribution {
  const counts: MaterialDistribution = {
    metallic: 0,
    hologram: 0,
    glass: 0,
    neon: 0,
    wireframe: 0,
  };
  for (const part of parts) {
    if (part.material in counts) {
      counts[part.material] += 1;
    }
  }
  return counts;
}

export function countOpenUILines(code: string): number {
  const trimmed = code.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\r?\n/).filter((line) => line.trim().length > 0).length;
}

export function filterPresets<T extends FilterablePreset>(
  presets: T[],
  query: string,
  category: PresetCategory
): T[] {
  const q = query.trim().toLowerCase();
  return presets.filter((preset) => {
    const categoryMatch = category === "All" || preset.category === category;
    if (!categoryMatch) return false;
    if (!q) return true;
    const haystack = `${preset.shortLabel} ${preset.title ?? ""} ${preset.promptHint} ${preset.category}`.toLowerCase();
    return haystack.includes(q);
  });
}

export function extractHexColors(line: string): string[] {
  const matches = line.match(/#[0-9a-fA-F]{6}\b/g);
  if (!matches) return [];
  return Array.from(new Set(matches.map((m) => m.toUpperCase())));
}

export function createDesignBundle(params: {
  title: string;
  code: string;
  chatHistory: ChatMessage[];
}): DesignBundleV1 {
  return {
    format: "hololab-design",
    version: 1,
    title: params.title.trim() || "Untitled Construct",
    code: params.code,
    chatHistory: params.chatHistory.slice(-40),
    exportedAt: new Date().toISOString(),
  };
}

export function parseDesignBundle(rawJson: string): DesignBundleV1 {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    throw new Error("Invalid JSON file. Please select a valid .hololab.json design bundle.");
  }

  if (!parsed || typeof parsed !== "object") {
    throw new Error("Design bundle must be a JSON object.");
  }

  const obj = parsed as Record<string, unknown>;
  const code = typeof obj.code === "string" ? obj.code.trim() : "";
  if (!code) {
    throw new Error("Design bundle is missing OpenUI Lang `code`.");
  }

  const title =
    typeof obj.title === "string" && obj.title.trim()
      ? obj.title.trim().slice(0, 80)
      : "Imported Construct";

  const chatHistory: ChatMessage[] = Array.isArray(obj.chatHistory)
    ? obj.chatHistory
        .filter(
          (item): item is Record<string, unknown> =>
            Boolean(item && typeof item === "object")
        )
        .map((item, idx) => ({
          id: typeof item.id === "string" ? item.id : `imported-${idx}-${Date.now()}`,
          role:
            item.role === "assistant" || item.role === "system" ? item.role : "user",
          content: typeof item.content === "string" ? item.content : "",
          mode: item.mode === "edit" ? "edit" : "new",
          imageDataUrl:
            typeof item.imageDataUrl === "string" ? item.imageDataUrl : undefined,
          timestamp: typeof item.timestamp === "number" ? item.timestamp : Date.now(),
        }))
    : [];

  return {
    format: "hololab-design",
    version: 1,
    title,
    code,
    chatHistory,
    exportedAt:
      typeof obj.exportedAt === "string" ? obj.exportedAt : new Date().toISOString(),
  };
}

export function formatRelativeTime(timestamp: number, now = Date.now()): string {
  const diffSec = Math.max(0, Math.floor((now - timestamp) / 1000));
  if (diffSec < 45) return "Just now";
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 7) return `${diffDay}d ago`;
  return new Date(timestamp).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
  });
}

export function sanitizeFilename(name: string): string {
  const clean = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
  return clean || "hololab-construct";
}
