<div align="center">

<img src="public/assets/hololab-mascot.svg" width="96" height="96" alt="HOLOLAB holographic mascot logo" />

<h1>HOLOLAB v2</h1>

<p><strong>Burn the 2D chat box.</strong> A local-first, interactive 3D CAD and holographic inspection studio where <a href="https://openui.com/docs/openui-lang">OpenUI Lang</a> streams real, scene-specific <strong>3D assemblies and interactive controls</strong> directly into a live Three.js chamber.</p>

<p>
  <a href="https://hololab-studio.pages.dev"><img src="https://img.shields.io/badge/Live_Demo-hololab--studio.pages.dev-0891b2?style=for-the-badge" alt="Live Demo" /></a>
  <a href="https://openui.com"><img src="https://img.shields.io/badge/OpenUI_Lang-%40openuidev%2Flang--core-00f0ff?style=for-the-badge&labelColor=050a16" alt="OpenUI Lang" /></a>
  <a href="https://threejs.org"><img src="https://img.shields.io/badge/Three.js-000000?style=for-the-badge&logo=threedotjs&logoColor=white" alt="Three.js" /></a>
  <a href="https://react.dev"><img src="https://img.shields.io/badge/React_19-61DAFB?style=for-the-badge&logo=react&logoColor=0b0f17" alt="React 19" /></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/License-MIT-10b981?style=for-the-badge" alt="MIT License" /></a>
</p>

<p><sub>Built for the <strong>OpenUI "Burn The Chat" Buildathon</strong> · <strong>02 Application Track</strong></sub></p>

</div>

![HOLOLAB — streaming 3D holographic CAD studio](public/assets/demo.png)

---

## What's new in v2.0

- **React 19 multi-view studio** — Dedicated **Landing**, **Gallery**, **Studio**, and **Docs** views with responsive desktop and mobile layouts.
- **22 CAD presets across 7 categories** — Aerospace, Energy, Space, Bio-Med, Robotics, Computing, and Automotive. Every preset renders 100% locally with offscreen 3D thumbnails and zero API keys required.
- **Expanded OpenUI Lang v2 primitives** — `HoloGroup`, `HoloArray`, `HoloLathe`, `HoloTube`, `HoloMetric`, `HoloBeam`, and `HoloCutaway` (while remaining 100% backward compatible with v1 5-array scripts).
- **4 curated studio themes** — **Carbon Slate**, **Mineral Light**, **Blueprint CAD**, and **Obsidian Gold**.
- **Local-first design persistence** — Continuous autosave to IndexedDB (`hololab-designs-db`) with portable `.hololab.json` import/export including architect chat history.
- **Direct browser BYOK streaming** — 10 provider presets with live `/models` discovery: OpenUI Gateway, Google Gemini (BYOK), OpenRouter, OpenAI, Groq, DeepSeek, Anthropic Claude, Together AI, Mistral, and Local Ollama / Custom. Zero tracking, zero database.
- **Live spatial inspection & transform editing** — Interactive callouts, laser connectors, cutaway slicing, live telemetry metrics bound to `HoloControl` sliders, and in-place code patching from the inspector.
- **Cloudflare Pages native** — Ships as a self-contained static bundle (`dist/`) with SPA `_redirects`.

---

## OpenUI Lang component vocabulary

| Component | What it puts on screen |
| :--- | :--- |
| **`HoloScene`** | Title, subtitle, accent color, camera distance, and the child node lists for the whole chamber. |
| **`HoloPart`** | A 3D mesh (`box`, `sphere`, `cylinder`, `cone`, `torus`, `octahedron`, `icosahedron`, `capsule`, `extrude`) with PBR material, animation, and explode vector. |
| **`HoloGroup`** | Hierarchical transform group with shared pivot, animation, and explode offset. |
| **`HoloArray`** | Instanced radial or linear component arrays for turbines, solar panels, asteroids, and fasteners. |
| **`HoloLathe`** | Revolved profile geometry for nozzles, pressure vessels, reactor bells, and fairings. |
| **`HoloTube`** | Spline-routed conduits, plasma coils, cabling, and vascular paths. |
| **`HoloRing`** | Orbital telemetry and gyroscope rings with concentric tick halos. |
| **`HoloParticles`** | Live `THREE.Points` emitters: `stars`, `vortex`, `exhaust`, `spark`, `orbit`. |
| **`HoloControl`** | Real HUD controls bound to `explode`, `speed`, `bloom`, `wireframe`, or `autoRotate`. |
| **`HoloCallout`** | Clickable inspection cards with 3D-to-2D laser connectors aimed at their part. |
| **`HoloMetric`** | Live engineering telemetry readouts dynamically scaled by bound controls. |
| **`HoloBeam`** | Optical, laser, or energy beam paths linking scene components. |
| **`HoloCutaway`** | Interactive cross-section slicing plane for internal assembly inspection. |

---

## Quick start

```bash
git clone https://github.com/Nirikshak01/hololab.git
cd hololab
npm install
npm run dev        # http://localhost:3000
```

All 22 presets run with **zero API keys**.

### Verification commands

```bash
npm test           # Run unit tests (presets, validator, stream sanitizer, bundles)
npm run lint       # Type-check with tsc --noEmit
npm run build      # Build static bundle to dist/
```

### Live AI generation (BYOK)

Open **Studio → Settings**, choose a provider, paste your key, and click **Fetch models** to discover live models directly from your browser:

- **OpenUI Gateway (recommended — free `*-free` models work):** `https://api.thesys.dev/v1` · `google/gemini-3.6-flash-free`
- **Google Gemini (BYOK):** `https://generativelanguage.googleapis.com/v1beta` · `gemini-2.5-flash`
- **OpenRouter, OpenAI, Groq, DeepSeek, Anthropic, Together AI, Mistral, Local Ollama / Custom**

Keys are stored exclusively in browser `localStorage` under `hololab_settings_v2` and sent directly to your chosen provider.

### Local Express proxy (optional)

```bash
cp .env.example .env
```

```env
CUSTOM_LLM_API_KEY=""   # Optional server-side fallback for /api/custom-generate
PORT=3000               # Optional local dev server port
```

---

## Project structure

```text
├── server.ts                         # Optional local Express + Vite dev/proxy server
├── index.html                        # App shell & typography
├── public/
│   ├── _redirects                    # Cloudflare Pages SPA fallback
│   └── assets/                       # Mascot SVG, prism logo, demo screenshot
└── src/
    ├── App.tsx                       # Multi-view router & global state wiring
    ├── main.tsx                      # React 19 root mount
    ├── library.ts                    # OpenUI Lang v2 component library & parser
    ├── presets.ts                    # 22 CAD assemblies across 7 categories
    ├── holoEngine.ts                 # Three.js renderer, bloom, cutaway, picking, 4 themes
    ├── llmClient.ts                  # Direct BYOK SSE streaming & model discovery
    ├── styles.css                    # Tailwind v4 + 4-theme token system
    ├── store/
    │   ├── settingsStore.ts          # Theme, viewport, and BYOK provider settings
    │   └── designStore.ts            # IndexedDB local-first design autosave store
    ├── utils/
    │   ├── geometryFactory.ts        # Procedural CAD geometry builders
    │   ├── spatialValidator.ts       # Scene sanitizer, metric eval, live code patcher
    │   ├── presetThumbnailRenderer.ts# Offscreen Three.js preset thumbnail cache
    │   ├── sceneStats.ts             # Filtering, stats, and .hololab.json bundles
    │   └── sceneStats.test.ts        # Node test suite
    └── components/
        ├── LandingView.tsx           # Marketing hero & shared navigation header
        ├── GalleryView.tsx           # Searchable 22-preset gallery
        ├── StudioView.tsx            # Interactive 3D CAD workbench & inspector
        ├── DocsView.tsx              # OpenUI Lang reference & BYOK privacy guide
        ├── OpenUICodeView.tsx        # Live OpenUI Lang editor panel
        ├── Preset3DPreview.tsx       # Lazy offscreen 3D thumbnail component
        ├── HoloMascot.tsx            # Brand mascot component
        └── modals/
            ├── PresetsModal.tsx      # In-studio preset switcher
            ├── DesignsModal.tsx      # Saved designs & .hololab.json import/export
            ├── ExportPopover.tsx     # PNG, code, and bundle export popover
            └── SettingsModal.tsx     # Provider presets, key storage, model fetcher
```

---

## Tech stack

- **Frontend:** React 19, TypeScript, Vite 8, Tailwind CSS v4
- **Generative UI:** `@openuidev/lang-core` + `zod`
- **3D Engine:** `three` (OrbitControls, RoomEnvironment, EffectComposer, UnrealBloomPass)
- **Persistence:** IndexedDB (`hololab-designs-db`) + `localStorage`
- **Hosting:** Cloudflare Pages ([hololab-studio.pages.dev](https://hololab-studio.pages.dev))

---

<div align="center">

Built with OpenUI Lang and Three.js · Burn the 2D chat box.

</div>
