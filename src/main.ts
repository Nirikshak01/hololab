import "./styles.css";
import {
  buildHoloSystemPrompt,
  createHoloParser,
  estimateTokenSavings,
  extractHoloScene,
  type HoloControlData,
  type HoloSceneState,
} from "./library";
import { HOLO_PRESETS, type HoloPreset } from "./presets";
import { HoloEngine, type SelectedPartProjection } from "./holoEngine";
import {
  loadLiveConfig,
  saveLiveConfig,
  streamOpenUIGeneration,
  testLiveConnection,
  type HoloThemeId,
  type LiveApiConfig,
  type LiveProviderMode,
} from "./llmClient";

const parser = createHoloParser();
const GENERATED_STORAGE_KEY = "hololab_ai_creations_v1";

interface GeneratedCreation {
  id: string;
  prompt: string;
  title: string;
  accent: string;
  code: string;
  createdAt: number;
}

interface AppRuntime {
  engine: HoloEngine;
  liveConfig: LiveApiConfig;
  activeItemId: string | null;
  generatedCreations: GeneratedCreation[];
  currentCode: string;
  currentScene: HoloSceneState | null;
  isStreaming: boolean;
  isEditMode: boolean;
  hudCollapsed: boolean;
  streamTimer: number | null;
  abortController: AbortController | null;
  selected: SelectedPartProjection | null;
  controlsSignature: string;
  userScrolledCode: boolean;
}

const THEME_META: Record<
  HoloThemeId,
  { name: string; desc: string; swatchBg: string; swatchAccent: string; swatchBorder: string }
> = {
  neon: {
    name: "Neon Cyber",
    desc: "Obsidian void with cyan holographic bloom",
    swatchBg: "#030712",
    swatchAccent: "#00f0ff",
    swatchBorder: "#0ea5e9",
  },
  light: {
    name: "Studio Light",
    desc: "Clean architectural white CAD laboratory",
    swatchBg: "#f1f5f9",
    swatchAccent: "#2563eb",
    swatchBorder: "#94a3b8",
  },
  gold: {
    name: "Obsidian Gold",
    desc: "Warm carbon noir with champagne gold rim",
    swatchBg: "#090705",
    swatchAccent: "#f59e0b",
    swatchBorder: "#d97706",
  },
};

function loadGeneratedCreations(): GeneratedCreation[] {
  try {
    const raw = localStorage.getItem(GENERATED_STORAGE_KEY);
    if (!raw) return [];
    const arr = JSON.parse(raw) as GeneratedCreation[];
    return Array.isArray(arr) ? arr.slice(0, 6) : [];
  } catch {
    return [];
  }
}

function saveGeneratedCreations(items: GeneratedCreation[]): void {
  try {
    localStorage.setItem(GENERATED_STORAGE_KEY, JSON.stringify(items.slice(0, 6)));
  } catch {
    // ignore storage errors
  }
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function highlightOpenUILine(line: string): string {
  const tokenRegex =
    /("(?:\\.|[^"\\])*")|\b(HoloScene|HoloPart|HoloRing|HoloParticles|HoloControl|HoloCallout)\b|(-?\d+(?:\.\d+)?)|([a-zA-Z_][a-zA-Z0-9_]*)(?=\s*=)|([=,()[\]])/g;

  let out = "";
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = tokenRegex.exec(line)) !== null) {
    if (match.index > lastIndex) {
      out += escapeHtml(line.slice(lastIndex, match.index));
    }

    if (match[1]) {
      out += `<span class="tok-str">${escapeHtml(match[1])}</span>`;
    } else if (match[2]) {
      out += `<span class="tok-comp">${escapeHtml(match[2])}</span>`;
    } else if (match[3]) {
      out += `<span class="tok-num">${escapeHtml(match[3])}</span>`;
    } else if (match[4]) {
      out += `<span class="tok-ident">${escapeHtml(match[4])}</span>`;
    } else if (match[5]) {
      const cls = match[5] === "=" ? "tok-eq" : "tok-punct";
      out += `<span class="${cls}">${escapeHtml(match[5])}</span>`;
    }
    lastIndex = tokenRegex.lastIndex;
  }

  if (lastIndex < line.length) {
    out += escapeHtml(line.slice(lastIndex));
  }
  return out;
}

function renderHighlightedCode(code: string, isStreaming: boolean): string {
  if (!code) {
    return `<div class="th-text-faint italic px-1 py-2">Awaiting OpenUI Lang stream...</div>`;
  }
  const lines = code.split("\n");
  return lines
    .map((line, idx) => {
      const isLast = idx === lines.length - 1;
      const cursor = isStreaming && isLast ? `<span class="stream-cursor"></span>` : "";
      return `<div class="flex leading-[1.48] hover:bg-sky-500/5 px-1 rounded-xs">
        <span class="select-none w-7 shrink-0 text-right pr-2.5 th-text-faint text-[10px]">${idx + 1}</span>
        <span class="whitespace-pre-wrap break-all flex-1">${highlightOpenUILine(line)}${cursor}</span>
      </div>`;
    })
    .join("");
}

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace("#", "").trim();
  if (clean.length !== 6) return `rgba(0, 240, 255, ${alpha})`;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  if (Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b)) {
    return `rgba(0, 240, 255, ${alpha})`;
  }
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function applyThemeAccent(sceneHex: string, theme: HoloThemeId): void {
  const root = document.documentElement;
  let accent = sceneHex;
  if (theme === "light") {
    accent = "#2563eb";
  } else if (theme === "gold") {
    accent = "#f59e0b";
  }
  root.style.setProperty("--holo-accent", accent);
  root.style.setProperty("--holo-accent-soft", hexToRgba(accent, theme === "light" ? 0.12 : 0.17));
  root.style.setProperty("--holo-accent-border", hexToRgba(accent, 0.42));
}

function buildAppShell(): void {
  const app = document.getElementById("app")!;
  app.innerHTML = `
    <!-- Top Header Band -->
    <header class="shrink-0 th-header border-b z-30">
      <div class="h-14 px-4 flex items-center justify-between gap-4">
        <!-- Custom SVG Holographic Prism Logo + HOLOLAB -->
        <div class="flex items-center gap-2.5 shrink-0">
          <div class="relative flex items-center justify-center w-8 h-8 shrink-0">
            <svg viewBox="0 0 36 36" class="w-8 h-8" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
              <defs>
                <linearGradient id="holoLogoGrad" x1="4" y1="4" x2="32" y2="32" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" style="stop-color: var(--holo-accent)" />
                  <stop offset="100%" stop-color="#3b82f6" />
                </linearGradient>
              </defs>
              <!-- Outer Holographic Hexagon -->
              <polygon
                points="18,2.5 31.2,10.2 31.2,25.8 18,33.5 4.8,25.8 4.8,10.2"
                stroke="url(#holoLogoGrad)"
                stroke-width="2"
                fill="var(--holo-accent-soft)"
              />
              <!-- Inner Isometric Cube Projection -->
              <polygon
                points="18,8.8 25.8,13.3 25.8,22.7 18,27.2 10.2,22.7 10.2,13.3"
                stroke="var(--holo-accent)"
                stroke-width="1.5"
                fill="none"
              />
              <path
                d="M18 8.8V18M18 18L25.8 13.3M18 18L10.2 13.3M18 18V27.2"
                stroke="var(--holo-accent)"
                stroke-width="1.35"
                stroke-linecap="round"
                opacity="0.85"
              />
              <!-- Core Photon Emitter -->
              <circle cx="18" cy="18" r="2.6" fill="var(--holo-accent)" />
              <circle cx="18" cy="18" r="1.15" fill="#ffffff" />
            </svg>
          </div>
          <div class="flex items-center gap-2 whitespace-nowrap">
            <span class="font-display font-bold tracking-[0.16em] text-lg th-text-primary leading-none">
              HOLOLAB
            </span>
            <span id="live-brand-dot" class="w-2 h-2 rounded-full bg-emerald-400 shrink-0" title="Live parser ready"></span>
          </div>
        </div>

        <!-- Prompt Input + Materialize -->
        <form id="prompt-form" class="flex-1 max-w-2xl flex items-center gap-2 min-w-0">
          <div class="relative flex-1 min-w-0">
            <input
              id="prompt-input"
              type="text"
              autocomplete="off"
              placeholder="Describe any 3D machine, planet, or system (e.g. 'Orbital Space Station', 'V12 Engine')..."
              class="w-full h-9 pl-3.5 pr-3 rounded-md th-input text-sm transition-colors"
            />
          </div>
          <button
            id="btn-materialize"
            type="submit"
            class="h-9 px-4 rounded-md font-display font-semibold text-xs tracking-[0.1em] uppercase whitespace-nowrap shrink-0 cursor-pointer transition-all th-cta active:scale-[0.98]"
          >
            Materialize
          </button>
        </form>

        <!-- Right Action Controls: Quick Theme + LIVE API + Settings -->
        <div class="flex items-center gap-2 shrink-0">
          <!-- 3-Theme Quick Switcher -->
          <div
            id="theme-quick-bar"
            class="hidden lg:flex items-center p-0.5 rounded-md border th-border"
            style="background: var(--bg-input);"
            role="group"
            aria-label="Theme switcher"
          >
            <button
              data-theme-pick="neon"
              type="button"
              class="h-7 px-2.5 rounded text-[11px] font-mono-code whitespace-nowrap cursor-pointer transition-colors"
            >Neon</button>
            <button
              data-theme-pick="light"
              type="button"
              class="h-7 px-2.5 rounded text-[11px] font-mono-code whitespace-nowrap cursor-pointer transition-colors"
            >Light</button>
            <button
              data-theme-pick="gold"
              type="button"
              class="h-7 px-2.5 rounded text-[11px] font-mono-code whitespace-nowrap cursor-pointer transition-colors"
            >Gold</button>
          </div>

          <!-- LIVE API Status / Prompt Button -->
          <button
            id="btn-live-api"
            type="button"
            class="h-9 px-3 rounded-md font-mono-code text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors th-btn flex items-center gap-2"
            title="Live AI provider status & OpenUI Lang prompt"
          >
            <span id="api-mode-dot" class="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0"></span>
            <span id="live-api-btn-label">LIVE API</span>
          </button>

          <!-- Settings Button Right Next to LIVE API -->
          <button
            id="btn-settings"
            type="button"
            class="h-9 px-3 rounded-md font-mono-code text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors th-btn flex items-center gap-1.5"
            title="API Base URL, Model & Theme Settings"
          >
            <svg class="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <circle cx="12" cy="12" r="3" />
              <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.6.85 1 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
            </svg>
            <span>Settings</span>
          </button>
        </div>
      </div>

      <!-- Preset & AI-Generated Creations Preview Strip -->
      <div class="h-10 px-4 border-t th-subbar flex items-center justify-between gap-4 overflow-x-auto holo-scroll">
        <div id="preset-bar" class="flex items-center gap-1.5 shrink-0"></div>
        <div class="hidden xl:flex items-center gap-2.5 text-xs font-mono-code th-text-muted whitespace-nowrap shrink-0">
          <span id="header-part-summary">0 parts · 0 rings · 0 emitters</span>
          <span class="th-text-faint">/</span>
          <span id="header-active-model" class="th-text-accent">Gemini 4 Flash</span>
        </div>
      </div>
    </header>

    <!-- Main 74% / 26% Split Workspace -->
    <main class="flex-1 min-h-0 flex overflow-hidden">
      <!-- Left 74% Three.js Holographic Chamber -->
      <section id="viewport-section" class="relative w-[74%] h-full min-w-0 overflow-hidden select-none" style="background: var(--bg-page);">
        <!-- Dedicated Empty WebGL Mount Container -->
        <div id="holo-canvas-mount" class="w-full h-full"></div>

        <!-- Subtle Scanline & Corner Reticle Overlay -->
        <div class="pointer-events-none absolute inset-0 holo-scanlines">
          <div class="absolute top-3 left-3 w-5 h-5 border-t border-l reticle-corner"></div>
          <div class="absolute top-3 right-3 w-5 h-5 border-t border-r reticle-corner"></div>
          <div class="absolute bottom-3 left-3 w-5 h-5 border-b border-l reticle-corner"></div>
          <div class="absolute bottom-3 right-3 w-5 h-5 border-b border-r reticle-corner"></div>
        </div>

        <!-- Top-Left Active Hologram Titleplate -->
        <div class="pointer-events-none absolute top-5 left-6 z-10 max-w-md">
          <h1 id="scene-title" class="font-display font-bold text-2xl tracking-[0.06em] th-text-primary leading-tight">
            TF-900 JET TURBINE
          </h1>
          <p id="scene-subtitle" class="text-xs th-text-secondary mt-0.5 tracking-wide">
            High-Bypass Dual-Spool Turbofan Core
          </p>
          <div class="mt-2 flex items-center gap-2 text-[11px] font-mono-code th-text-muted">
            <span id="hover-readout">Click any 3D part to inspect · Drag to orbit · Press H to toggle HUD</span>
          </div>
        </div>

        <!-- Toast / Feedback Banner -->
        <div
          id="toast-banner"
          class="hidden absolute top-5 left-1/2 -translate-x-1/2 z-30 rounded-md holo-surface-strong px-3.5 py-2 text-xs font-mono-code th-text-primary shadow-lg"
        ></div>

        <!-- Error Banner (hidden unless live AI call fails) -->
        <div
          id="error-banner"
          class="hidden absolute top-5 right-6 z-20 max-w-md rounded-md bg-rose-950/95 border border-rose-400/50 px-3.5 py-2.5 text-xs text-rose-100 shadow-lg flex items-start gap-3"
        >
          <div class="flex-1 min-w-0">
            <div class="font-display font-semibold text-rose-200 tracking-wide">Stream Error</div>
            <div id="error-banner-text" class="mt-0.5 text-rose-100/90 leading-relaxed"></div>
          </div>
          <button
            id="error-banner-close"
            type="button"
            class="text-rose-300 hover:text-white cursor-pointer font-mono-code text-sm leading-none"
            aria-label="Dismiss error"
          >×</button>
        </div>

        <!-- WebGL Context Lost Fallback -->
        <div
          id="webgl-fallback"
          class="hidden absolute inset-0 z-30 flex flex-col items-center justify-center text-center p-8"
          style="background: var(--bg-page);"
        >
          <div class="font-display text-lg font-semibold th-text-accent">WebGL Context Suspended</div>
          <p class="text-sm th-text-muted mt-1 max-w-md">
            The 3D holographic renderer lost GPU context. Reload or click Reset Camera once context restores.
          </p>
        </div>

        <!-- SVG Laser Connector Layer -->
        <svg
          id="callout-laser-svg"
          class="pointer-events-none absolute inset-0 w-full h-full z-10 hidden"
        >
          <defs>
            <filter id="laser-glow" x="-30%" y="-30%" width="160%" height="160%">
              <feGaussianBlur stdDeviation="2.2" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>
          <polyline
            id="callout-laser-line"
            fill="none"
            stroke="#00f0ff"
            stroke-width="1.6"
            stroke-dasharray="4 3"
            filter="url(#laser-glow)"
          />
          <circle id="callout-laser-dot" r="4.5" fill="#00f0ff" filter="url(#laser-glow)" />
          <circle id="callout-laser-ring" r="9" fill="none" stroke="#00f0ff" stroke-width="1.1" opacity="0.7" />
        </svg>

        <!-- Floating HoloCallout Inspection Card -->
        <div
          id="callout-card"
          class="hidden absolute top-6 right-6 z-20 w-80 rounded-lg holo-surface-strong p-4"
        >
          <div class="flex items-start justify-between gap-3">
            <div class="min-w-0">
              <div id="callout-part-meta" class="font-mono-code text-[11px] th-text-accent truncate">
                part_id · metallic · spinX
              </div>
              <h2 id="callout-title" class="font-display font-semibold text-base th-text-primary mt-0.5 leading-snug">
                Component Inspection
              </h2>
            </div>
            <button
              id="callout-close"
              type="button"
              class="w-7 h-7 rounded flex items-center justify-center th-text-muted hover:th-text-primary hover:bg-black/10 cursor-pointer shrink-0 transition-colors"
              aria-label="Close inspection card"
            >×</button>
          </div>
          <p id="callout-detail" class="mt-2.5 text-xs leading-relaxed th-text-secondary"></p>
          <div class="mt-3 pt-2.5 border-t th-border flex items-center justify-between text-[11px] font-mono-code th-text-muted">
            <span id="callout-coords">POS 0.0, 0.0, 0.0</span>
            <span id="callout-explode">EXP 0.0, 0.0, 0.0</span>
          </div>
        </div>

        <!-- Collapsible Bottom Floating HUD Dock -->
        <div
          id="hud-dock-shell"
          class="hud-dock-shell absolute bottom-4 left-1/2 -translate-x-1/2 z-20 max-w-[94%] flex flex-col items-center"
        >
          <button
            id="btn-hud-toggle"
            type="button"
            class="h-6 px-3 rounded-t-md border border-b-0 th-border text-[11px] font-mono-code th-text-secondary hover:th-text-accent cursor-pointer transition-colors whitespace-nowrap"
            style="background: var(--bg-hud);"
          >
            ▾ Hide Controls
          </button>
          <div class="holo-surface rounded-lg px-4 py-3 flex flex-wrap items-center gap-x-5 gap-y-2.5">
            <!-- Dynamic Sliders Mounted from OpenUI HoloControl Nodes -->
            <div id="dynamic-controls-bar" class="flex flex-wrap items-center gap-x-5 gap-y-2"></div>

            <!-- Divider -->
            <div class="hidden sm:block h-7 w-px" style="background: var(--border-subtle);"></div>

            <!-- Global Quick Controls -->
            <div class="flex items-center gap-1.5 shrink-0">
              <button
                id="btn-quick-explode"
                type="button"
                class="h-8 px-3 rounded-md font-mono-code text-xs cursor-pointer whitespace-nowrap transition-colors th-btn"
              >
                Explode View
              </button>
              <button
                id="btn-quick-xray"
                type="button"
                class="h-8 px-3 rounded-md font-mono-code text-xs cursor-pointer whitespace-nowrap transition-colors th-btn"
              >
                X-Ray
              </button>
              <button
                id="btn-reset-cam"
                type="button"
                class="h-8 px-3 rounded-md font-mono-code text-xs cursor-pointer whitespace-nowrap transition-colors th-btn"
              >
                Reset Camera
              </button>
            </div>
          </div>
        </div>
      </section>

      <!-- Right 26% OpenUI Lang Stream Monitor -->
      <aside class="w-[26%] min-w-[300px] h-full th-panel border-l flex flex-col overflow-hidden z-20">
        <!-- Panel Header -->
        <div class="shrink-0 px-3.5 py-2.5 border-b th-border flex items-center justify-between gap-2">
          <div class="flex items-center gap-2 min-w-0">
            <span id="stream-status-dot" class="w-2 h-2 rounded-full bg-cyan-400 shrink-0"></span>
            <h2 class="font-display font-semibold text-xs tracking-[0.12em] th-text-primary truncate">
              OPENUI LANG STREAM
            </h2>
          </div>
          <div class="flex items-center gap-2 shrink-0">
            <span id="stream-status-label" class="font-mono-code text-[11px] th-text-accent">
              READY
            </span>
            <button
              id="btn-toggle-edit"
              type="button"
              class="px-2 py-1 rounded text-[11px] font-mono-code th-btn cursor-pointer transition-colors whitespace-nowrap"
            >
              Live Edit
            </button>
          </div>
        </div>

        <!-- Live Parser Telemetry Strip -->
        <div class="shrink-0 px-3.5 py-2 border-b th-subbar grid grid-cols-3 gap-2 font-mono-code">
          <div>
            <div class="text-[10px] th-text-faint">OBJECTS</div>
            <div id="metric-objects" class="text-sm font-semibold th-text-primary">0</div>
          </div>
          <div>
            <div class="text-[10px] th-text-faint">STATEMENTS</div>
            <div id="metric-stmts" class="text-sm font-semibold th-text-primary">0</div>
          </div>
          <div>
            <div class="text-[10px] th-text-faint">VS JSON</div>
            <div id="metric-saved" class="text-sm font-semibold text-emerald-500">-65% tok</div>
          </div>
        </div>

        <!-- Syntax-Highlighted Stream Viewer -->
        <div
          id="code-stream-view"
          class="flex-1 min-h-0 overflow-y-auto holo-scroll px-2.5 py-2.5 font-mono-code text-[11px] th-code"
        ></div>

        <!-- Live Code Editor (hidden unless Live Edit toggled) -->
        <textarea
          id="code-live-editor"
          spellcheck="false"
          class="hidden flex-1 min-h-0 w-full resize-none th-code font-mono-code text-[11px] leading-relaxed p-3 focus:outline-none holo-scroll"
        ></textarea>

        <!-- Stream Footer Controls -->
        <div class="shrink-0 px-3.5 py-2.5 border-t th-subbar flex items-center justify-between gap-2">
          <div class="text-[11px] font-mono-code th-text-muted truncate" id="metric-tokens-detail">
            0 tok vs 0 JSON
          </div>
          <div class="flex items-center gap-1.5 shrink-0">
            <button
              id="btn-replay-stream"
              type="button"
              class="h-7 px-2.5 rounded text-[11px] font-mono-code th-btn cursor-pointer whitespace-nowrap transition-colors"
            >
              Replay
            </button>
            <button
              id="btn-copy-code"
              type="button"
              class="h-7 px-2.5 rounded text-[11px] font-mono-code th-btn cursor-pointer whitespace-nowrap transition-colors"
            >
              Copy
            </button>
          </div>
        </div>
      </aside>
    </main>

    <!-- SETTINGS MODAL (Base URL + Model + Test Connection + 3 Themes + Stream Speed) -->
    <div
      id="settings-modal"
      class="hidden fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4"
    >
      <div class="w-full max-w-2xl rounded-xl holo-surface-strong p-5 max-h-[90vh] flex flex-col overflow-hidden">
        <div class="flex items-center justify-between gap-4 pb-3 border-b th-border">
          <div>
            <h2 class="font-display font-bold text-lg tracking-wide th-text-primary">
              HOLOLAB Settings
            </h2>
            <p class="text-xs th-text-muted mt-0.5">
              Configure your AI API endpoint, model name, streaming speed, and 3D chamber theme.
            </p>
          </div>
          <button
            id="settings-close"
            type="button"
            class="w-8 h-8 rounded-md flex items-center justify-center th-text-muted hover:th-text-primary cursor-pointer"
            aria-label="Close settings"
          >×</button>
        </div>

        <div class="overflow-y-auto holo-scroll py-4 space-y-5 flex-1 min-h-0 pr-1">
          <!-- 1. Chamber Theme Selection (3 Top Themes) -->
          <div>
            <label class="block text-xs font-semibold th-text-secondary mb-2">
              Visual Theme (UI + 3D Chamber Lighting)
            </label>
            <div id="settings-theme-grid" class="grid grid-cols-1 sm:grid-cols-3 gap-2.5"></div>
          </div>

          <!-- 2. Live AI Provider + Base URL + Model -->
          <div class="space-y-3">
            <label class="block text-xs font-semibold th-text-secondary">
              AI Streaming Provider & Endpoint
            </label>
            <div class="grid grid-cols-2 gap-2.5">
              <button
                id="mode-btn-builtin"
                type="button"
                class="p-3 rounded-lg border text-left cursor-pointer transition-colors"
              >
                <div class="font-display font-semibold text-sm th-text-primary">Built-in Gemini 4 Flash</div>
                <div class="text-[11px] th-text-muted mt-0.5">Instant server-side streaming via /api/generate</div>
              </button>
              <button
                id="mode-btn-custom"
                type="button"
                class="p-3 rounded-lg border text-left cursor-pointer transition-colors"
              >
                <div class="font-display font-semibold text-sm th-text-primary">Custom API Endpoint</div>
                <div class="text-[11px] th-text-muted mt-0.5">OpenUI Gateway, OpenRouter, Ollama, or custom Base URL</div>
              </button>
            </div>

            <!-- Base URL + Model Form -->
            <div class="p-3.5 rounded-lg border th-border space-y-3" style="background: var(--bg-code);">
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label for="cfg-base-url" class="block text-xs th-text-secondary mb-1">API Base URL</label>
                  <input
                    id="cfg-base-url"
                    type="url"
                    placeholder="http://localhost:11434/v1"
                    class="w-full h-9 px-3 rounded-md th-input text-xs font-mono-code"
                  />
                </div>
                <div>
                  <label for="cfg-model" class="block text-xs th-text-secondary mb-1">Model Name</label>
                  <input
                    id="cfg-model"
                    type="text"
                    placeholder="google/gemini-3.6-flash-free"
                    class="w-full h-9 px-3 rounded-md th-input text-xs font-mono-code"
                  />
                </div>
              </div>

              <div>
                <label for="cfg-api-key" class="block text-xs th-text-secondary mb-1">API Key</label>
                <input
                  id="cfg-api-key"
                  type="password"
                  autocomplete="off"
                  placeholder="sk-th-... (OpenUI Gateway) / sk-or-... / sk-..."
                  class="w-full h-9 px-3 rounded-md th-input text-xs font-mono-code"
                />
                <p class="text-[10px] th-text-faint mt-1">
                  Stored in your browser's localStorage and forwarded per request through the local relay. Not bundled into client code.
                </p>
              </div>

              <!-- Quick Gateway Presets + Test Connection -->
              <div class="flex flex-wrap items-center justify-between gap-2 pt-1">
                <div class="flex flex-wrap items-center gap-1.5 text-[11px] font-mono-code">
                  <span class="th-text-faint">Quick fill:</span>
                  <button type="button" data-fill-gateway="openui" class="px-2 py-0.5 rounded th-btn cursor-pointer">OpenUI Gateway</button>
                  <button type="button" data-fill-gateway="ollama" class="px-2 py-0.5 rounded th-btn cursor-pointer">Ollama Local</button>
                  <button type="button" data-fill-gateway="openrouter" class="px-2 py-0.5 rounded th-btn cursor-pointer">OpenRouter</button>
                  <button type="button" data-fill-gateway="openai" class="px-2 py-0.5 rounded th-btn cursor-pointer">OpenAI v1</button>
                </div>
                <button
                  id="btn-test-connection"
                  type="button"
                  class="h-7 px-3 rounded font-mono-code text-[11px] th-btn cursor-pointer whitespace-nowrap"
                >
                  Test Connection
                </button>
              </div>
              <div id="test-connection-result" class="hidden text-[11px] font-mono-code pt-1"></div>
            </div>
          </div>

          <!-- 3. Preset Streaming Cadence -->
          <div class="p-3.5 rounded-lg border th-border" style="background: var(--bg-code);">
            <div class="flex items-center justify-between mb-2">
              <label for="cfg-speed" class="text-xs th-text-secondary">Preset Chunk Stream Interval</label>
              <span id="cfg-speed-val" class="font-mono-code text-xs th-text-accent">22 ms</span>
            </div>
            <input
              id="cfg-speed"
              type="range"
              min="8"
              max="65"
              step="2"
              value="22"
              class="holo-slider w-full"
            />
          </div>
        </div>

        <div class="pt-3 border-t th-border flex items-center justify-end gap-2.5">
          <button
            id="settings-cancel"
            type="button"
            class="h-9 px-4 rounded-md text-xs font-medium th-btn cursor-pointer"
          >
            Cancel
          </button>
          <button
            id="settings-save"
            type="button"
            class="h-9 px-4 rounded-md font-display font-semibold text-xs tracking-wider uppercase th-cta cursor-pointer"
          >
            Save Settings
          </button>
        </div>
      </div>
    </div>

    <!-- LIVE API INSPECTOR MODAL (Active Endpoint + Generated holoLibrary.prompt()) -->
    <div
      id="live-api-modal"
      class="hidden fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4"
    >
      <div class="w-full max-w-2xl rounded-xl holo-surface-strong p-5 max-h-[90vh] flex flex-col overflow-hidden">
        <div class="flex items-center justify-between gap-4 pb-3 border-b th-border">
          <div>
            <h2 class="font-display font-bold text-lg tracking-wide th-text-primary">
              Live OpenUI Lang Runtime
            </h2>
            <p class="text-xs th-text-muted mt-0.5">
              Real-time system prompt generated directly from <code class="font-mono-code th-text-accent">@openuidev/lang-core</code> via <code class="font-mono-code">holoLibrary.prompt()</code>.
            </p>
          </div>
          <button
            id="live-modal-close"
            type="button"
            class="w-8 h-8 rounded-md flex items-center justify-center th-text-muted hover:th-text-primary cursor-pointer"
            aria-label="Close live runtime modal"
          >×</button>
        </div>

        <div class="overflow-y-auto holo-scroll py-4 space-y-4 flex-1 min-h-0 pr-1">
          <div class="p-3.5 rounded-lg border th-border flex items-center justify-between gap-4" style="background: var(--bg-code);">
            <div class="min-w-0">
              <div class="text-[11px] font-mono-code th-text-faint">ACTIVE AI PIPELINE</div>
              <div id="live-pipeline-summary" class="font-mono-code text-xs th-text-primary mt-0.5 truncate">
                Built-in Gemini 4 Flash (/api/generate)
              </div>
            </div>
            <button
              id="btn-jump-settings"
              type="button"
              class="h-8 px-3 rounded-md font-mono-code text-xs th-btn cursor-pointer whitespace-nowrap shrink-0"
            >
              Change Endpoint
            </button>
          </div>

          <div>
            <div class="flex items-center justify-between mb-1.5">
              <span class="text-xs font-medium th-text-secondary">
                System Prompt (<code class="font-mono-code th-text-accent">holoLibrary.prompt()</code>)
              </span>
              <span id="prompt-char-count" class="font-mono-code text-[11px] th-text-muted"></span>
            </div>
            <pre
              id="system-prompt-preview"
              class="h-64 overflow-y-auto holo-scroll p-3 rounded-lg border th-border th-code font-mono-code text-[10.5px] leading-relaxed whitespace-pre-wrap"
            ></pre>
          </div>
        </div>

        <div class="pt-3 border-t th-border flex items-center justify-between gap-2.5">
          <button
            id="btn-copy-sysprompt"
            type="button"
            class="h-9 px-3.5 rounded-md font-mono-code text-xs th-btn cursor-pointer"
          >
            Copy System Prompt
          </button>
          <button
            id="live-modal-done"
            type="button"
            class="h-9 px-4 rounded-md font-display font-semibold text-xs tracking-wider uppercase th-cta cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  `;
}

function initApp(): void {
  buildAppShell();

  const canvasMount = document.getElementById("holo-canvas-mount")!;
  const presetBar = document.getElementById("preset-bar")!;
  const promptForm = document.getElementById("prompt-form") as HTMLFormElement;
  const promptInput = document.getElementById("prompt-input") as HTMLInputElement;
  const btnMaterialize = document.getElementById("btn-materialize") as HTMLButtonElement;
  const btnLiveApi = document.getElementById("btn-live-api") as HTMLButtonElement;
  const btnSettings = document.getElementById("btn-settings") as HTMLButtonElement;
  const liveBrandDot = document.getElementById("live-brand-dot")!;
  const headerPartSummary = document.getElementById("header-part-summary")!;
  const headerActiveModel = document.getElementById("header-active-model")!;
  const liveApiBtnLabel = document.getElementById("live-api-btn-label")!;
  const themeQuickBar = document.getElementById("theme-quick-bar")!;

  const sceneTitleEl = document.getElementById("scene-title")!;
  const sceneSubtitleEl = document.getElementById("scene-subtitle")!;
  const hoverReadoutEl = document.getElementById("hover-readout")!;

  const toastBanner = document.getElementById("toast-banner")!;
  const errorBanner = document.getElementById("error-banner")!;
  const errorBannerText = document.getElementById("error-banner-text")!;
  const errorBannerClose = document.getElementById("error-banner-close")!;
  const webglFallback = document.getElementById("webgl-fallback")!;

  const calloutLaserSvg = document.getElementById("callout-laser-svg")!;
  const calloutLaserLine = document.getElementById("callout-laser-line")!;
  const calloutLaserDot = document.getElementById("callout-laser-dot")!;
  const calloutLaserRing = document.getElementById("callout-laser-ring")!;
  const calloutCard = document.getElementById("callout-card")!;
  const calloutPartMeta = document.getElementById("callout-part-meta")!;
  const calloutTitle = document.getElementById("callout-title")!;
  const calloutDetail = document.getElementById("callout-detail")!;
  const calloutCoords = document.getElementById("callout-coords")!;
  const calloutExplode = document.getElementById("callout-explode")!;
  const calloutClose = document.getElementById("callout-close")!;

  const hudDockShell = document.getElementById("hud-dock-shell")!;
  const btnHudToggle = document.getElementById("btn-hud-toggle")!;
  const dynamicControlsBar = document.getElementById("dynamic-controls-bar")!;
  const btnQuickExplode = document.getElementById("btn-quick-explode")!;
  const btnQuickXray = document.getElementById("btn-quick-xray")!;
  const btnResetCam = document.getElementById("btn-reset-cam")!;

  const streamStatusDot = document.getElementById("stream-status-dot")!;
  const streamStatusLabel = document.getElementById("stream-status-label")!;
  const btnToggleEdit = document.getElementById("btn-toggle-edit")!;
  const metricObjects = document.getElementById("metric-objects")!;
  const metricStmts = document.getElementById("metric-stmts")!;
  const metricSaved = document.getElementById("metric-saved")!;
  const metricTokensDetail = document.getElementById("metric-tokens-detail")!;
  const codeStreamView = document.getElementById("code-stream-view")!;
  const codeLiveEditor = document.getElementById("code-live-editor") as HTMLTextAreaElement;
  const btnReplayStream = document.getElementById("btn-replay-stream")!;
  const btnCopyCode = document.getElementById("btn-copy-code")!;

  // Settings Modal elements
  const settingsModal = document.getElementById("settings-modal")!;
  const settingsClose = document.getElementById("settings-close")!;
  const settingsCancel = document.getElementById("settings-cancel")!;
  const settingsSave = document.getElementById("settings-save")!;
  const settingsThemeGrid = document.getElementById("settings-theme-grid")!;
  const modeBtnBuiltin = document.getElementById("mode-btn-builtin")!;
  const modeBtnCustom = document.getElementById("mode-btn-custom")!;
  const cfgBaseUrl = document.getElementById("cfg-base-url") as HTMLInputElement;
  const cfgModel = document.getElementById("cfg-model") as HTMLInputElement;
  const cfgApiKey = document.getElementById("cfg-api-key") as HTMLInputElement;
  const cfgSpeed = document.getElementById("cfg-speed") as HTMLInputElement;
  const cfgSpeedVal = document.getElementById("cfg-speed-val")!;
  const btnTestConnection = document.getElementById("btn-test-connection") as HTMLButtonElement;
  const testConnectionResult = document.getElementById("test-connection-result")!;

  // Live API Modal elements
  const liveApiModal = document.getElementById("live-api-modal")!;
  const liveModalClose = document.getElementById("live-modal-close")!;
  const liveModalDone = document.getElementById("live-modal-done")!;
  const btnJumpSettings = document.getElementById("btn-jump-settings")!;
  const livePipelineSummary = document.getElementById("live-pipeline-summary")!;
  const systemPromptPreview = document.getElementById("system-prompt-preview")!;
  const promptCharCount = document.getElementById("prompt-char-count")!;
  const btnCopySysprompt = document.getElementById("btn-copy-sysprompt")!;

  let draftProviderMode: LiveProviderMode = "builtin-gemini";
  let draftTheme: HoloThemeId = "neon";
  let toastTimer: number | null = null;

  const showToast = (msg: string) => {
    toastBanner.textContent = msg;
    toastBanner.classList.remove("hidden");
    if (toastTimer !== null) window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => {
      toastBanner.classList.add("hidden");
    }, 2400);
  };

  const showError = (msg: string) => {
    errorBannerText.textContent = msg;
    errorBanner.classList.remove("hidden");
  };

  const hideError = () => {
    errorBanner.classList.add("hidden");
  };

  errorBannerClose.addEventListener("click", hideError);

  const updateLaserConnector = (
    proj: { x: number; y: number; visible: boolean } | null
  ) => {
    if (!proj || !proj.visible || calloutCard.classList.contains("hidden")) {
      calloutLaserSvg.classList.add("hidden");
      return;
    }

    calloutLaserSvg.classList.remove("hidden");
    const vpRect = document.getElementById("viewport-section")!.getBoundingClientRect();
    const cardRect = calloutCard.getBoundingClientRect();
    const anchorX = cardRect.left - vpRect.left;
    const anchorY = cardRect.top - vpRect.top + 28;
    const elbowX = anchorX - 28;
    const elbowY = anchorY;

    const accent =
      getComputedStyle(document.documentElement)
        .getPropertyValue("--holo-accent")
        .trim() || "#00f0ff";

    calloutLaserLine.setAttribute(
      "points",
      `${proj.x.toFixed(1)},${proj.y.toFixed(1)} ${elbowX.toFixed(1)},${elbowY.toFixed(1)} ${anchorX.toFixed(1)},${anchorY.toFixed(1)}`
    );
    calloutLaserLine.setAttribute("stroke", accent);
    calloutLaserDot.setAttribute("cx", proj.x.toFixed(1));
    calloutLaserDot.setAttribute("cy", proj.y.toFixed(1));
    calloutLaserDot.setAttribute("fill", accent);
    calloutLaserRing.setAttribute("cx", proj.x.toFixed(1));
    calloutLaserRing.setAttribute("cy", proj.y.toFixed(1));
    calloutLaserRing.setAttribute("stroke", accent);
  };

  const renderCalloutCard = (selection: SelectedPartProjection | null) => {
    runtime.selected = selection;
    if (!selection) {
      calloutCard.classList.add("hidden");
      calloutLaserSvg.classList.add("hidden");
      return;
    }

    const { part, callout } = selection;
    calloutPartMeta.textContent = `${part.id} · ${part.shape} · ${part.material} · ${part.anim}`;
    calloutTitle.textContent = callout?.title || part.label;
    calloutDetail.textContent =
      callout?.detail ||
      `Active 3D HoloPart (${part.label}) materialized via OpenUI Lang with real-time spatial inspection.`;
    calloutCoords.textContent = `POS ${part.x.toFixed(1)}, ${part.y.toFixed(1)}, ${part.z.toFixed(1)}`;
    calloutExplode.textContent = `EXP ${part.explodeX.toFixed(1)}, ${part.explodeY.toFixed(1)}, ${part.explodeZ.toFixed(1)}`;
    calloutCard.classList.remove("hidden");
    updateLaserConnector({
      x: selection.screenX,
      y: selection.screenY,
      visible: selection.visible,
    });
  };

  const engine = new HoloEngine(canvasMount, {
    onSelectPart: (selection) => renderCalloutCard(selection),
    onHoverPart: (part) => {
      hoverReadoutEl.textContent = part
        ? `Inspecting: ${part.label} (${part.shape} · ${part.material}) — Click for callout`
        : "Click any 3D part to inspect · Drag to orbit · Press H to toggle HUD";
    },
    onProjectionUpdate: (proj) => updateLaserConnector(proj),
    onContextLost: (lost) => {
      webglFallback.classList.toggle("hidden", !lost);
    },
  });

  const initialConfig = loadLiveConfig();
  const runtime: AppRuntime = {
    engine,
    liveConfig: initialConfig,
    activeItemId: HOLO_PRESETS[0].id,
    generatedCreations: loadGeneratedCreations(),
    currentCode: "",
    currentScene: null,
    isStreaming: false,
    isEditMode: false,
    hudCollapsed: false,
    streamTimer: null,
    abortController: null,
    selected: null,
    controlsSignature: "",
    userScrolledCode: false,
  };

  const applyTheme = (theme: HoloThemeId, persist = true) => {
    runtime.liveConfig.theme = theme;
    document.documentElement.setAttribute("data-theme", theme);
    engine.setTheme(theme);
    applyThemeAccent(runtime.currentScene?.themeColor || "#00f0ff", theme);
    syncQuickThemeButtons();
    if (persist) {
      saveLiveConfig(runtime.liveConfig);
    }
  };

  const syncQuickThemeButtons = () => {
    const active = runtime.liveConfig.theme;
    themeQuickBar.querySelectorAll<HTMLButtonElement>("button[data-theme-pick]").forEach((btn) => {
      const id = btn.dataset.themePick as HoloThemeId;
      btn.className =
        id === active
          ? "h-7 px-2.5 rounded text-[11px] font-mono-code whitespace-nowrap cursor-pointer transition-colors th-btn-active font-semibold"
          : "h-7 px-2.5 rounded text-[11px] font-mono-code whitespace-nowrap cursor-pointer transition-colors th-text-muted hover:th-text-primary";
    });
  };

  themeQuickBar.querySelectorAll<HTMLButtonElement>("button[data-theme-pick]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const id = btn.dataset.themePick as HoloThemeId;
      applyTheme(id, true);
      showToast(`Theme switched to ${THEME_META[id].name}`);
    });
  });

  const syncHeaderProviderReadout = () => {
    const cfg = runtime.liveConfig;
    if (cfg.mode === "custom-endpoint") {
      headerActiveModel.textContent = `Custom: ${cfg.model}`;
      liveApiBtnLabel.textContent = "CUSTOM API";
    } else {
      headerActiveModel.textContent = "Gemini 4 Flash";
      liveApiBtnLabel.textContent = "LIVE API";
    }
  };

  calloutClose.addEventListener("click", () => {
    engine.selectPartById(null);
  });

  codeStreamView.addEventListener("scroll", () => {
    const distFromBottom =
      codeStreamView.scrollHeight -
      codeStreamView.scrollTop -
      codeStreamView.clientHeight;
    runtime.userScrolledCode = distFromBottom > 36;
  });

  const syncQuickActionButtons = () => {
    const isExploded = engine.getParam("explode") > 0.4;
    const isXray = engine.getParam("wireframe") >= 0.5;

    btnQuickExplode.className = isExploded
      ? "h-8 px-3 rounded-md font-mono-code text-xs cursor-pointer whitespace-nowrap transition-colors th-btn-active font-semibold"
      : "h-8 px-3 rounded-md font-mono-code text-xs cursor-pointer whitespace-nowrap transition-colors th-btn";

    btnQuickXray.className = isXray
      ? "h-8 px-3 rounded-md font-mono-code text-xs cursor-pointer whitespace-nowrap transition-colors th-btn-active font-semibold"
      : "h-8 px-3 rounded-md font-mono-code text-xs cursor-pointer whitespace-nowrap transition-colors th-btn";
  };

  const formatControlVal = (ctrl: HoloControlData, val: number): string => {
    if (ctrl.param === "explode") return `${Math.round(val * 100)}%`;
    if (ctrl.param === "wireframe" || ctrl.param === "autoRotate") {
      return val >= 0.5 ? "ON" : "OFF";
    }
    return `${val.toFixed(1)}${ctrl.unit}`;
  };

  const syncDynamicControls = (controls: HoloControlData[], applyDefaults: boolean) => {
    const sliderControls = controls.filter(
      (c) => c.param !== "wireframe" && c.param !== "autoRotate"
    );
    const toggleControls = controls.filter(
      (c) => c.param === "wireframe" || c.param === "autoRotate"
    );
    const sig = controls
      .map((c) => `${c.id}:${c.param}:${c.min}:${c.max}`)
      .join("|");
    const toggleClass = (on: boolean) =>
      on
        ? "h-7 px-3 rounded-md font-mono-code text-[11px] whitespace-nowrap cursor-pointer transition-colors th-btn-active font-semibold"
        : "h-7 px-3 rounded-md font-mono-code text-[11px] whitespace-nowrap cursor-pointer transition-colors th-btn";
    const toggleLabel = (ctrl: HoloControlData, on: boolean) =>
      `${ctrl.label} ${on ? "ON" : "OFF"}`;

    if (applyDefaults) {
      for (const c of controls) {
        engine.setParam(c.param, c.value);
      }
      syncQuickActionButtons();
    }

    if (sig === runtime.controlsSignature) {
      for (const c of sliderControls) {
        const input = document.getElementById(`ctrl-input-${c.id}`) as HTMLInputElement | null;
        const valSpan = document.getElementById(`ctrl-val-${c.id}`);
        if (input && valSpan) {
          const cur = engine.getParam(c.param);
          input.value = String(cur);
          valSpan.textContent = formatControlVal(c, cur);
        }
      }
      for (const c of toggleControls) {
        const btn = document.getElementById(`ctrl-toggle-${c.id}`) as HTMLButtonElement | null;
        if (btn) {
          const on = engine.getParam(c.param) >= 0.5;
          btn.className = toggleClass(on);
          btn.textContent = toggleLabel(c, on);
        }
      }
      return;
    }

    runtime.controlsSignature = sig;
    if (controls.length === 0) {
      dynamicControlsBar.innerHTML = `<span class="font-mono-code text-[11px] th-text-faint">Streaming HUD controls...</span>`;
      return;
    }

    dynamicControlsBar.innerHTML = [
      ...sliderControls.map((ctrl) => {
        const cur = engine.getParam(ctrl.param);
        const step = ctrl.max - ctrl.min <= 1 ? "0.01" : "0.05";
        return `
          <div class="flex flex-col gap-1 min-w-[116px]">
            <div class="flex items-center justify-between gap-2 text-[11px] font-mono-code">
              <span class="th-text-secondary whitespace-nowrap">${escapeHtml(ctrl.label)}</span>
              <span id="ctrl-val-${escapeHtml(ctrl.id)}" class="th-text-accent">${formatControlVal(ctrl, cur)}</span>
            </div>
            <input
              id="ctrl-input-${escapeHtml(ctrl.id)}"
              data-param="${ctrl.param}"
              type="range"
              min="${ctrl.min}"
              max="${ctrl.max}"
              step="${step}"
              value="${cur}"
              class="holo-slider w-28"
            />
          </div>
        `;
      }),
      ...toggleControls.map((ctrl) => {
        const on = engine.getParam(ctrl.param) >= 0.5;
        return `
          <button
            id="ctrl-toggle-${escapeHtml(ctrl.id)}"
            data-param="${ctrl.param}"
            type="button"
            class="${toggleClass(on)}"
          >${escapeHtml(toggleLabel(ctrl, on))}</button>
        `;
      }),
    ].join("");

    for (const ctrl of sliderControls) {
      const input = document.getElementById(`ctrl-input-${ctrl.id}`) as HTMLInputElement | null;
      const valSpan = document.getElementById(`ctrl-val-${ctrl.id}`);
      if (!input || !valSpan) continue;
      input.addEventListener("input", () => {
        const nextVal = parseFloat(input.value);
        engine.setParam(ctrl.param, nextVal);
        valSpan.textContent = formatControlVal(ctrl, nextVal);
        syncQuickActionButtons();
      });
    }

    for (const ctrl of toggleControls) {
      const btn = document.getElementById(`ctrl-toggle-${ctrl.id}`) as HTMLButtonElement | null;
      if (!btn) continue;
      btn.addEventListener("click", () => {
        const next = engine.getParam(ctrl.param) >= 0.5 ? 0 : 1;
        engine.setParam(ctrl.param, next);
        btn.className = toggleClass(next >= 0.5);
        btn.textContent = toggleLabel(ctrl, next >= 0.5);
        syncQuickActionButtons();
      });
    }
  };

  const setStreamingUI = (streaming: boolean, label?: string) => {
    runtime.isStreaming = streaming;
    liveBrandDot.classList.toggle("stream-active-dot", streaming);
    streamStatusDot.className = streaming
      ? "w-2 h-2 rounded-full bg-emerald-400 stream-active-dot shrink-0"
      : "w-2 h-2 rounded-full bg-cyan-400 shrink-0";
    streamStatusLabel.textContent = label ?? (streaming ? "STREAMING" : "LIVE SYNC");
    btnMaterialize.disabled = streaming && runtime.abortController !== null;
    btnMaterialize.textContent =
      streaming && runtime.abortController !== null ? "Generating..." : "Materialize";
  };

  const updateCodeAndParse = (
    accumulatedCode: string,
    options: { isStreaming: boolean; resetCamera?: boolean; applyControlDefaults?: boolean }
  ) => {
    runtime.currentCode = accumulatedCode;

    if (!runtime.isEditMode) {
      codeStreamView.innerHTML = renderHighlightedCode(accumulatedCode, options.isStreaming);
      if (!runtime.userScrolledCode) {
        codeStreamView.scrollTop = codeStreamView.scrollHeight;
      }
    }

    const parseResult = parser.parse(accumulatedCode);
    const sceneState = extractHoloScene(parseResult);

    if (sceneState) {
      runtime.currentScene = sceneState;
      sceneTitleEl.textContent = sceneState.title;
      sceneSubtitleEl.textContent = sceneState.subtitle;
      applyThemeAccent(sceneState.themeColor, runtime.liveConfig.theme);
      engine.reconcile(sceneState, Boolean(options.resetCamera));
      syncDynamicControls(sceneState.controls, Boolean(options.applyControlDefaults));
    }

    const counts = engine.getObjectCounts();
    metricObjects.textContent = String(counts.total);
    metricStmts.textContent = String(parseResult.meta.statementCount);
    headerPartSummary.textContent = `${counts.parts} parts · ${counts.rings} rings · ${counts.particles} emitters`;

    const savings = estimateTokenSavings(accumulatedCode, sceneState);
    metricSaved.textContent = `-${savings.savedPercent}% tok`;
    metricTokensDetail.textContent = `${savings.openuiTokens} tok vs ${savings.jsonTokens} JSON`;
  };

  const stopActiveStream = () => {
    if (runtime.streamTimer !== null) {
      window.clearInterval(runtime.streamTimer);
      runtime.streamTimer = null;
    }
    if (runtime.abortController) {
      runtime.abortController.abort();
      runtime.abortController = null;
    }
    setStreamingUI(false);
  };

  const streamCodeText = (itemId: string, fullText: string, label = "STREAMING") => {
    stopActiveStream();
    hideError();

    if (runtime.isEditMode) {
      runtime.isEditMode = false;
      codeLiveEditor.classList.add("hidden");
      codeStreamView.classList.remove("hidden");
      btnToggleEdit.textContent = "Live Edit";
    }

    runtime.activeItemId = itemId;
    runtime.controlsSignature = "";
    runtime.userScrolledCode = false;
    renderPresetButtons();

    engine.clearScene();
    engine.setParam("explode", 0);
    engine.setParam("wireframe", 0);
    syncQuickActionButtons();

    setStreamingUI(true, label);

    let cursor = 0;
    let firstSceneConfigured = false;
    const intervalMs = runtime.liveConfig.streamSpeedMs;

    const stepChunk = () => {
      const chunkSize = cursor === 0 ? Math.min(fullText.indexOf("\n") + 1, 480) : 46;
      cursor = Math.min(fullText.length, cursor + Math.max(28, chunkSize));
      const slice = fullText.slice(0, cursor);
      const done = cursor >= fullText.length;

      updateCodeAndParse(slice, {
        isStreaming: !done,
        resetCamera: !firstSceneConfigured,
        applyControlDefaults: done,
      });
      firstSceneConfigured = true;

      if (done) {
        if (runtime.streamTimer !== null) {
          window.clearInterval(runtime.streamTimer);
          runtime.streamTimer = null;
        }
        setStreamingUI(false, "LIVE SYNC");
      }
    };

    stepChunk();
    if (cursor < fullText.length) {
      runtime.streamTimer = window.setInterval(stepChunk, intervalMs);
    }
  };

  const streamPreset = (preset: HoloPreset) => {
    streamCodeText(preset.id, preset.code, "STREAMING");
  };

  const renderPresetButtons = () => {
    const presetHtml = HOLO_PRESETS.map((preset) => {
      const isActive = runtime.activeItemId === preset.id;
      return `
        <button
          data-preset-id="${preset.id}"
          type="button"
          class="h-7 px-3 rounded font-mono-code text-[11px] font-medium whitespace-nowrap shrink-0 cursor-pointer transition-all border ${
            isActive
              ? "th-btn-active font-semibold"
              : "bg-transparent th-text-muted border-transparent hover:th-text-primary hover:bg-sky-500/8"
          }"
        >
          ${escapeHtml(preset.shortLabel)}
        </button>
      `;
    }).join("");

    // Render AI-generated creations right in the top bar for instant switching & preview!
    const aiHtml =
      runtime.generatedCreations.length > 0
        ? `<span class="h-4 w-px mx-1 shrink-0" style="background: var(--border-subtle);"></span>` +
          runtime.generatedCreations
            .map((item) => {
              const isActive = runtime.activeItemId === item.id;
              const shortTitle =
                item.title.length > 18 ? `${item.title.slice(0, 17)}…` : item.title;
              return `
                <button
                  data-ai-id="${escapeHtml(item.id)}"
                  type="button"
                  title="AI Generated: ${escapeHtml(item.prompt)}"
                  class="h-7 px-2.5 rounded font-mono-code text-[11px] font-medium whitespace-nowrap shrink-0 cursor-pointer transition-all border flex items-center gap-1.5 ${
                    isActive
                      ? "th-btn-active font-semibold"
                      : "bg-transparent th-text-secondary border-transparent hover:th-text-primary hover:bg-sky-500/8"
                  }"
                >
                  <span class="w-1.5 h-1.5 rounded-full shrink-0" style="background: ${escapeHtml(item.accent)};"></span>
                  <span>AI · ${escapeHtml(shortTitle)}</span>
                </button>
              `;
            })
            .join("")
        : "";

    presetBar.innerHTML = presetHtml + aiHtml;

    presetBar.querySelectorAll<HTMLButtonElement>("button[data-preset-id]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const preset = HOLO_PRESETS.find((p) => p.id === btn.dataset.presetId);
        if (preset) streamPreset(preset);
      });
    });

    presetBar.querySelectorAll<HTMLButtonElement>("button[data-ai-id]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const item = runtime.generatedCreations.find((c) => c.id === btn.dataset.aiId);
        if (item) streamCodeText(item.id, item.code, "AI REPLAY");
      });
    });
  };

  const runLiveGeneration = async (prompt: string) => {
    stopActiveStream();
    hideError();

    if (runtime.isEditMode) {
      runtime.isEditMode = false;
      codeLiveEditor.classList.add("hidden");
      codeStreamView.classList.remove("hidden");
      btnToggleEdit.textContent = "Live Edit";
    }

    const creationId = `ai-${Date.now()}`;
    const placeholderCreation: GeneratedCreation = {
      id: creationId,
      prompt,
      title: prompt.toUpperCase().slice(0, 22),
      accent: "#00f0ff",
      code: "",
      createdAt: Date.now(),
    };

    // Pin immediately to the top preview strip so the user sees it live!
    runtime.generatedCreations = [
      placeholderCreation,
      ...runtime.generatedCreations.slice(0, 5),
    ];
    runtime.activeItemId = creationId;
    runtime.controlsSignature = "";
    runtime.userScrolledCode = false;
    renderPresetButtons();

    engine.clearScene();
    engine.setParam("explode", 0);
    engine.setParam("wireframe", 0);
    syncQuickActionButtons();

    const controller = new AbortController();
    runtime.abortController = controller;
    setStreamingUI(true, "AI STREAM");
    sceneTitleEl.textContent = prompt.toUpperCase().slice(0, 36);
    sceneSubtitleEl.textContent =
      runtime.liveConfig.mode === "custom-endpoint"
        ? `Streaming live from ${runtime.liveConfig.model}...`
        : "Streaming live OpenUI Lang from Gemini 4 Flash...";

    let cameraResetDone = false;

    try {
      const finalCode = await streamOpenUIGeneration({
        prompt,
        config: runtime.liveConfig,
        signal: controller.signal,
        onChunk: (accumulatedClean) => {
          updateCodeAndParse(accumulatedClean, {
            isStreaming: true,
            resetCamera: !cameraResetDone,
            applyControlDefaults: false,
          });
          if (runtime.currentScene) {
            placeholderCreation.title = runtime.currentScene.title;
            placeholderCreation.accent = runtime.currentScene.themeColor;
            if (!cameraResetDone) {
              cameraResetDone = true;
              renderPresetButtons();
            }
          }
        },
      });

      runtime.abortController = null;
      updateCodeAndParse(finalCode, {
        isStreaming: false,
        resetCamera: !cameraResetDone,
        applyControlDefaults: true,
      });

      placeholderCreation.code = finalCode;
      if (runtime.currentScene) {
        placeholderCreation.title = runtime.currentScene.title;
        placeholderCreation.accent = runtime.currentScene.themeColor;
      }
      saveGeneratedCreations(runtime.generatedCreations);
      renderPresetButtons();
      setStreamingUI(false, "AI SYNCED");
      showToast(`Materialized "${placeholderCreation.title}" & pinned to top bar`);
    } catch (err) {
      runtime.abortController = null;
      // Remove empty placeholder if failed before streaming any code
      if (!placeholderCreation.code) {
        runtime.generatedCreations = runtime.generatedCreations.filter(
          (c) => c.id !== creationId
        );
        renderPresetButtons();
      }
      setStreamingUI(false, "ERROR");
      if (err instanceof DOMException && err.name === "AbortError") {
        return;
      }
      const message = err instanceof Error ? err.message : "Live AI stream failed.";
      showError(message);
    }
  };

  // Prompt submission
  promptForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const prompt = promptInput.value.trim();
    if (!prompt) {
      promptInput.focus();
      return;
    }
    void runLiveGeneration(prompt);
  });

  // Quick HUD actions
  btnQuickExplode.addEventListener("click", () => {
    const next = engine.getParam("explode") > 0.4 ? 0 : 0.85;
    engine.setParam("explode", next);
    if (runtime.currentScene) {
      syncDynamicControls(runtime.currentScene.controls, false);
    }
    syncQuickActionButtons();
  });

  btnQuickXray.addEventListener("click", () => {
    const next = engine.getParam("wireframe") >= 0.5 ? 0 : 1;
    engine.setParam("wireframe", next);
    syncQuickActionButtons();
  });

  btnResetCam.addEventListener("click", () => {
    engine.resetCamera();
  });

  // Collapsible HUD dock
  const toggleHudDock = () => {
    runtime.hudCollapsed = !runtime.hudCollapsed;
    hudDockShell.classList.toggle("hud-collapsed", runtime.hudCollapsed);
    btnHudToggle.textContent = runtime.hudCollapsed
      ? "▴ Show Controls"
      : "▾ Hide Controls";
  };

  btnHudToggle.addEventListener("click", toggleHudDock);

  window.addEventListener("keydown", (e) => {
    const activeTag = (document.activeElement?.tagName || "").toLowerCase();
    if (activeTag === "input" || activeTag === "textarea") return;
    if (e.key === "h" || e.key === "H") {
      toggleHudDock();
    } else if (e.key === "Escape") {
      if (!settingsModal.classList.contains("hidden")) {
        settingsModal.classList.add("hidden");
      } else if (!liveApiModal.classList.contains("hidden")) {
        liveApiModal.classList.add("hidden");
      } else {
        engine.selectPartById(null);
      }
    }
  });

  // Side Panel Actions: Live Edit, Replay, Copy
  btnToggleEdit.addEventListener("click", () => {
    runtime.isEditMode = !runtime.isEditMode;
    if (runtime.isEditMode) {
      stopActiveStream();
      codeLiveEditor.value = runtime.currentCode;
      codeStreamView.classList.add("hidden");
      codeLiveEditor.classList.remove("hidden");
      codeLiveEditor.focus();
      btnToggleEdit.textContent = "View Stream";
      streamStatusLabel.textContent = "LIVE EDIT";
    } else {
      codeLiveEditor.classList.add("hidden");
      codeStreamView.classList.remove("hidden");
      btnToggleEdit.textContent = "Live Edit";
      updateCodeAndParse(codeLiveEditor.value, { isStreaming: false });
      streamStatusLabel.textContent = "LIVE SYNC";
    }
  });

  codeLiveEditor.addEventListener("input", () => {
    updateCodeAndParse(codeLiveEditor.value, { isStreaming: false });
  });

  btnReplayStream.addEventListener("click", () => {
    const preset = HOLO_PRESETS.find((p) => p.id === runtime.activeItemId);
    if (preset) {
      streamPreset(preset);
      return;
    }
    const aiItem = runtime.generatedCreations.find((c) => c.id === runtime.activeItemId);
    if (aiItem && aiItem.code) {
      streamCodeText(aiItem.id, aiItem.code, "AI REPLAY");
      return;
    }
    if (runtime.currentCode.trim()) {
      streamCodeText(runtime.activeItemId || "custom", runtime.currentCode, "REPLAYING");
    }
  });

  btnCopyCode.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(runtime.currentCode);
      const prev = btnCopyCode.textContent;
      btnCopyCode.textContent = "Copied";
      window.setTimeout(() => {
        btnCopyCode.textContent = prev || "Copy";
      }, 1400);
    } catch {
      showError("Clipboard write blocked by browser permissions.");
    }
  });

  // Settings Modal wiring
  const renderSettingsThemeCards = () => {
    const themes: HoloThemeId[] = ["neon", "light", "gold"];
    settingsThemeGrid.innerHTML = themes
      .map((id) => {
        const meta = THEME_META[id];
        const active = draftTheme === id;
        return `
          <button
            type="button"
            data-settings-theme="${id}"
            class="p-3 rounded-lg border text-left cursor-pointer transition-all ${
              active ? "th-btn-active" : "th-btn"
            }"
          >
            <div class="flex items-center gap-2 mb-1.5">
              <span
                class="w-4 h-4 rounded-sm border shrink-0"
                style="background: ${meta.swatchBg}; border-color: ${meta.swatchBorder}; box-shadow: inset 0 0 0 2px ${meta.swatchAccent};"
              ></span>
              <span class="font-display font-semibold text-xs th-text-primary">${meta.name}</span>
            </div>
            <div class="text-[11px] th-text-muted leading-snug">${meta.desc}</div>
          </button>
        `;
      })
      .join("");

    settingsThemeGrid
      .querySelectorAll<HTMLButtonElement>("button[data-settings-theme]")
      .forEach((btn) => {
        btn.addEventListener("click", () => {
          const picked = btn.dataset.settingsTheme as HoloThemeId;
          draftTheme = picked;
          // Preview theme live immediately while modal is open!
          applyTheme(picked, false);
          renderSettingsThemeCards();
        });
      });
  };

  const syncSettingsProviderUI = () => {
    const isBuiltin = draftProviderMode === "builtin-gemini";
    modeBtnBuiltin.className = isBuiltin
      ? "p-3 rounded-lg border text-left cursor-pointer transition-colors th-btn-active"
      : "p-3 rounded-lg border text-left cursor-pointer transition-colors th-btn";
    modeBtnCustom.className = !isBuiltin
      ? "p-3 rounded-lg border text-left cursor-pointer transition-colors th-btn-active"
      : "p-3 rounded-lg border text-left cursor-pointer transition-colors th-btn";
  };

  const openSettingsModal = () => {
    liveApiModal.classList.add("hidden");
    draftProviderMode = runtime.liveConfig.mode;
    draftTheme = runtime.liveConfig.theme;
    cfgBaseUrl.value = runtime.liveConfig.baseUrl;
    cfgModel.value = runtime.liveConfig.model;
    cfgApiKey.value = runtime.liveConfig.apiKey;
    cfgSpeed.value = String(runtime.liveConfig.streamSpeedMs);
    cfgSpeedVal.textContent = `${runtime.liveConfig.streamSpeedMs} ms`;
    testConnectionResult.classList.add("hidden");
    renderSettingsThemeCards();
    syncSettingsProviderUI();
    settingsModal.classList.remove("hidden");
  };

  const closeSettingsModal = (revertTheme = false) => {
    if (revertTheme) {
      applyTheme(runtime.liveConfig.theme, false);
    }
    settingsModal.classList.add("hidden");
  };

  btnSettings.addEventListener("click", openSettingsModal);
  settingsClose.addEventListener("click", () => closeSettingsModal(true));
  settingsCancel.addEventListener("click", () => closeSettingsModal(true));
  settingsModal.addEventListener("click", (e) => {
    if (e.target === settingsModal) closeSettingsModal(true);
  });

  modeBtnBuiltin.addEventListener("click", () => {
    draftProviderMode = "builtin-gemini";
    if (
      !cfgModel.value.trim() ||
      cfgModel.value === "gpt-4o-mini" ||
      cfgModel.value.includes("/")
    ) {
      cfgModel.value = "gemini-4-hydrogen";
    }
    syncSettingsProviderUI();
  });

  modeBtnCustom.addEventListener("click", () => {
    draftProviderMode = "custom-endpoint";
    syncSettingsProviderUI();
  });

  settingsModal
    .querySelectorAll<HTMLButtonElement>("button[data-fill-gateway]")
    .forEach((btn) => {
      btn.addEventListener("click", () => {
        const g = btn.dataset.fillGateway;
        draftProviderMode = "custom-endpoint";
        if (g === "openui") {
          cfgBaseUrl.value = "https://api.thesys.dev/v1";
          cfgModel.value = "google/gemini-3.6-flash-free";
        } else if (g === "ollama") {
          cfgBaseUrl.value = "http://localhost:11434/v1";
          cfgModel.value = "llama3.1";
        } else if (g === "openrouter") {
          cfgBaseUrl.value = "https://openrouter.ai/api/v1";
          cfgModel.value = "google/gemini-2.5-flash";
        } else {
          cfgBaseUrl.value = "https://api.openai.com/v1";
          cfgModel.value = "gpt-4o-mini";
        }
        syncSettingsProviderUI();
      });
    });

  cfgSpeed.addEventListener("input", () => {
    cfgSpeedVal.textContent = `${cfgSpeed.value} ms`;
  });

  btnTestConnection.addEventListener("click", async () => {
    btnTestConnection.disabled = true;
    btnTestConnection.textContent = "Testing...";
    testConnectionResult.classList.remove("hidden");
    testConnectionResult.className = "text-[11px] font-mono-code pt-1 th-text-muted";
    testConnectionResult.textContent = "Checking endpoint connectivity...";

    try {
      const result = await testLiveConnection({
        mode: draftProviderMode,
        baseUrl: cfgBaseUrl.value.trim(),
        model: cfgModel.value.trim(),
        apiKey: cfgApiKey.value.trim(),
      });
      testConnectionResult.className = result.ok
        ? "text-[11px] font-mono-code pt-1 text-emerald-400"
        : "text-[11px] font-mono-code pt-1 text-rose-400";
      testConnectionResult.textContent = result.ok
        ? `✓ ${result.message}${result.latencyMs != null ? ` (${result.latencyMs}ms)` : ""}`
        : `✕ ${result.message}`;
    } catch (err) {
      testConnectionResult.className = "text-[11px] font-mono-code pt-1 text-rose-400";
      testConnectionResult.textContent = `✕ ${err instanceof Error ? err.message : "Connection failed"}`;
    } finally {
      btnTestConnection.disabled = false;
      btnTestConnection.textContent = "Test Connection";
    }
  });

  settingsSave.addEventListener("click", () => {
    runtime.liveConfig = {
      mode: draftProviderMode,
      baseUrl:
        cfgBaseUrl.value.trim() ||
        (draftProviderMode === "custom-endpoint"
          ? "https://api.thesys.dev/v1"
          : "http://localhost:11434/v1"),
      model:
        cfgModel.value.trim() ||
        (draftProviderMode === "custom-endpoint"
          ? "google/gemini-3.6-flash-free"
          : "gemini-4-hydrogen"),
      apiKey: cfgApiKey.value.trim(),
      streamSpeedMs: Math.max(8, Math.min(80, parseInt(cfgSpeed.value, 10) || 22)),
      theme: draftTheme,
    };
    saveLiveConfig(runtime.liveConfig);
    applyTheme(draftTheme, false);
    syncHeaderProviderReadout();
    closeSettingsModal(false);
    showToast(
      `Settings saved · ${
        runtime.liveConfig.mode === "custom-endpoint"
          ? runtime.liveConfig.model
          : "Gemini 4 Flash"
      } · ${THEME_META[draftTheme].name}`
    );
  });

  // Live API Modal wiring
  const openLiveApiModal = () => {
    settingsModal.classList.add("hidden");
    livePipelineSummary.textContent =
      runtime.liveConfig.mode === "custom-endpoint"
        ? `Custom Gateway · ${runtime.liveConfig.model} @ ${runtime.liveConfig.baseUrl}`
        : "Built-in Gemini 4 Flash (/api/generate Server-Sent Events)";
    const sysPrompt = buildHoloSystemPrompt();
    systemPromptPreview.textContent = sysPrompt;
    promptCharCount.textContent = `${sysPrompt.length.toLocaleString()} chars`;
    liveApiModal.classList.remove("hidden");
  };

  btnLiveApi.addEventListener("click", openLiveApiModal);
  liveModalClose.addEventListener("click", () => liveApiModal.classList.add("hidden"));
  liveModalDone.addEventListener("click", () => liveApiModal.classList.add("hidden"));
  liveApiModal.addEventListener("click", (e) => {
    if (e.target === liveApiModal) liveApiModal.classList.add("hidden");
  });
  btnJumpSettings.addEventListener("click", openSettingsModal);

  btnCopySysprompt.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(buildHoloSystemPrompt());
      btnCopySysprompt.textContent = "Copied!";
      window.setTimeout(() => {
        btnCopySysprompt.textContent = "Copy System Prompt";
      }, 1400);
    } catch {
      showError("Clipboard copy failed.");
    }
  });

  // Apply persisted theme & provider status, then auto-stream Preset 01!
  applyTheme(runtime.liveConfig.theme, false);
  syncHeaderProviderReadout();
  renderPresetButtons();
  streamPreset(HOLO_PRESETS[0]);
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initApp);
} else {
  initApp();
}
