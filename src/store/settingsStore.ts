export type HoloThemeId = "carbon" | "light" | "blueprint" | "gold";
export type StreamSpeedId = "cinematic" | "fast" | "instant";

export type ProviderPresetId =
  | "openui-gateway"
  | "gemini-byok"
  | "openrouter"
  | "openai"
  | "groq"
  | "deepseek"
  | "anthropic"
  | "together"
  | "mistral"
  | "ollama-custom";

export interface ProviderPresetMeta {
  id: ProviderPresetId;
  label: string;
  baseUrl: string;
  defaultModel: string;
  suggestedModels: string[];
  protocol: "openai" | "gemini-native" | "anthropic";
  keyPlaceholder: string;
  helperNote: string;
}

export const PROVIDER_PRESETS: ProviderPresetMeta[] = [
  {
    id: "openui-gateway",
    label: "OpenUI Gateway",
    baseUrl: "https://api.thesys.dev/v1",
    defaultModel: "google/gemini-3.6-flash-free",
    suggestedModels: [
      "google/gemini-3.6-flash-free",
      "openai/gpt-4o-mini",
      "anthropic/claude-3.5-haiku",
    ],
    protocol: "openai",
    keyPlaceholder: "sk-th-...",
    helperNote: "Free *-free models work immediately from the browser on Cloudflare Pages.",
  },
  {
    id: "gemini-byok",
    label: "Google Gemini (BYOK)",
    baseUrl: "https://generativelanguage.googleapis.com/v1beta",
    defaultModel: "gemini-2.5-flash",
    suggestedModels: ["gemini-2.5-flash", "gemini-2.5-pro", "gemini-2.0-flash"],
    protocol: "gemini-native",
    keyPlaceholder: "AIza...",
    helperNote: "Direct browser-to-Gemini streaming using your own Gemini API key.",
  },
  {
    id: "openrouter",
    label: "OpenRouter",
    baseUrl: "https://openrouter.ai/api/v1",
    defaultModel: "google/gemini-2.5-flash",
    suggestedModels: [
      "google/gemini-2.5-flash",
      "anthropic/claude-3.7-sonnet",
      "openai/gpt-4o-mini",
    ],
    protocol: "openai",
    keyPlaceholder: "sk-or-v1-...",
    helperNote: "Unified gateway supporting hundreds of models with CORS enabled.",
  },
  {
    id: "openai",
    label: "OpenAI",
    baseUrl: "https://api.openai.com/v1",
    defaultModel: "gpt-4o-mini",
    suggestedModels: ["gpt-4o-mini", "gpt-4o", "o3-mini"],
    protocol: "openai",
    keyPlaceholder: "sk-...",
    helperNote: "Direct OpenAI Chat Completions streaming.",
  },
  {
    id: "groq",
    label: "Groq",
    baseUrl: "https://api.groq.com/openai/v1",
    defaultModel: "llama-3.3-70b-versatile",
    suggestedModels: [
      "llama-3.3-70b-versatile",
      "meta-llama/llama-4-scout-17b-16e-instruct",
      "qwen-qwq-32b",
    ],
    protocol: "openai",
    keyPlaceholder: "gsk_...",
    helperNote: "Ultra-low-latency LPU inference for fast OpenUI streaming.",
  },
  {
    id: "deepseek",
    label: "DeepSeek",
    baseUrl: "https://api.deepseek.com/v1",
    defaultModel: "deepseek-chat",
    suggestedModels: ["deepseek-chat", "deepseek-reasoner"],
    protocol: "openai",
    keyPlaceholder: "sk-...",
    helperNote: "OpenAI-compatible DeepSeek streaming endpoint.",
  },
  {
    id: "anthropic",
    label: "Anthropic Claude",
    baseUrl: "https://api.anthropic.com/v1",
    defaultModel: "claude-sonnet-4-20250514",
    suggestedModels: ["claude-sonnet-4-20250514", "claude-3-5-haiku-latest"],
    protocol: "anthropic",
    keyPlaceholder: "sk-ant-...",
    helperNote: "Direct browser streaming via Anthropic Messages API.",
  },
  {
    id: "together",
    label: "Together AI",
    baseUrl: "https://api.together.xyz/v1",
    defaultModel: "meta-llama/Llama-3.3-70B-Instruct-Turbo",
    suggestedModels: [
      "meta-llama/Llama-3.3-70B-Instruct-Turbo",
      "Qwen/Qwen2.5-Coder-32B-Instruct",
    ],
    protocol: "openai",
    keyPlaceholder: "...",
    helperNote: "OpenAI-compatible open-weights model endpoint.",
  },
  {
    id: "mistral",
    label: "Mistral",
    baseUrl: "https://api.mistral.ai/v1",
    defaultModel: "mistral-large-latest",
    suggestedModels: ["mistral-large-latest", "codestral-latest", "mistral-small-latest"],
    protocol: "openai",
    keyPlaceholder: "...",
    helperNote: "Direct Mistral AI streaming endpoint.",
  },
  {
    id: "ollama-custom",
    label: "Local Ollama / Custom",
    baseUrl: "http://localhost:11434/v1",
    defaultModel: "llama3.1",
    suggestedModels: ["llama3.1", "qwen2.5-coder:14b", "gemma3:12b"],
    protocol: "openai",
    keyPlaceholder: "Optional (not required for Ollama)",
    helperNote: "Connect any local Ollama, LM Studio, or OpenAI-compatible server.",
  },
];

export interface ThemeMeta {
  id: HoloThemeId;
  name: string;
  desc: string;
  isDark: boolean;
  swatches: [string, string, string];
}

export const THEME_LIST: ThemeMeta[] = [
  {
    id: "carbon",
    name: "Carbon Slate",
    desc: "Matte carbon-slate studio with luminous cyan accents",
    isDark: true,
    swatches: ["#0B0F17", "#171E2E", "#06B6D4"],
  },
  {
    id: "light",
    name: "Mineral Light",
    desc: "Minimalist architectural off-white studio with soft shadows",
    isDark: false,
    swatches: ["#F4F7FA", "#FFFFFF", "#0891B2"],
  },
  {
    id: "blueprint",
    name: "Blueprint CAD",
    desc: "Technical drafting navy with precision cyan gridlines",
    isDark: true,
    swatches: ["#071324", "#0E223D", "#22D3EE"],
  },
  {
    id: "gold",
    name: "Obsidian Gold",
    desc: "Deep obsidian chamber with warm titanium-gold accents",
    isDark: true,
    swatches: ["#0B0B0F", "#16161D", "#F59E0B"],
  },
];

export const STREAM_SPEED_META: Record<
  StreamSpeedId,
  { id: StreamSpeedId; label: string; detail: string; lineDelayMs: number }
> = {
  cinematic: {
    id: "cinematic",
    label: "Cinematic",
    detail: "25ms / line",
    lineDelayMs: 25,
  },
  fast: {
    id: "fast",
    label: "Fast",
    detail: "10ms / line",
    lineDelayMs: 10,
  },
  instant: {
    id: "instant",
    label: "Instant",
    detail: "No delay",
    lineDelayMs: 0,
  },
};

export interface StudioSettings {
  provider: ProviderPresetId;
  baseUrl: string;
  apiKey: string;
  model: string;
  temperature: number;
  theme: HoloThemeId;
  streamSpeed: StreamSpeedId;
  groundGrid: boolean;
  autoRotate: boolean;
  wireframe: boolean;
  bloom: boolean;
}

const STORAGE_KEY = "hololab_settings_v2";

export const DEFAULT_SETTINGS: StudioSettings = {
  provider: "openui-gateway",
  baseUrl: "https://api.thesys.dev/v1",
  apiKey: "",
  model: "google/gemini-3.6-flash-free",
  temperature: 0.4,
  theme: "carbon",
  streamSpeed: "cinematic",
  groundGrid: true,
  autoRotate: true,
  wireframe: false,
  bloom: true,
};

export function getProviderPreset(id: ProviderPresetId): ProviderPresetMeta {
  return (
    PROVIDER_PRESETS.find((p) => p.id === id) ?? PROVIDER_PRESETS[0]
  );
}

export function getThemeMeta(id: HoloThemeId): ThemeMeta {
  return THEME_LIST.find((t) => t.id === id) ?? THEME_LIST[0];
}

export function loadStudioSettings(): StudioSettings {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_SETTINGS };
    const parsed = JSON.parse(raw) as Partial<StudioSettings>;

    const validTheme: HoloThemeId =
      parsed.theme === "light" ||
      parsed.theme === "blueprint" ||
      parsed.theme === "gold" ||
      parsed.theme === "carbon"
        ? parsed.theme
        : DEFAULT_SETTINGS.theme;

    const validSpeed: StreamSpeedId =
      parsed.streamSpeed === "fast" ||
      parsed.streamSpeed === "instant" ||
      parsed.streamSpeed === "cinematic"
        ? parsed.streamSpeed
        : DEFAULT_SETTINGS.streamSpeed;

    const validProvider = PROVIDER_PRESETS.some((p) => p.id === parsed.provider)
      ? (parsed.provider as ProviderPresetId)
      : DEFAULT_SETTINGS.provider;

    const preset = getProviderPreset(validProvider);

    return {
      provider: validProvider,
      baseUrl:
        typeof parsed.baseUrl === "string" && parsed.baseUrl.trim()
          ? parsed.baseUrl.trim()
          : preset.baseUrl,
      apiKey: typeof parsed.apiKey === "string" ? parsed.apiKey : "",
      model:
        typeof parsed.model === "string" && parsed.model.trim()
          ? parsed.model.trim()
          : preset.defaultModel,
      temperature:
        typeof parsed.temperature === "number" &&
        parsed.temperature >= 0 &&
        parsed.temperature <= 1
          ? Math.round(parsed.temperature * 100) / 100
          : DEFAULT_SETTINGS.temperature,
      theme: validTheme,
      streamSpeed: validSpeed,
      groundGrid:
        typeof parsed.groundGrid === "boolean"
          ? parsed.groundGrid
          : DEFAULT_SETTINGS.groundGrid,
      autoRotate:
        typeof parsed.autoRotate === "boolean"
          ? parsed.autoRotate
          : DEFAULT_SETTINGS.autoRotate,
      wireframe:
        typeof parsed.wireframe === "boolean"
          ? parsed.wireframe
          : DEFAULT_SETTINGS.wireframe,
      bloom:
        typeof parsed.bloom === "boolean" ? parsed.bloom : DEFAULT_SETTINGS.bloom,
    };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveStudioSettings(settings: StudioSettings): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // ignore storage quota restrictions
  }
}
