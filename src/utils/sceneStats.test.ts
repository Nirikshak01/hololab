import test from "node:test";
import assert from "node:assert/strict";
import {
  computeMaterialDistribution,
  countOpenUILines,
  createDesignBundle,
  extractHexColors,
  filterPresets,
  parseDesignBundle,
  sanitizeFilename,
} from "./sceneStats";
import { HOLO_PRESETS } from "../presets";
import {
  buildOpenAIEndpointUrl,
  isEventStreamContentType,
  parseModelsPayload,
  sanitizeOpenUIStream,
} from "../llmClient";
import { createHoloParser, extractHoloScene } from "../library";
import {
  evaluateMetricValue,
  patchObjectTransformInCode,
  validateHoloScene,
} from "./spatialValidator";

test("computeMaterialDistribution counts every material accurately", () => {
  const dist = computeMaterialDistribution([
    { material: "metallic" },
    { material: "metallic" },
    { material: "glass" },
    { material: "neon" },
    { material: "wireframe" },
    { material: "hologram" },
  ]);
  assert.deepEqual(dist, {
    metallic: 2,
    hologram: 1,
    glass: 1,
    neon: 1,
    wireframe: 1,
  });
});

test("countOpenUILines ignores blank lines", () => {
  assert.equal(countOpenUILines(""), 0);
  assert.equal(countOpenUILines("line1\n\nline2\n   \nline3"), 3);
});

test("filterPresets filters all 22 presets by category and search query", () => {
  assert.equal(filterPresets(HOLO_PRESETS, "", "All").length, 22);
  assert.equal(filterPresets(HOLO_PRESETS, "", "Space").length, 4);
  assert.equal(filterPresets(HOLO_PRESETS, "", "Robotics").length, 2);
  assert.equal(filterPresets(HOLO_PRESETS, "", "Automotive").length, 3);
  assert.equal(filterPresets(HOLO_PRESETS, "", "Energy").length, 4);
  assert.equal(filterPresets(HOLO_PRESETS, "", "Aerospace").length, 3);
  assert.equal(filterPresets(HOLO_PRESETS, "", "Bio-Med").length, 3);
  assert.equal(filterPresets(HOLO_PRESETS, "", "Computing").length, 3);
  const turbine = filterPresets(HOLO_PRESETS, "turbofan", "All");
  assert.equal(turbine.length, 1);
  assert.equal(turbine[0].id, "jet-turbine");
});

test("all 22 CAD presets parse cleanly and pass validateHoloScene", () => {
  const parser = createHoloParser();
  for (const preset of HOLO_PRESETS) {
    const parsed = parser.parse(preset.code);
    const scene = extractHoloScene(parsed);
    assert.ok(scene, `Preset ${preset.id} failed to extract HoloScene`);
    assert.ok(scene.parts.length > 0, `Preset ${preset.id} has no HoloPart nodes`);
    assert.ok(scene.metrics.length >= 3, `Preset ${preset.id} should include HoloMetric specs`);
    const safe = validateHoloScene(scene);
    assert.equal(safe.parts.length, scene.parts.length);
  }
});

test("v1 5-array HoloScene script remains backward compatible", () => {
  const parser = createHoloParser();
  const v1 = `root = HoloScene("LEGACY", "V1 Test", "#00f0ff", 10, [p1], [], [], [], [])
p1 = HoloPart("core", "Core", "box", "#00f0ff", 0, 0, 0, 0, 0, 0, 1, 1, 1, "neon", "none", 0, 0, 0)`;
  const scene = extractHoloScene(parser.parse(v1));
  assert.ok(scene);
  assert.equal(scene.title, "LEGACY");
  assert.equal(scene.groups.length, 0);
  assert.equal(scene.arrays.length, 0);
  assert.equal(scene.lathes.length, 0);
  assert.equal(scene.tubes.length, 0);
  assert.equal(scene.metrics.length, 0);
  assert.equal(scene.beams.length, 0);
  assert.equal(scene.cutaway, null);
});

test("patchObjectTransformInCode updates HoloPart, HoloLathe, and HoloGroup lines", () => {
  const sample = [
    `p1 = HoloPart("core", "Core", "box", "#00f0ff", 0, 0, 0, 0, 0, 0, 1, 1, 1, "neon", "none", 0, 0, 0)`,
    `l1 = HoloLathe("nozzle", "Bell", [0.4, 0.5, 0.8, -0.5], 32, "#94a3b8", 0, 0, 0, 0, 0, 0, "metallic", "none", 0, -1, 0)`,
    `g1 = HoloGroup("rotor", "Rotor", 1, 2, 3, 0, 0, 0, "spinY", 0, 1, 0, [p1])`,
  ].join("\n");
  const patchedPart = patchObjectTransformInCode(sample, "core", { x: 1.25, sy: 2.5 });
  assert.ok(patchedPart.includes(`1.25, 0, 0, 0, 0, 0, 1, 2.5, 1`));
  const patchedLathe = patchObjectTransformInCode(sample, "nozzle", { y: -0.75, rz: 1.57 });
  assert.ok(patchedLathe.includes(`"#94a3b8", 0, -0.75, 0, 0, 0, 1.57`));
  const patchedGroup = patchObjectTransformInCode(sample, "rotor", { x: -2.1, ry: 0.5 });
  assert.ok(patchedGroup.includes(`"Rotor", -2.1, 2, 3, 0, 0.5, 0`));
});

test("evaluateMetricValue scales with control parameters accurately", () => {
  const baseParams = { explode: 0, speed: 2, bloom: 0.45, wireframe: 0, autoRotate: 1 };
  assert.equal(evaluateMetricValue(100, "speed", 0.5, baseParams), 150);
  assert.equal(evaluateMetricValue(100, "none", 0.5, baseParams), 100);
  assert.equal(
    evaluateMetricValue(10, "explode", 1, { ...baseParams, explode: 0.5 }),
    15
  );
});

test("extractHexColors finds unique uppercase hex codes", () => {
  assert.deepEqual(extractHexColors('p = HoloPart("a", "#06b6d4", "#06B6D4", "#f59e0b")'), [
    "#06B6D4",
    "#F59E0B",
  ]);
});

test("createDesignBundle and parseDesignBundle round-trip cleanly", () => {
  const bundle = createDesignBundle({
    title: "Test Reactor",
    code: 'root = HoloScene("Test", "Sub", "#06B6D4", 10, [], [], [], [], [])',
    chatHistory: [
      { id: "m1", role: "user", content: "build reactor", mode: "new", timestamp: 12345 },
    ],
  });
  const parsed = parseDesignBundle(JSON.stringify(bundle));
  assert.equal(parsed.format, "hololab-design");
  assert.equal(parsed.title, "Test Reactor");
  assert.equal(parsed.chatHistory.length, 1);
  assert.throws(() => parseDesignBundle("{bad json"));
  assert.throws(() => parseDesignBundle('{"title":"No code"}'));
});

test("sanitizeFilename creates safe slugs", () => {
  assert.equal(sanitizeFilename("TF-900 Jet Turbine!"), "tf-900-jet-turbine");
  assert.equal(sanitizeFilename("   "), "hololab-construct");
});

test("sanitizeOpenUIStream strips markdown fences and preamble", () => {
  const raw = 'Here is your scene:\n```openui\nroot = HoloScene("A", "B", "#06b6d4", 10, [], [], [], [], [])\n```';
  assert.equal(
    sanitizeOpenUIStream(raw),
    'root = HoloScene("A", "B", "#06b6d4", 10, [], [], [], [], [])'
  );
});

test("buildOpenAIEndpointUrl strips duplicate endpoint suffixes cleanly", () => {
  assert.equal(
    buildOpenAIEndpointUrl("https://api.thesys.dev/v1/", "/models"),
    "https://api.thesys.dev/v1/models"
  );
  assert.equal(
    buildOpenAIEndpointUrl("https://openrouter.ai/api/v1/chat/completions", "/models"),
    "https://openrouter.ai/api/v1/models"
  );
  assert.equal(
    buildOpenAIEndpointUrl("http://localhost:11434/v1/models", "/chat/completions"),
    "http://localhost:11434/v1/chat/completions"
  );
});

test("parseModelsPayload returns all unique sorted models without truncation", () => {
  const many = Array.from({ length: 150 }, (_, i) => ({
    id: `vendor/model-${String(i).padStart(3, "0")}`,
  }));
  const parsed = parseModelsPayload({ data: [...many, many[0]] });
  assert.equal(parsed.length, 150);
  assert.equal(parsed[0], "vendor/model-000");

  const geminiParsed = parseModelsPayload({
    models: [
      { name: "models/gemini-2.5-flash", supportedGenerationMethods: ["generateContent"] },
      { name: "models/text-embedding-004", supportedGenerationMethods: ["embedContent"] },
    ],
  });
  assert.deepEqual(geminiParsed, ["gemini-2.5-flash"]);
});

test("isEventStreamContentType guards Cloudflare Pages HTML fallback", () => {
  assert.equal(isEventStreamContentType("text/event-stream; charset=utf-8"), true);
  assert.equal(isEventStreamContentType("text/html; charset=utf-8"), false);
  assert.equal(isEventStreamContentType(null), false);
});
