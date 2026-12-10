<div align="center">

# HOLOLAB

**Burn the 2D chat box.** Stream live [OpenUI Lang](https://openui.com/docs/openui-lang) straight into an interactive 3D Holographic Chamber — powered by `@openuidev/lang-core`, Three.js and live AI generation.

[![OpenUI Lang](https://img.shields.io/badge/OpenUI%20Lang-%40openuidev%2Flang--core-00f0ff?style=for-the-badge)](https://openui.com)
[![Three.js](https://img.shields.io/badge/Three.js-WebGL%20%2B%20Bloom-0ea5e9?style=for-the-badge)](https://threejs.org)
[![TypeScript](https://img.shields.io/badge/TypeScript-Vite%20%2B%20Express-3b82f6?style=for-the-badge)](https://www.typescriptlang.org)
[![License: MIT](https://img.shields.io/badge/License-MIT-10b981?style=for-the-badge)](LICENSE)

Built for the **OpenUI "Burn The Chat" Buildathon** — Wildcard & Custom Renderer Track

</div>

![HOLOLAB — streaming 3D holographic CAD chamber](public/assets/demo.png)

---

## The Problem: Chat UIs Are Trapped in Flat Text

When you ask an AI *"How does a dual-spool turbofan jet engine work?"* or *"Design an ITER-class fusion tokamak"*, conventional interfaces dump walls of flat markdown text. Even JSON-based generative UIs stall until closing braces arrive and waste ~65% of their token budget on repeated property keys and structural syntax.

## The Solution: Streaming Spatial 3D OpenUI Lang

**HOLOLAB** replaces the 2D chat box with a live **3D Holographic CAD Chamber**. Using official `@openuidev/lang-core` (`defineComponent`, `createLibrary`, `createParser`, `library.prompt()`), the LLM streams ultra-compact positional OpenUI Lang statements with forward references:

```openui
root = HoloScene("TF-900 JET TURBINE", "High-Bypass Dual-Spool Turbofan Core", "#00f0ff", 11.5, [intakeRing, spinnerCone, fanHub, ...], [intakeGyro], [afterburnerPlume], [cExplode, cSpeed], [calSpinner])
intakeRing = HoloPart("intake_ring", "Titanium Intake Lip", "torus", "#38bdf8", -3.35, 0, 0, 0, 1.57, 0, 1.82, 1.82, 0.55, "metallic", "none", -3.1, 0, 0)
spinnerCone = HoloPart("spinner_cone", "Aerodynamic Nose Spinner", "cone", "#00f0ff", -3.35, 0, 0, 0, 0, 1.57, 0.52, 1.15, 0.52, "neon", "spinX", -3.6, 0, 0)
```

Because `root = HoloScene(...)` resolves forward references progressively during streaming, every single line of OpenUI Lang physically materializes a 3D mesh, orbital ring, particle field, HUD slider, or clickable engineering callout in mid-air **as the tokens stream in**.

---

## Architecture Pipeline

```text
┌────────────────────┐     SSE Stream      ┌──────────────────────────┐
│  Prompt / Preset   │ ──────────────────► │  @openuidev/lang-core    │
│  (Gemini / Custom) │   OpenUI Lang Text  │  createParser().parse()  │
└────────────────────┘                     └────────────┬─────────────┘
                                                        │ ElementNode AST
                                                        ▼
┌────────────────────┐   Diff by Part ID   ┌──────────────────────────┐
│  Dynamic HUD Dock  │ ◄────────────────── │  Zero-Flicker Reconciler │
│  & Laser Callouts  │                     │  (src/holoEngine.ts)     │
└────────────────────┘                     └────────────┬─────────────┘
                                                        │ Smooth Spring Spawn
                                                        ▼
                                           ┌──────────────────────────┐
                                           │  Three.js Holo-Chamber   │
                                           │  RoomEnv + UnrealBloom   │
                                           └──────────────────────────┘
```

---

## OpenUI Lang 3D Component Library (`src/library.ts`)

Defined with Zod schemas and registered via `defineComponent` + `createLibrary`:

| Component | Positional Signature | Purpose |
| :--- | :--- | :--- |
| **`HoloScene`** | `(title, subtitle, themeColor, cameraDist, parts, rings, particles, controls, callouts)` | Root 3D chamber container configuring lighting tint, camera framing, and child nodes |
| **`HoloPart`** | `(id, label, shape, color, x, y, z, rx, ry, rz, sx, sy, sz, material, anim, explodeX, explodeY, explodeZ)` | 3D mesh (`box`, `sphere`, `cylinder`, `cone`, `torus`, `octahedron`, `icosahedron`, `capsule`) with PBR/holo materials (`hologram`, `metallic`, `glass`, `neon`, `wireframe`), real-time animation, and Explode View separation vectors |
| **`HoloRing`** | `(id, radius, tube, color, tiltX, tiltZ, speed, y)` | Glowing orbital telemetry and gyroscope energy rings |
| **`HoloParticles`** | `(id, mode, color, count, radius, speed)` | Live `THREE.Points` volumetric emitters (`stars`, `vortex`, `exhaust`, `spark`, `orbit`) |
| **`HoloControl`** | `(id, label, param, min, max, value, unit)` | Dynamically spawns bottom HUD sliders bound to `explode`, `speed`, `wireframe`, `bloom`, and `autoRotate` |
| **`HoloCallout`** | `(targetId, title, detail)` | Attaches engineering inspection cards + 3D-to-2D laser connector lines to clickable `HoloPart` meshes |

### Token Efficiency vs. JSON
- **Positional OpenUI Lang:** ~580–760 tokens for a complete 21-part interactive 3D assembly + HUD controls + callouts.
- **Equivalent Nested JSON:** ~1,700–2,300 tokens.
- **Live Savings:** **~62%–68% fewer tokens**, tracked live in the right-hand stream monitor.

---

## Highlights & Interactive Features

- **6 Instant Streaming Presets** (zero API key required):
  1. `01 JET TURBINE` — Dual-spool high-bypass turbofan with 12-blade fan, concentric shaft & supersonic exhaust
  2. `02 FUSION REACTOR` — 8-coil symmetrical tokamak magnetic confinement core with swirling plasma vortex
  3. `03 SOLAR SYSTEM` — Heliocentric orbital orrery with Galilean moons, asteroid belt & planetary rings
  4. `04 CYBER HEART` — Anatomically aligned biomechanical heart with aortic branches, vena cava & pulmonary trunk
  5. `05 MARS COLONY` — Grounded Jezero Crater outpost with geodesic biodome, Starship lander, Kilopower reactor & rover
  6. `06 QUANTUM CORE` — 15 mK gold dilution refrigerator chandelier suspending a 128-qubit superconducting processor
- **Live AI Materialization & Top-Bar Preview Pinning**: Type any custom 3D prompt (e.g., *"Orbital Space Elevator"*, *"Quantum Computer Chandelier"*, *"V12 Supercar Engine"*) and click **Materialize**. Newly generated holograms stream live into 3D and automatically pin to the top bar (`AI · <Title>`) for instant switching and replay.
- **3 Complete 3D + UI Themes**: Switch seamlessly between **Neon Cyber**, **Studio Light** (clean white architectural CAD lab), and **Obsidian Gold** — updating both the HUD variables and Three.js chamber background, fog, floor grid blending, studio lighting, and bloom thresholds.
- **Settings & Custom API Gateway Support**: Click **Settings** beside **LIVE API** to configure a custom OpenAI-compatible **Base URL** + **Model Name** (Ollama, OpenRouter, OpenUI Gateway, OpenAI v1), run a live **Test Connection**, adjust chunk streaming cadence, and switch themes.
- **Interactive 3D CAD Tools**: Smooth damped **Explode View** with origin trace lines, **X-Ray Wireframe** toggle, **Click-to-Inspect Laser Callouts**, **Collapsible Bottom HUD** (press `H`), and **Live Edit Mode** in the OpenUI Lang stream monitor.

---

## Project Structure

```text
├── server.ts            # Express + Vite server (/api/generate, /api/custom-generate, /api/test-connection)
├── index.html           # App shell + custom HOLOLAB SVG favicon + typography
├── src/
│   ├── library.ts       # Official @openuidev/lang-core defineComponent, createLibrary, createParser, prompt()
│   ├── presets.ts       # 6 richly detailed OpenUI Lang 3D scenes (20–36 parts each)
│   ├── holoEngine.ts    # Three.js renderer, RoomEnvironment, UnrealBloomPass, 3 themes, AST reconciler
│   ├── llmClient.ts     # SSE streaming client & settings persistence
│   ├── main.ts          # HUD shell, syntax-highlighted stream monitor, Settings modal & event bindings
│   └── styles.css       # Tailwind v4 + 3 semantic theme variable sets
├── package.json
└── README.md
```

---

## Quick Start (Local Development)

### 1. Clone & Install

```bash
git clone https://github.com/Nirikshak01/hololab.git
cd hololab
npm install
```

### 2. Configure Environment (Optional for Built-in Live AI)

Create a `.env` file from `.env.example`:

```bash
cp .env.example .env
```

```env
GEMINI_API_KEY="your_gemini_api_key"
# Optional: Bearer token forwarded by /api/custom-generate when using a custom gateway
CUSTOM_LLM_API_KEY=""
```

> All 6 streaming 3D presets and Live Edit mode work immediately with zero API keys!

### 3. Run Locally

```bash
npm run dev
```

Open `http://localhost:3000`.

### 4. Production Build

```bash
npm run build
NODE_ENV=production npm start
```

---

## Tech Stack

- **Generative UI Language:** `@openuidev/lang-core` + `zod`
- **3D Rendering:** `three` (`OrbitControls`, `RoomEnvironment`, `EffectComposer`, `RenderPass`, `UnrealBloomPass`)
- **AI Streaming:** `@google/genai` (server-side SSE) + CORS-free OpenAI-compatible gateway proxy
- **Frontend:** Vite + Vanilla TypeScript + Tailwind CSS v4

---

<div align="center">
  Built with OpenUI Lang & Three.js · Burn the 2D chat box.
</div>
