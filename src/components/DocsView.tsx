import { SiteTopBar, type AppView } from "./LandingView";

interface DocsViewProps {
  isDark: boolean;
  onNavigate: (view: AppView) => void;
  onToggleTheme: () => void;
}

const PRIMITIVES = [
  {
    name: "HoloScene",
    signature:
      "root = HoloScene(title, subtitle, themeColor, cameraDist, [parts], [rings], [particles], [controls], [callouts], [groups], [arrays], [lathes], [tubes], [metrics], [beams], cutaway)",
    summary:
      "Root spatial container placed on line 1 with forward references so geometry materializes progressively. Trailing optional arrays keep v1 scripts 100% compatible.",
  },
  {
    name: "HoloPart",
    signature:
      "part = HoloPart(id, label, shape, color, x, y, z, rx, ry, rz, sx, sy, sz, material, anim, explodeX, explodeY, explodeZ)",
    summary:
      "Renders a 3D mesh (box, sphere, cylinder, cone, torus, octahedron, icosahedron, capsule, gear, dome, ring, torusKnot) using metallic, hologram, glass, neon, or wireframe shaders.",
  },
  {
    name: "HoloGroup",
    signature:
      "grp = HoloGroup(id, label, x, y, z, rx, ry, rz, anim, explodeX, explodeY, explodeZ, [children])",
    summary:
      "Hierarchical sub-assembly container (THREE.Group) that rotates, animates, and explodes nested HoloPart, HoloLathe, HoloTube, and HoloArray children as one cohesive unit.",
  },
  {
    name: "HoloArray",
    signature:
      "arr = HoloArray(id, label, shape, count, mode, radius, spacing, axis, color, sx, sy, sz, rx, ry, rz, material, anim, explodeDist)",
    summary:
      "High-precision 1-line procedural instancing in radial, linear, or grid mode along x, y, or z for fan blades, D-coils, pistons, cooling fins, solar arrays, and micro-bumps.",
  },
  {
    name: "HoloLathe",
    signature:
      "lathe = HoloLathe(id, label, [r0, y0, r1, y1, ...], segments, color, x, y, z, rx, ry, rz, material, anim, explodeX, explodeY, explodeZ)",
    summary:
      "Smooth CAD revolved surface (THREE.LatheGeometry) from flat radius/height profile pairs. Ideal for rocket bell nozzles, jet nacelles, reactor crowns, and vacuum vessels.",
  },
  {
    name: "HoloTube",
    signature:
      "tube = HoloTube(id, label, [x0, y0, z0, x1, y1, z1, ...], radius, color, material, flowSpeed, explodeX, explodeY, explodeZ)",
    summary:
      "Catmull-Rom 3D spline conduit with optional animated glowing pulse beads when flowSpeed > 0 for arteries, fuel lines, coolant loops, exhaust headers, and cables.",
  },
  {
    name: "HoloCutaway",
    signature: "cut = HoloCutaway(axis, position, enabled)",
    summary:
      "Configures a live section-cut clipping plane slicing the assembly along axis (x, y, z) from -4.0 to +4.0 m.",
  },
  {
    name: "HoloMetric",
    signature: "m = HoloMetric(id, label, value, unit, targetId, scaleParam, scaleFactor)",
    summary:
      "Live engineering telemetry readout displayed in the Inspect panel and optional top-left HUD strip, dynamically scaling with bound HoloControl sliders.",
  },
  {
    name: "HoloBeam",
    signature: "b = HoloBeam(id, fromId, toId, color, style)",
    summary:
      "Dynamic 3D vector/energy link (laser, pulse, or arc) tracking world-space centers between fromId and toId even during Explode View.",
  },
  {
    name: "HoloRing",
    signature: "ring = HoloRing(id, radius, tube, color, tiltX, tiltZ, speed, y)",
    summary: "Adds orbital telemetry and gyroscope torus rings with concentric tick halos.",
  },
  {
    name: "HoloParticles",
    signature: "pt = HoloParticles(id, mode, color, count, radius, speed)",
    summary: "Creates GPU point emitters in stars, vortex, exhaust, spark, or orbit physics modes.",
  },
  {
    name: "HoloControl",
    signature: "ctrl = HoloControl(id, label, param, min, max, value, unit)",
    summary:
      "Binds a scene-specific slider or toggle (explode, speed, bloom, wireframe, autoRotate) directly inside the Studio Inspect sidebar.",
  },
  {
    name: "HoloCallout",
    signature: "cal = HoloCallout(targetId, title, detail)",
    summary:
      "Attaches a clickable engineering inspection note linked with a live 3D-to-2D laser connector to the matching component ID.",
  },
];

const SHORTCUTS = [
  { key: "H", action: "Toggle right Inspector / Code sidebar visibility" },
  { key: "E", action: "Toggle Explode view (0% / 85%)" },
  { key: "X", action: "Toggle X-Ray wireframe shader overlay" },
  { key: "R", action: "Reset camera back to isometric view" },
  { key: "Ctrl+Z", action: "Undo last 3D transform gizmo drag or code edit" },
  { key: "Ctrl+Shift+Z", action: "Redo undone transform or code edit" },
  { key: "Esc", action: "Exit active tool/measure mode, close modal, or clear callout" },
];

export function DocsView({ isDark, onNavigate, onToggleTheme }: DocsViewProps) {
  return (
    <div className="min-h-screen flex flex-col ui-page">
      <SiteTopBar
        activeView="docs"
        isDark={isDark}
        onNavigate={onNavigate}
        onToggleTheme={onToggleTheme}
      />

      <main className="flex-1 max-w-4xl w-full mx-auto px-5 sm:px-8 py-12 space-y-12">
        <header className="border-b ui-border pb-8">
          <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight ui-text-primary">
            Documentation
          </h1>
          <p className="mt-3 text-sm sm:text-base leading-relaxed ui-text-secondary max-w-2xl">
            Reference guide for the 13-component HoloLab OpenUI Lang CAD vocabulary, interactive
            viewport tools, keyboard shortcuts, local-first storage, and `.hololab.json` bundles.
          </p>
        </header>

        {/* OpenUI Lang Vocabulary */}
        <section className="space-y-5">
          <div>
            <h2 className="text-xl font-semibold ui-text-primary">
              01. OpenUI Lang CAD primitives (13 components)
            </h2>
            <p className="mt-1.5 text-sm ui-text-secondary">
              Every construct in HoloLab is a flat list of positional assignments parsed progressively
              by <code className="font-mono-code text-xs ui-text-accent">@openuidev/lang-core</code>.
            </p>
          </div>

          <div className="divide-y ui-border border ui-border rounded-xl ui-panel overflow-hidden">
            {PRIMITIVES.map((item) => (
              <div key={item.name} className="p-5 space-y-2">
                <h3 className="text-sm font-semibold ui-text-primary">{item.name}</h3>
                <pre className="p-3 rounded-lg text-xs font-mono-code overflow-x-auto ui-subtle border ui-border ui-text-primary">
                  {item.signature}
                </pre>
                <p className="text-sm ui-text-secondary leading-relaxed">{item.summary}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Keyboard Shortcuts */}
        <section className="space-y-4">
          <h2 className="text-xl font-semibold ui-text-primary">
            02. Studio keyboard shortcuts
          </h2>
          <div className="border ui-border rounded-xl ui-panel overflow-hidden">
            <table className="w-full text-sm">
              <tbody className="divide-y ui-border">
                {SHORTCUTS.map((s) => (
                  <tr key={s.key}>
                    <td className="py-3 px-5 w-28">
                      <kbd className="inline-block px-2.5 py-1 rounded-md border ui-border ui-subtle font-mono-code text-xs ui-text-primary">
                        {s.key}
                      </kbd>
                    </td>
                    <td className="py-3 px-5 ui-text-secondary">{s.action}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* BYOK Privacy & Cloudflare Pages Static Mode */}
        <section className="space-y-3">
          <h2 className="text-xl font-semibold ui-text-primary">
            03. BYOK privacy & static deployment
          </h2>
          <div className="rounded-xl border ui-border ui-panel p-6 space-y-3 text-sm leading-relaxed ui-text-secondary">
            <p>
              HoloLab compiles to a self-contained static bundle (<code className="font-mono-code text-xs">dist/</code>)
              designed for Cloudflare Pages or any static host with zero database and zero
              server-side storage.
            </p>
            <p>
              API keys configured in Studio Settings are stored exclusively in your browser&apos;s{" "}
              <code className="font-mono-code text-xs">localStorage</code> under{" "}
              <code className="font-mono-code text-xs">hololab_settings_v2</code> and sent directly
              from your browser to your selected provider (OpenUI Gateway, Gemini, OpenRouter,
              OpenAI, Groq, DeepSeek, Anthropic, Together AI, Mistral, or local Ollama).
            </p>
            <p>
              All 22 presets render 100% locally in your browser via Three.js and offscreen
              thumbnail generation with zero backend required.
            </p>
          </div>
        </section>

        {/* Design Bundle Format */}
        <section className="space-y-3">
          <h2 className="text-xl font-semibold ui-text-primary">
            04. Portable .hololab.json bundle format
          </h2>
          <p className="text-sm ui-text-secondary">
            Designs autosave continuously to IndexedDB (<code className="font-mono-code text-xs">hololab-designs-db</code>).
            Export a <code className="font-mono-code text-xs">.hololab.json</code> file anytime to
            back up or transfer a construct along with its architect conversation history.
          </p>
          <pre className="p-4 rounded-xl border ui-border ui-panel font-mono-code text-xs overflow-x-auto ui-text-primary leading-relaxed">
{`{
  "format": "hololab-design",
  "version": 1,
  "title": "TF-900 Jet Turbine",
  "code": "root = HoloScene(...)",
  "chatHistory": [
    {
      "id": "msg-1",
      "role": "user",
      "content": "Add thermal stator shroud",
      "mode": "edit",
      "timestamp": 1766000000000
    }
  ],
  "exportedAt": "2026-12-21T23:00:00.000Z"
}`}
          </pre>
        </section>
      </main>
    </div>
  );
}
