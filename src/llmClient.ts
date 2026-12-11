import { buildHoloSystemPrompt } from "./library";

export type LiveProviderMode = "builtin-gemini" | "custom-endpoint";
export type HoloThemeId = "neon" | "light" | "gold";

export interface LiveApiConfig {
  mode: LiveProviderMode;
  baseUrl: string;
  model: string;
  apiKey: string;
  streamSpeedMs: number;
  theme: HoloThemeId;
}

const STORAGE_KEY = "hololab_settings_v3";

export const DEFAULT_LIVE_CONFIG: LiveApiConfig = {
  mode: "custom-endpoint",
  baseUrl: "https://api.thesys.dev/v1",
  model: "google/gemini-3.6-flash-free",
  apiKey: "",
  streamSpeedMs: 22,
  theme: "neon",
};

export function loadLiveConfig(): LiveApiConfig {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_LIVE_CONFIG };
    const parsed = JSON.parse(raw) as Partial<LiveApiConfig>;
    const theme: HoloThemeId =
      parsed.theme === "light" || parsed.theme === "gold" ? parsed.theme : "neon";
    return {
      mode: parsed.mode === "custom-endpoint" ? "custom-endpoint" : "builtin-gemini",
      baseUrl:
        typeof parsed.baseUrl === "string" && parsed.baseUrl.trim()
          ? parsed.baseUrl.trim()
          : DEFAULT_LIVE_CONFIG.baseUrl,
      model:
        typeof parsed.model === "string" && parsed.model.trim()
          ? parsed.model.trim()
          : DEFAULT_LIVE_CONFIG.model,
      apiKey: typeof parsed.apiKey === "string" ? parsed.apiKey : "",
      streamSpeedMs:
        typeof parsed.streamSpeedMs === "number" &&
        parsed.streamSpeedMs >= 8 &&
        parsed.streamSpeedMs <= 80
          ? parsed.streamSpeedMs
          : DEFAULT_LIVE_CONFIG.streamSpeedMs,
      theme,
    };
  } catch {
    return { ...DEFAULT_LIVE_CONFIG };
  }
}

export function saveLiveConfig(config: LiveApiConfig): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
  } catch {
    // ignore storage quota issues
  }
}

export function sanitizeOpenUIStream(raw: string): string {
  // Strip markdown code fences or stray leading commentary before `root =`
  let cleaned = raw
    .replace(/^```(?:openui|openui-lang|txt|text)?\s*\n?/i, "")
    .replace(/\n?```\s*$/i, "");

  const rootIdx = cleaned.indexOf("root =");
  if (rootIdx > 0 && rootIdx < 160) {
    cleaned = cleaned.slice(rootIdx);
  }
  return cleaned;
}

export interface StreamGenerationOptions {
  prompt: string;
  config: LiveApiConfig;
  signal?: AbortSignal;
  onChunk: (accumulatedClean: string, delta: string) => void;
}

export async function testLiveConnection(
  config: Pick<LiveApiConfig, "mode" | "baseUrl" | "model" | "apiKey">
): Promise<{ ok: boolean; message: string; latencyMs?: number }> {
  const res = await fetch("/api/test-connection", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(config),
  });
  const data = (await res.json()) as { ok: boolean; message: string; latencyMs?: number };
  return data;
}

export async function streamOpenUIGeneration(
  options: StreamGenerationOptions
): Promise<string> {
  const systemPrompt = buildHoloSystemPrompt();
  const isCustom = options.config.mode === "custom-endpoint";
  const endpoint = isCustom ? "/api/custom-generate" : "/api/generate";

  const response = await fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(
      isCustom
        ? {
            prompt: options.prompt,
            systemPrompt,
            baseUrl: options.config.baseUrl,
            model: options.config.model,
            apiKey: options.config.apiKey,
          }
        : {
            prompt: options.prompt,
            systemPrompt,
          }
    ),
    signal: options.signal,
  });

  if (!response.ok) {
    const errText = await response.text().catch(() => response.statusText);
    throw new Error(`Generation failed (${response.status}): ${errText}`);
  }

  if (!response.body) {
    throw new Error("Streaming body unavailable from server.");
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let rawAccumulated = "";

  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });

    const events = buffer.split("\n\n");
    buffer = events.pop() ?? "";

    for (const block of events) {
      for (const line of block.split("\n")) {
        if (!line.startsWith("data:")) continue;
        const jsonStr = line.slice(5).trim();
        if (!jsonStr) continue;
        const payload = JSON.parse(jsonStr) as {
          delta?: string;
          done?: boolean;
          error?: string;
        };
        if (payload.error) {
          throw new Error(payload.error);
        }
        if (payload.delta) {
          rawAccumulated += payload.delta;
          options.onChunk(sanitizeOpenUIStream(rawAccumulated), payload.delta);
        }
      }
    }
  }

  return sanitizeOpenUIStream(rawAccumulated);
}
