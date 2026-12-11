<div align="center">

<img src="public/assets/logo.svg" width="96" height="96" alt="HOLOLAB holographic prism logo" />

<h1>HOLOLAB</h1>

<p><strong>Burn the 2D chat box.</strong> An interactive 3D CAD and holographic inspection workbench where <a href="https://openui.com/docs/openui-lang">OpenUI Lang</a> streams real, scene-specific <strong>click / tap controls</strong> — sliders, toggles, inspection callouts — directly into a live Three.js chamber.</p>

<p>
  <a href="https://openui.com"><img src="https://img.shields.io/badge/OpenUI_Lang-%40openuidev%2Flang--core-00f0ff?style=for-the-badge&labelColor=050a16" alt="OpenUI Lang" /></a>
  <a href="https://threejs.org"><img src="https://img.shields.io/badge/Three.js-000000?style=for-the-badge&logo=threedotjs&logoColor=white" alt="Three.js" /></a>
  <a href="https://www.typescriptlang.org"><img src="https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript" /></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/License-MIT-10b981?style=for-the-badge" alt="MIT License" /></a>
</p>

<p><sub>Built for the <strong>OpenUI "Burn The Chat" Buildathon</strong> · <strong>02 Application Track</strong></sub></p>

</div>

![HOLOLAB — streaming 3D holographic CAD workbench](public/assets/demo.png)

---

## Why HOLOLAB fits the Application Track

The Application Track asks for a real problem solved with the *right interactive screen* for each answer — not a wall of text, and not a mockup. Every control below is wired to live state and works on the first click.

| Judged on | How HOLOLAB delivers |
| :--- | :--- |
| **1. Usefulness** | Analyzing a machine, a reactor, or an orbital system is a spatial problem. HOLOLAB answers with a manipulable 3D assembly instead of paragraphs — you can explode it, X-ray it, spin it, and read engineering notes per component. |
| **2. Interface fit** | The answer *is* the interface: the LLM decides which controls the scene needs (`HoloControl`), which parts are worth annotating (`HoloCallout`), and what lighting/scale the subject needs (`HoloScene`). A jet turbine gets different controls than a tokamak. |
| **3. UX polish** | One-click presets, streaming materialization with a progress bar, per-scene HUD toggles, laser-linked inspection cards, three themes, collapsible dock, and `H`/`Esc` shortcuts. No dead ends, no re-typing. |

---

## The problem: chat UIs are trapped in flat text

Ask an AI *"How does a dual-spool turbofan work?"* or *"Design an ITER-class fusion tokamak"* and a conventional interface replies with walls of markdown. Even JSON-based generative UIs stall until the closing brace arrives and burn ~65% of their budget on repeated property keys.

## The solution: stream the interface, not the prose

**HOLOLAB** parses compact positional OpenUI Lang with forward references, so geometry materializes while tokens are still arriving:

```openui
root = HoloScene("TF-900 JET TURBINE", "High-Bypass Dual-Spool Turbofan Core", "#00f0ff", 11.4, [driveShaft, intakeRing, nacelleOuter, ...], [intakeGyro], [intakeAir, afterburnerPlume], [cExplode, cSpeed, cBloom, cWire, cOrbit], [calSpinner, calFan, calShaft, ...])
driveShaft = HoloPart("drive_shaft", "Dual-Spool Titanium Shaft", "cylinder", "#cbd5e1", 0, 0, 0, 0, 0, 1.5708, 0.26, 6.2, 0.26, "metallic", "spinX", 0, 0, 0)
cExplode = HoloControl("ctrl_explode", "Explode", "explode", 0, 1, 0, "%")
calSpinner = HoloCallout("spinner_cone", "Aerodynamic Nose Spinner", "Anti-icing heated titanium cone channeling intake air into the bypass fan.")
```

`root = HoloScene(...)` resolves forward references progressively, so every line becomes a mesh, ring, particle field, HUD control, or inspection card in mid-air.

---

## The right interactive screen, per answer

The library (`src/library.ts`) gives the model an interaction vocabulary instead of a text box:

| Component | What it puts on screen |
| :--- | :--- |
| **`HoloScene`** | Title, subtitle, accent color, camera distance, and the child node lists for the whole chamber. |
| **`HoloPart`** | A 3D mesh (`box`, `sphere`, `cylinder`, `cone`, `torus`, `octahedron`, `icosahedron`, `capsule`) with material, spin/pulse animation, and an explode vector. |
| **`HoloRing`** | Orbital telemetry / gyroscope rings around the assembly. |
| **`HoloParticles`** | Live `THREE.Points` emitters: `stars`, `vortex`, `exhaust`, `spark`, `orbit`. |
| **`HoloControl`** | A real HUD control bound to `explode`, `speed`, `bloom`, `wireframe`, or `autoRotate` — rendered as a slider or a one-tap toggle. |
| **`HoloCallout`** | A clickable inspection card with a 3D-to-2D laser connector aimed at its part. |

Because these are generated per answer, a fusion reactor can stream plasma-flux and coil toggles while an orrery streams orbital-speed controls — the interface adapts to the subject.

---

## Tap and click, not typing

- **6 one-click presets** — Jet Turbine, Fusion Reactor, Solar System, Cyber Heart, Mars Colony, Quantum Core. No API key required.
- **Drag to orbit**, scroll to zoom, click any mesh for a laser-linked inspection card.
- **Explode View** and **X-Ray** quick actions, plus per-scene sliders and toggles from `HoloControl`.
- **Live Edit** — edit the OpenUI Lang in the side panel and watch the 3D scene reconcile instantly.
- **Replay** any preset or pinned AI creation from the top bar.
- **Themes** — Neon Cyber, Studio Light, Obsidian Gold.
- **Keyboard** — `H` toggles the HUD dock, `Esc` closes cards and modals.

---

## Architecture

```text
┌────────────────────┐    SSE stream      ┌──────────────────────────┐
│ Prompt / Preset    │ ─────────────────► │  @openuidev/lang-core    │
│ Gemini or gateway  │   OpenUI Lang      │  createStreamingParser() │
└────────────────────┘                    └────────────┬─────────────┘
                                                       │ ElementNode AST
                                                       ▼
┌────────────────────┐  diff by part id   ┌──────────────────────────┐
│ Dynamic HUD dock   │ ◄───────────────── │  Zero-flicker reconciler │
│ + laser callouts   │                    │  (src/holoEngine.ts)     │
└────────────────────┘                    └────────────┬─────────────┘
                                                       │ spring spawn
                                                       ▼
                                          ┌──────────────────────────┐
                                          │ Three.js holo chamber    │
                                          │ RoomEnv + UnrealBloom    │
                                          └──────────────────────────┘
```

---

## Quick start

```bash
git clone https://github.com/Nirikshak01/hololab.git
cd hololab
npm install
npm run dev        # http://localhost:3000
```

All six presets run with **zero API keys**. Live AI generation needs one provider.

### OpenUI Gateway (recommended — free models work)

1. Get a key at [console.thesys.dev/keys](https://console.thesys.dev/keys) or run `npx @openuidev/cli@latest generate-api-key`.
2. Open **HOLOLAB → Settings → Custom API Endpoint**.
3. Fill in:

```text
API Base URL: https://api.thesys.dev/v1
Model Name:   google/gemini-3.6-flash-free
API Key:      sk-th-...
```

4. Click **Test Connection**, then **Save Settings**.

Free models (`*-free`) work without credits. Paid models need [credits](https://console.thesys.dev/credits) or [BYOK](https://console.thesys.dev/byok).

### Built-in Gemini / server-side fallback

```bash
cp .env.example .env
```

```env
GEMINI_API_KEY="your_gemini_api_key"   # optional built-in Gemini provider
CUSTOM_LLM_API_KEY=""                  # optional server-side fallback for the custom endpoint
```

The **API Key** entered in HOLOLAB Settings is stored in browser `localStorage` and takes precedence over `CUSTOM_LLM_API_KEY`. Never commit `.env`.

Production build:

```bash
npm run build
NODE_ENV=production npm start
```

---

## Project structure

```text
├── server.ts            # Express + Vite, SSE endpoints: /api/generate, /api/custom-generate, /api/test-connection
├── index.html           # App shell, favicon, fonts
├── src/
│   ├── library.ts       # OpenUI Lang component library, Zod schemas, parser + prompt()
│   ├── presets.ts       # 6 hand-authored OpenUI Lang scenes (20–36 parts each)
│   ├── holoEngine.ts    # Three.js renderer, bloom, 3 themes, AST reconciler, picking
│   ├── llmClient.ts     # SSE client + settings persistence
│   ├── main.ts          # HUD shell, stream monitor, settings, event wiring
│   └── styles.css       # Tailwind v4 + theme variables
├── public/assets/       # logo + demo screenshot
└── README.md
```

---

## Tech stack

- **Generative UI:** `@openuidev/lang-core` + `zod`
- **3D:** `three` (OrbitControls, RoomEnvironment, EffectComposer, UnrealBloomPass)
- **Streaming:** OpenUI Gateway / any OpenAI-compatible SSE, plus an optional `@google/genai` server-side Gemini path
- **Frontend:** Vite, vanilla TypeScript, Tailwind CSS v4

---

<div align="center">

Built with OpenUI Lang and Three.js · Burn the 2D chat box.

</div>
