import { useEffect, useMemo, useState } from "react";
import {
  getProviderPreset,
  PROVIDER_PRESETS,
  STREAM_SPEED_META,
  THEME_LIST,
  type HoloThemeId,
  type ProviderPresetId,
  type StreamSpeedId,
  type StudioSettings,
} from "../../store/settingsStore";
import { fetchProviderModels, normalizeBaseUrl } from "../../llmClient";

const MODELS_CACHE_PREFIX = "hololab_models_cache_v1:";

function readCachedModels(provider: string, baseUrl: string): string[] {
  try {
    const key = `${MODELS_CACHE_PREFIX}${provider}:${normalizeBaseUrl(baseUrl)}`;
    const raw = sessionStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((m): m is string => typeof m === "string") : [];
  } catch {
    return [];
  }
}

function writeCachedModels(provider: string, baseUrl: string, models: string[]): void {
  try {
    const key = `${MODELS_CACHE_PREFIX}${provider}:${normalizeBaseUrl(baseUrl)}`;
    sessionStorage.setItem(key, JSON.stringify(models));
  } catch {
    // ignore storage quota errors
  }
}

interface SettingsModalProps {
  open: boolean;
  settings: StudioSettings;
  notice?: string | null;
  onClose: () => void;
  onSave: (next: StudioSettings) => void;
  onPreviewTheme: (theme: HoloThemeId) => void;
}

export function SettingsModal({
  open,
  settings,
  notice,
  onClose,
  onSave,
  onPreviewTheme,
}: SettingsModalProps) {
  const [tab, setTab] = useState<"provider" | "appearance">("provider");
  const [draft, setDraft] = useState<StudioSettings>(settings);
  const [showKey, setShowKey] = useState(false);
  const [isFetchingModels, setIsFetchingModels] = useState(false);
  const [fetchedModels, setFetchedModels] = useState<string[]>([]);
  const [modelFilter, setModelFilter] = useState("");
  const [fetchStatus, setFetchStatus] = useState<{ ok: boolean; msg: string } | null>(null);

  useEffect(() => {
    if (!open) return;
    setDraft(settings);
    setShowKey(false);
    setFetchStatus(null);
    setModelFilter("");
    const cached = readCachedModels(settings.provider, settings.baseUrl);
    setFetchedModels(cached);
    setTab("provider");
  }, [open, settings]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onPreviewTheme(settings.theme);
        onClose();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, settings.theme, onClose, onPreviewTheme]);

  const filteredModels = useMemo(() => {
    const q = modelFilter.trim().toLowerCase();
    if (!q) return fetchedModels;
    return fetchedModels.filter((m) => m.toLowerCase().includes(q));
  }, [fetchedModels, modelFilter]);

  if (!open) return null;

  const activePreset = getProviderPreset(draft.provider);

  const selectProvider = (id: ProviderPresetId) => {
    const meta = getProviderPreset(id);
    setDraft((prev) => ({
      ...prev,
      provider: id,
      baseUrl: meta.baseUrl,
      model: meta.defaultModel,
    }));
    setFetchStatus(null);
    setModelFilter("");
    setFetchedModels(readCachedModels(id, meta.baseUrl));
  };

  const handleFetchModels = async () => {
    setIsFetchingModels(true);
    setFetchStatus(null);
    try {
      const models = await fetchProviderModels({
        provider: draft.provider,
        baseUrl: draft.baseUrl,
        apiKey: draft.apiKey,
      });
      setFetchedModels(models);
      setModelFilter("");
      writeCachedModels(draft.provider, draft.baseUrl, models);
      setDraft((prev) => ({
        ...prev,
        model: models.includes(prev.model) ? prev.model : (models[0] ?? prev.model),
      }));
      setFetchStatus({
        ok: true,
        msg: `Loaded ${models.length} model${models.length === 1 ? "" : "s"} from endpoint.`,
      });
    } catch (err) {
      setFetchedModels([]);
      setFetchStatus({
        ok: false,
        msg: err instanceof Error ? err.message : "Could not fetch models from endpoint.",
      });
    } finally {
      setIsFetchingModels(false);
    }
  };

  const handleCancel = () => {
    onPreviewTheme(settings.theme);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-3 sm:p-4"
      onClick={handleCancel}
      role="dialog"
      aria-modal="true"
      aria-label="Studio Settings"
    >
      <div
        className="w-full max-w-3xl max-h-[88dvh] rounded-xl ui-hud-strong flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="shrink-0 px-4 sm:px-6 py-3.5 sm:py-4 border-b ui-border flex items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold ui-text-primary">Studio settings</h2>
            <p className="text-xs ui-text-muted mt-0.5">
              Configure direct BYOK streaming, visual chamber themes, and 3D viewport defaults.
            </p>
          </div>
          <button
            type="button"
            onClick={handleCancel}
            aria-label="Close settings modal"
            className="w-8 h-8 rounded-lg ui-btn flex items-center justify-center cursor-pointer text-base leading-none"
          >
            ×
          </button>
        </div>

        {/* Browser-Only Privacy Banner + Tabs */}
        <div className="shrink-0 px-4 sm:px-6 pt-3.5 sm:pt-4 space-y-3">
          {notice ? (
            <div
              className="p-3 rounded-lg border text-xs leading-relaxed ui-text-primary"
              style={{
                backgroundColor: "var(--accent-soft)",
                borderColor: "var(--accent-border)",
              }}
            >
              {notice}
            </div>
          ) : null}

          <div className="p-3 rounded-lg border ui-border ui-subtle text-xs ui-text-secondary leading-relaxed">
            <strong className="font-medium ui-text-primary">Browser-only key storage:</strong>{" "}
            Keys are saved exclusively in your browser&apos;s{" "}
            <code className="font-mono-code">localStorage</code> and streamed directly to your
            chosen provider. Compatible with zero-backend Cloudflare Pages hosting.
          </div>

          <div className="flex items-center gap-1 p-1 rounded-lg ui-subtle border ui-border w-fit" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={tab === "provider"}
              onClick={() => setTab("provider")}
              className={`px-3.5 py-1.5 rounded-md text-xs font-medium cursor-pointer transition-colors whitespace-nowrap ${
                tab === "provider"
                  ? "ui-panel ui-text-primary shadow-sm"
                  : "ui-text-secondary hover:ui-text-primary"
              }`}
            >
              AI Provider (BYOK)
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === "appearance"}
              onClick={() => setTab("appearance")}
              className={`px-3.5 py-1.5 rounded-md text-xs font-medium cursor-pointer transition-colors whitespace-nowrap ${
                tab === "appearance"
                  ? "ui-panel ui-text-primary shadow-sm"
                  : "ui-text-secondary hover:ui-text-primary"
              }`}
            >
              Themes &amp; 3D Engine
            </button>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 min-h-0 overflow-y-auto holo-scroll px-4 sm:px-6 py-4 sm:py-5 space-y-5">
          {tab === "provider" ? (
            <>
              {/* 1-Click Provider Preset Pills */}
              <div>
                <div className="text-xs font-medium ui-text-secondary mb-2">
                  Provider presets
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {PROVIDER_PRESETS.map((preset) => {
                    const active = draft.provider === preset.id;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => selectProvider(preset.id)}
                        className={`h-8 px-3 rounded-lg text-xs font-medium cursor-pointer transition-colors whitespace-nowrap ${
                          active ? "ui-btn-active" : "ui-btn"
                        }`}
                      >
                        {preset.label}
                      </button>
                    );
                  })}
                </div>
                <p className="mt-2 text-xs ui-text-muted">{activePreset.helperNote}</p>
              </div>

              {/* Endpoint + Key + Model Form */}
              <div className="space-y-4">
                <div>
                  <label
                    htmlFor="settings-base-url"
                    className="block text-xs font-medium ui-text-secondary mb-1.5"
                  >
                    API Base URL
                  </label>
                  <input
                    id="settings-base-url"
                    type="text"
                    value={draft.baseUrl}
                    onChange={(e) => {
                      const nextUrl = e.target.value;
                      setDraft((p) => ({ ...p, baseUrl: nextUrl }));
                      setFetchStatus(null);
                      setModelFilter("");
                      setFetchedModels(readCachedModels(draft.provider, nextUrl));
                    }}
                    className="w-full h-10 px-3 rounded-lg ui-input font-mono-code text-xs"
                  />
                </div>

                <div>
                  <label
                    htmlFor="settings-api-key"
                    className="block text-xs font-medium ui-text-secondary mb-1.5"
                  >
                    API Key
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      id="settings-api-key"
                      type={showKey ? "text" : "password"}
                      value={draft.apiKey}
                      autoComplete="off"
                      placeholder={activePreset.keyPlaceholder}
                      onChange={(e) => setDraft((p) => ({ ...p, apiKey: e.target.value }))}
                      className="flex-1 h-10 px-3 rounded-lg ui-input font-mono-code text-xs"
                    />
                    <button
                      type="button"
                      onClick={() => setShowKey((s) => !s)}
                      className="h-10 px-3 rounded-lg text-xs font-medium ui-btn cursor-pointer whitespace-nowrap"
                    >
                      {showKey ? "Hide" : "Show"}
                    </button>
                  </div>
                </div>

                {/* Model selection matching reference: Header + Fetch button, Filter + Dropdown, Editable Model ID */}
                <div className="pt-1 border-t ui-border space-y-2.5">
                  <div className="flex items-center justify-between gap-2 pt-2">
                    <label
                      htmlFor="settings-model"
                      className="text-xs font-semibold ui-text-primary"
                    >
                      Model selection
                    </label>
                    <button
                      type="button"
                      disabled={isFetchingModels}
                      onClick={handleFetchModels}
                      className="h-8 px-3 rounded-lg text-xs font-medium ui-btn cursor-pointer whitespace-nowrap inline-flex items-center gap-1.5 disabled:opacity-55 disabled:cursor-not-allowed"
                    >
                      <svg
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth={1.9}
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        className={`w-3.5 h-3.5 ${isFetchingModels ? "animate-spin" : ""}`}
                        aria-hidden="true"
                      >
                        <path d="M21 12a9 9 0 1 1-2.64-6.36" />
                        <path d="M21 3v6h-6" />
                      </svg>
                      <span>{isFetchingModels ? "Fetching..." : "Fetch models"}</span>
                    </button>
                  </div>

                  {fetchedModels.length > 0 ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <input
                        id="settings-model-filter"
                        type="text"
                        value={modelFilter}
                        onChange={(e) => setModelFilter(e.target.value)}
                        placeholder={`Filter ${fetchedModels.length} fetched models...`}
                        aria-label="Filter fetched models"
                        className="w-full h-10 px-3 rounded-lg ui-input text-xs"
                      />
                      <select
                        id="settings-model-select"
                        aria-label="Select fetched model"
                        value={filteredModels.includes(draft.model) ? draft.model : ""}
                        onChange={(e) => {
                          if (e.target.value) {
                            setDraft((p) => ({ ...p, model: e.target.value }));
                          }
                        }}
                        className="w-full h-10 px-3 rounded-lg ui-input text-xs font-mono-code cursor-pointer"
                      >
                        {filteredModels.length === 0 ? (
                          <option value="">No matching models</option>
                        ) : (
                          <>
                            {!filteredModels.includes(draft.model) ? (
                              <option value="">
                                Select from {filteredModels.length} model
                                {filteredModels.length === 1 ? "" : "s"}...
                              </option>
                            ) : null}
                            {filteredModels.map((m) => (
                              <option key={m} value={m}>
                                {m}
                              </option>
                            ))}
                          </>
                        )}
                      </select>
                    </div>
                  ) : null}

                  <input
                    id="settings-model"
                    type="text"
                    value={draft.model}
                    onChange={(e) => setDraft((p) => ({ ...p, model: e.target.value }))}
                    placeholder="Enter or pick a model ID..."
                    className="w-full h-10 px-3 rounded-lg ui-input font-mono-code text-xs"
                  />

                  {fetchStatus ? (
                    <p
                      className={`text-xs ${
                        fetchStatus.ok ? "text-emerald-500" : "text-rose-500"
                      }`}
                    >
                      {fetchStatus.msg}
                    </p>
                  ) : fetchedModels.length === 0 ? (
                    <p className="text-[11px] ui-text-muted">
                      Click &ldquo;Fetch models&rdquo; to load only the models available on this
                      endpoint, or type a model ID directly.
                    </p>
                  ) : (
                    <p className="text-[11px] ui-text-muted">
                      Showing {filteredModels.length} of {fetchedModels.length} live models from
                      this endpoint.
                    </p>
                  )}
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label
                      htmlFor="settings-temp"
                      className="text-xs font-medium ui-text-secondary"
                    >
                      Temperature
                    </label>
                    <span className="font-mono-code text-xs ui-text-accent tabular-nums">
                      {draft.temperature.toFixed(2)}
                    </span>
                  </div>
                  <input
                    id="settings-temp"
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={draft.temperature}
                    onChange={(e) =>
                      setDraft((p) => ({ ...p, temperature: parseFloat(e.target.value) }))
                    }
                    className="holo-slider w-full"
                  />
                </div>
              </div>
            </>
          ) : (
            <>
              {/* 4 Visual Theme Cards */}
              <div>
                <div className="text-xs font-medium ui-text-secondary mb-2.5">
                  Visual theme
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {THEME_LIST.map((theme) => {
                    const active = draft.theme === theme.id;
                    return (
                      <button
                        key={theme.id}
                        type="button"
                        onClick={() => {
                          setDraft((p) => ({ ...p, theme: theme.id }));
                          onPreviewTheme(theme.id);
                        }}
                        className={`p-3.5 rounded-xl border text-left cursor-pointer transition-all ${
                          active ? "ui-btn-active" : "ui-subtle ui-border hover:ui-text-primary"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-3">
                          <span className="text-sm font-semibold ui-text-primary">
                            {theme.name}
                          </span>
                          <span className="flex items-center gap-1 shrink-0" aria-hidden="true">
                            {theme.swatches.map((hex) => (
                              <span
                                key={hex}
                                className="w-3.5 h-3.5 rounded-full border border-white/25"
                                style={{ backgroundColor: hex }}
                              />
                            ))}
                          </span>
                        </div>
                        <p className="mt-1.5 text-xs ui-text-secondary leading-snug">
                          {theme.desc}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Preset Stream Speed Cards */}
              <div>
                <div className="text-xs font-medium ui-text-secondary mb-2.5">
                  Preset stream animation speed
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {(["cinematic", "fast", "instant"] as StreamSpeedId[]).map((id) => {
                    const meta = STREAM_SPEED_META[id];
                    const active = draft.streamSpeed === id;
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => setDraft((p) => ({ ...p, streamSpeed: id }))}
                        className={`p-3 rounded-xl border text-left cursor-pointer transition-colors ${
                          active ? "ui-btn-active" : "ui-subtle ui-border"
                        }`}
                      >
                        <div className="text-sm font-medium ui-text-primary">{meta.label}</div>
                        <div className="text-xs font-mono-code ui-text-muted mt-0.5">
                          {meta.detail}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 3D Viewport Controls Checkboxes */}
              <div>
                <div className="text-xs font-medium ui-text-secondary mb-2.5">
                  3D viewport controls
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {[
                    { key: "groundGrid" as const, label: "Studio Ground Grid" },
                    { key: "autoRotate" as const, label: "Turntable Auto-Rotate" },
                    { key: "bloom" as const, label: "Bloom Glow" },
                    { key: "wireframe" as const, label: "Wireframe / X-Ray CAD View" },
                  ].map((item) => (
                    <label
                      key={item.key}
                      className="flex items-center gap-3 p-3 rounded-xl border ui-border ui-subtle cursor-pointer text-sm ui-text-primary"
                    >
                      <input
                        type="checkbox"
                        checked={draft[item.key]}
                        onChange={(e) =>
                          setDraft((p) => ({ ...p, [item.key]: e.target.checked }))
                        }
                        className="w-4 h-4 accent-[#0891B2] rounded cursor-pointer"
                      />
                      <span>{item.label}</span>
                    </label>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>

        {/* Footer */}
        <div className="shrink-0 px-4 sm:px-6 py-3.5 sm:py-4 border-t ui-border flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={handleCancel}
            className="h-9 px-4 rounded-lg text-xs font-medium ui-btn cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => {
              onSave(draft);
              onClose();
            }}
            className="h-9 px-5 rounded-lg text-xs font-medium ui-cta cursor-pointer"
          >
            Save settings
          </button>
        </div>
      </div>
    </div>
  );
}
