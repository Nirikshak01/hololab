import { buildHoloSystemPrompt } from "./library";
import { getProviderPreset, type StudioSettings } from "./store/settingsStore";

export class NeedsApiKeyError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "NeedsApiKeyError";
  }
}

export function sanitizeOpenUIStream(raw: string): string {
  let cleaned = raw
    .replace(/^```(?:openui|openui-lang|txt|text)?\s*\n?/i, "")
    .replace(/\n?```\s*$/i, "");

  const rootIdx = cleaned.indexOf("root =");
  if (rootIdx > 0 && rootIdx < 240) {
    cleaned = cleaned.slice(rootIdx);
  }
  return cleaned;
}

export function normalizeBaseUrl(raw: string): string {
  return raw.trim().replace(/\/+$/, "");
}

export function buildOpenAIEndpointUrl(
  baseUrl: string,
  suffix: "/models" | "/chat/completions"
): string {
  let clean = normalizeBaseUrl(baseUrl);
  // Strip accidental trailing endpoint suffix if user pasted the full URL
  clean = clean
    .replace(/\/chat\/completions$/i, "")
    .replace(/\/models$/i, "")
    .replace(/\/+$/, "");
  // Avoid duplicating /v1 when a provider base already includes /v1 or /v1beta
  return `${clean}${suffix}`;
}

export function parseModelsPayload(payload: unknown): string[] {
  const collected: string[] = [];
  if (Array.isArray(payload)) {
    for (const item of payload) {
      if (typeof item === "string") collected.push(item.trim());
      else if (item && typeof item === "object") {
        const rec = item as { id?: unknown; name?: unknown };
        if (typeof rec.id === "string") collected.push(rec.id.trim());
        else if (typeof rec.name === "string") {
          collected.push(rec.name.trim().replace(/^models\//, ""));
        }
      }
    }
  } else if (payload && typeof payload === "object") {
    const obj = payload as {
      data?: Array<{ id?: unknown; name?: unknown }>;
      models?: Array<{
        id?: unknown;
        name?: unknown;
        supportedGenerationMethods?: unknown;
      }>;
    };
    if (Array.isArray(obj.data)) {
      for (const m of obj.data) {
        if (typeof m?.id === "string") collected.push(m.id.trim());
        else if (typeof m?.name === "string") {
          collected.push(m.name.trim().replace(/^models\//, ""));
        }
      }
    }
    if (Array.isArray(obj.models)) {
      for (const m of obj.models) {
        const methods = Array.isArray(m?.supportedGenerationMethods)
          ? (m.supportedGenerationMethods as unknown[])
          : null;
        if (methods && !methods.includes("generateContent")) continue;
        if (typeof m?.id === "string") collected.push(m.id.trim());
        else if (typeof m?.name === "string") {
          collected.push(m.name.trim().replace(/^models\//, ""));
        }
      }
    }
  }
  return Array.from(new Set(collected.filter(Boolean))).sort((a, b) =>
    a.localeCompare(b)
  );
}

export function isEventStreamContentType(contentType: string | null): boolean {
  if (!contentType) return false;
  return contentType.toLowerCase().includes("text/event-stream");
}

function isHtmlContentType(contentType: string | null): boolean {
  if (!contentType) return false;
  return contentType.toLowerCase().includes("text/html");
}

function buildUserPrompt(params: {
  prompt: string;
  mode: "new" | "edit";
  currentCode?: string;
}): string {
  if (params.mode === "edit" && params.currentCode?.trim()) {
    return `Modify the existing 3D holographic OpenUI Lang scene below according to this request: "${params.prompt.trim()}".

Existing OpenUI Lang scene:
${params.currentCode.trim()}

Rules:
- Return the COMPLETE updated OpenUI Lang script starting with \`root = HoloScene(...)\`.
- Preserve untouched parts/IDs where sensible and apply the requested additions, removals, geometry, color, or material changes cleanly.
- Output ONLY raw OpenUI Lang statements, no markdown fences or commentary.`;
  }

  return `Generate a complete, detailed 3D holographic OpenUI Lang scene for: "${params.prompt.trim()}".
Remember:
- Output ONLY raw OpenUI Lang statements, one per line. No markdown fences or prose.
- Line 1 MUST be: root = HoloScene(title, subtitle, themeColor, cameraDist, [parts...], [rings...], [particles...], [controls...], [callouts...])
- Include 16 to 22 interlocking HoloPart statements, 2 to 4 HoloRing statements, 1 to 2 HoloParticles statements, 5 HoloControl statements (explode, speed, bloom, wireframe, autoRotate), and 5 to 7 HoloCallout statements.`;
}

function splitDataUrl(dataUrl: string): { mimeType: string; base64: string } | null {
  const match = /^data:([^;]+);base64,(.+)$/.exec(dataUrl);
  if (!match) return null;
  return { mimeType: match[1], base64: match[2] };
}

export async function fetchProviderModels(
  settings: Pick<StudioSettings, "provider" | "baseUrl" | "apiKey">
): Promise<string[]> {
  const preset = getProviderPreset(settings.provider);
  const base = normalizeBaseUrl(settings.baseUrl || preset.baseUrl);
  const key = settings.apiKey.trim();

  if (preset.protocol === "gemini-native") {
    if (!key) throw new NeedsApiKeyError("Enter your Gemini API key first to fetch models.");
    const url = `${base.replace(/\/models$/i, "")}/models?key=${encodeURIComponent(key)}&pageSize=1000`;
    let res: Response;
    try {
      res = await fetch(url, { method: "GET" });
    } catch {
      throw new Error("Network error reaching Gemini /models endpoint. Check your connection or Base URL.");
    }
    if (!res.ok) {
      throw new Error(`Gemini models endpoint returned HTTP ${res.status}. Verify your API key.`);
    }
    if (isHtmlContentType(res.headers.get("content-type"))) {
      throw new Error("Endpoint returned HTML instead of JSON. Verify the Base URL.");
    }
    const data: unknown = await res.json();
    const models = parseModelsPayload(data);
    if (models.length === 0) {
      throw new Error("Endpoint returned 0 compatible Gemini models.");
    }
    return models;
  }

  if (preset.protocol === "anthropic") {
    if (!key) throw new NeedsApiKeyError("Enter your Anthropic API key first to fetch models.");
    let res: Response;
    try {
      res = await fetch(buildOpenAIEndpointUrl(base, "/models"), {
        method: "GET",
        headers: {
          "x-api-key": key,
          "anthropic-version": "2023-06-01",
          "anthropic-dangerous-direct-browser-access": "true",
        },
      });
    } catch {
      throw new Error("Network/CORS error reaching Anthropic /models endpoint.");
    }
    if (!res.ok) {
      throw new Error(`Anthropic models endpoint returned HTTP ${res.status}. Verify your API key.`);
    }
    if (isHtmlContentType(res.headers.get("content-type"))) {
      throw new Error("Endpoint returned HTML instead of JSON. Verify the Base URL.");
    }
    const data: unknown = await res.json();
    const models = parseModelsPayload(data);
    if (models.length === 0) {
      throw new Error("Anthropic returned 0 models for this key.");
    }
    return models;
  }

  // OpenAI-compatible /models (OpenUI Gateway, OpenRouter, OpenAI, Groq, DeepSeek, Together, Mistral, Ollama, LM Studio, Custom)
  const headers: Record<string, string> = {};
  if (key) headers.Authorization = `Bearer ${key}`;
  if (base.includes("openrouter.ai")) {
    headers["HTTP-Referer"] = window.location.origin;
    headers["X-Title"] = "HoloLab Studio";
  }

  let res: Response;
  try {
    res = await fetch(buildOpenAIEndpointUrl(base, "/models"), {
      method: "GET",
      headers,
    });
  } catch {
    throw new Error(
      "Could not reach /models (network or CORS blocked). Check the Base URL and browser access settings."
    );
  }
  if (!res.ok) {
    if (res.status === 401 || res.status === 403) {
      throw new NeedsApiKeyError(
        `Authentication failed (HTTP ${res.status}). Check your ${preset.label} API key.`
      );
    }
    throw new Error(
      `Endpoint /models returned HTTP ${res.status}. Verify Base URL and API key.`
    );
  }
  if (isHtmlContentType(res.headers.get("content-type"))) {
    throw new Error(
      "Endpoint returned HTML instead of JSON. Check your API Base URL (e.g. include /v1)."
    );
  }
  const data: unknown = await res.json();
  const ids = parseModelsPayload(data);
  if (ids.length === 0) {
    throw new Error("Endpoint responded successfully but returned 0 models.");
  }
  return ids;
}

export interface StreamGenerationOptions {
  prompt: string;
  mode: "new" | "edit";
  currentCode?: string;
  imageDataUrl?: string;
  settings: StudioSettings;
  signal?: AbortSignal;
  onChunk: (accumulatedClean: string, delta: string) => void;
}

async function readSseStream(
  body: ReadableStream<Uint8Array>,
  onEventData: (jsonStr: string) => void
): Promise<void> {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });

    const lines = buffer.split("\n");
    buffer = lines.pop() ?? "";

    for (const rawLine of lines) {
      const line = rawLine.trim();
      if (!line.startsWith("data:")) continue;
      const dataStr = line.slice(5).trim();
      if (!dataStr || dataStr === "[DONE]") continue;
      onEventData(dataStr);
    }
  }
}

async function streamDirectOpenAI(
  options: StreamGenerationOptions,
  systemPrompt: string,
  userPrompt: string
): Promise<string> {
  const { settings } = options;
  const preset = getProviderPreset(settings.provider);
  const base = normalizeBaseUrl(settings.baseUrl || preset.baseUrl);
  const key = settings.apiKey.trim();

  if (!key && settings.provider !== "ollama-custom") {
    throw new NeedsApiKeyError(
      `Add your ${preset.label} API key in Settings to stream directly from the browser.`
    );
  }

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };
  if (key) headers.Authorization = `Bearer ${key}`;
  if (base.includes("openrouter.ai")) {
    headers["HTTP-Referer"] = window.location.origin;
    headers["X-Title"] = "HoloLab Studio";
  }

  const userContent = options.imageDataUrl
    ? [
        { type: "text", text: userPrompt },
        { type: "image_url", image_url: { url: options.imageDataUrl } },
      ]
    : userPrompt;

  const response = await fetch(buildOpenAIEndpointUrl(base, "/chat/completions"), {
    method: "POST",
    headers,
    body: JSON.stringify({
      model: settings.model.trim() || preset.defaultModel,
      temperature: settings.temperature,
      stream: true,
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userContent },
      ],
    }),
    signal: options.signal,
  });

  if (!response.ok) {
    const errText = await response.text().catch(() => response.statusText);
    if (response.status === 401 || response.status === 403) {
      throw new NeedsApiKeyError(
        `Authentication failed (${response.status}). Check your ${preset.label} API key in Settings.`
      );
    }
    throw new Error(`${preset.label} error (${response.status}): ${errText.slice(0, 260)}`);
  }

  if (!response.body) {
    throw new Error("Streaming body unavailable from provider.");
  }

  let rawAccumulated = "";
  await readSseStream(response.body, (jsonStr) => {
    try {
      const parsed = JSON.parse(jsonStr) as {
        choices?: Array<{ delta?: { content?: string } }>;
      };
      const delta = parsed.choices?.[0]?.delta?.content;
      if (delta) {
        rawAccumulated += delta;
        options.onChunk(sanitizeOpenUIStream(rawAccumulated), delta);
      }
    } catch {
      // ignore partial SSE JSON fragments
    }
  });

  return sanitizeOpenUIStream(rawAccumulated);
}

async function streamDirectGemini(
  options: StreamGenerationOptions,
  systemPrompt: string,
  userPrompt: string
): Promise<string> {
  const { settings } = options;
  const preset = getProviderPreset(settings.provider);
  const base = normalizeBaseUrl(settings.baseUrl || preset.baseUrl);
  const key = settings.apiKey.trim();
  if (!key) {
    throw new NeedsApiKeyError("Enter your Google Gemini API key in Settings to stream directly.");
  }

  const parts: Array<Record<string, unknown>> = [{ text: userPrompt }];
  if (options.imageDataUrl) {
    const img = splitDataUrl(options.imageDataUrl);
    if (img) {
      parts.push({ inlineData: { mimeType: img.mimeType, data: img.base64 } });
    }
  }

  const model = encodeURIComponent(settings.model.trim() || preset.defaultModel);
  const url = `${base.replace(/\/models$/i, "")}/models/${model}:streamGenerateContent?alt=sse&key=${encodeURIComponent(key)}`;

  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: systemPrompt }] },
      contents: [{ role: "user", parts }],
      generationConfig: { temperature: settings.temperature },
    }),
    signal: options.signal,
  });

  if (!response.ok || !response.body) {
    const errText = await response.text().catch(() => response.statusText);
    throw new Error(`Gemini API error (${response.status}): ${errText.slice(0, 260)}`);
  }

  let rawAccumulated = "";
  await readSseStream(response.body, (jsonStr) => {
    try {
      const parsed = JSON.parse(jsonStr) as {
        candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
      };
      const delta = parsed.candidates?.[0]?.content?.parts
        ?.map((p) => p.text ?? "")
        .join("");
      if (delta) {
        rawAccumulated += delta;
        options.onChunk(sanitizeOpenUIStream(rawAccumulated), delta);
      }
    } catch {
      // ignore partial chunk
    }
  });

  return sanitizeOpenUIStream(rawAccumulated);
}

async function streamDirectAnthropic(
  options: StreamGenerationOptions,
  systemPrompt: string,
  userPrompt: string
): Promise<string> {
  const { settings } = options;
  const preset = getProviderPreset(settings.provider);
  const base = normalizeBaseUrl(settings.baseUrl || preset.baseUrl);
  const key = settings.apiKey.trim();
  if (!key) {
    throw new NeedsApiKeyError("Enter your Anthropic API key in Settings to stream directly.");
  }

  const content: Array<Record<string, unknown>> = [];
  if (options.imageDataUrl) {
    const img = splitDataUrl(options.imageDataUrl);
    if (img) {
      content.push({
        type: "image",
        source: { type: "base64", media_type: img.mimeType, data: img.base64 },
      });
    }
  }
  content.push({ type: "text", text: userPrompt });

  const response = await fetch(`${base.replace(/\/messages$/i, "")}/messages`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": key,
      "anthropic-version": "2023-06-01",
      "anthropic-dangerous-direct-browser-access": "true",
    },
    body: JSON.stringify({
      model: settings.model.trim() || preset.defaultModel,
      max_tokens: 4096,
      temperature: settings.temperature,
      stream: true,
      system: systemPrompt,
      messages: [{ role: "user", content }],
    }),
    signal: options.signal,
  });

  if (!response.ok || !response.body) {
    const errText = await response.text().catch(() => response.statusText);
    throw new Error(`Anthropic API error (${response.status}): ${errText.slice(0, 260)}`);
  }

  let rawAccumulated = "";
  await readSseStream(response.body, (jsonStr) => {
    try {
      const parsed = JSON.parse(jsonStr) as {
        type?: string;
        delta?: { type?: string; text?: string };
      };
      if (parsed.type === "content_block_delta" && parsed.delta?.text) {
        rawAccumulated += parsed.delta.text;
        options.onChunk(sanitizeOpenUIStream(rawAccumulated), parsed.delta.text);
      }
    } catch {
      // ignore partial chunk
    }
  });

  return sanitizeOpenUIStream(rawAccumulated);
}

export async function streamOpenUIGeneration(
  options: StreamGenerationOptions
): Promise<string> {
  const systemPrompt = buildHoloSystemPrompt();
  const userPrompt = buildUserPrompt({
    prompt: options.prompt,
    mode: options.mode,
    currentCode: options.currentCode,
  });
  const preset = getProviderPreset(options.settings.provider);
  const hasKey = Boolean(options.settings.apiKey.trim());

  if (!hasKey && options.settings.provider !== "ollama-custom") {
    throw new NeedsApiKeyError(
      `No API key configured for ${preset.label}. Add a free OpenUI Gateway or BYOK key in Settings to generate live 3D assemblies.`
    );
  }

  if (preset.protocol === "gemini-native") {
    return streamDirectGemini(options, systemPrompt, userPrompt);
  }
  if (preset.protocol === "anthropic") {
    return streamDirectAnthropic(options, systemPrompt, userPrompt);
  }
  return streamDirectOpenAI(options, systemPrompt, userPrompt);
}
