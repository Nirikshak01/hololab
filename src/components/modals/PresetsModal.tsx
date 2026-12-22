import { useEffect, useMemo, useState } from "react";
import { HOLO_PRESETS, type HoloPreset } from "../../presets";
import { filterPresets, type PresetCategory } from "../../utils/sceneStats";
import { Preset3DPreview } from "../Preset3DPreview";

const CATEGORIES: PresetCategory[] = [
  "All",
  "Aerospace",
  "Energy",
  "Space",
  "Bio-Med",
  "Robotics",
  "Computing",
  "Automotive",
];

interface PresetsModalProps {
  open: boolean;
  activePresetId: string | null;
  onClose: () => void;
  onSelectPreset: (preset: HoloPreset) => void;
}

export function PresetsModal({
  open,
  activePresetId,
  onClose,
  onSelectPreset,
}: PresetsModalProps) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<PresetCategory>("All");

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  const filtered = useMemo(
    () => filterPresets(HOLO_PRESETS, query, category),
    [query, category]
  );

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-3 sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Studio Presets"
    >
      <div
        className="w-full max-w-5xl max-h-[88dvh] rounded-xl ui-hud-strong flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="shrink-0 px-4 sm:px-6 py-3.5 sm:py-4 border-b ui-border flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h2 className="text-base sm:text-lg font-semibold ui-text-primary">Studio presets</h2>
            <p className="text-xs ui-text-muted mt-0.5 truncate sm:whitespace-normal">
              Load any OpenUI Lang assembly directly into the 3D chamber.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close presets modal"
            className="w-8 h-8 rounded-lg ui-btn flex items-center justify-center cursor-pointer text-base leading-none shrink-0"
          >
            ×
          </button>
        </div>

        {/* Search + Wrapping Filter Pills */}
        <div className="shrink-0 px-4 sm:px-6 py-3 border-b ui-border flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search presets..."
            aria-label="Search studio presets"
            className="w-full sm:w-64 h-9 px-3 rounded-lg ui-input text-sm"
          />
          <div className="flex flex-wrap items-center gap-1 p-1 rounded-lg ui-subtle border ui-border">
            {CATEGORIES.map((cat) => {
              const active = category === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(cat)}
                  className={`px-2.5 py-1 rounded-md text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                    active
                      ? "ui-panel ui-text-primary shadow-sm"
                      : "ui-text-secondary hover:ui-text-primary"
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>
        </div>

        {/* Responsive Preset Grid (1-col mobile, 2-col sm, 3-col lg) */}
        <div className="flex-1 min-h-0 overflow-y-auto holo-scroll p-3 sm:p-6">
          {filtered.length === 0 ? (
            <div className="py-12 text-center text-sm ui-text-muted">
              No presets match &ldquo;{query}&rdquo;.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 sm:gap-4">
              {filtered.map((preset) => {
                const isLoaded = activePresetId === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => {
                      onSelectPreset(preset);
                      onClose();
                    }}
                    className={`group text-left rounded-xl overflow-hidden flex flex-col transition-all cursor-pointer ui-panel ${
                      isLoaded ? "border-[1.5px]" : "border ui-border hover:border-[var(--border-strong)]"
                    }`}
                    style={isLoaded ? { borderColor: "var(--accent)" } : undefined}
                  >
                    <div className="w-full aspect-[4/3] preset-stage border-b ui-border p-4 flex items-center justify-center overflow-hidden">
                      <Preset3DPreview
                        preset={preset}
                        className="w-full h-full transition-transform duration-300 group-hover:scale-105"
                      />
                    </div>
                    <div className="p-3.5 sm:p-4 flex-1 flex flex-col w-full">
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="text-sm font-semibold ui-text-primary leading-snug">
                          {preset.title}
                        </h3>
                        <span className="shrink-0 font-mono-code text-[11px] ui-text-secondary border ui-border rounded-md px-1.5 py-0.5 tabular-nums">
                          {preset.partCount}
                        </span>
                      </div>
                      <p className="mt-1.5 text-xs leading-relaxed ui-text-secondary line-clamp-2 flex-1">
                        {preset.description}
                      </p>
                      <div className="mt-3.5 pt-2.5 border-t ui-border flex items-center justify-between text-xs">
                        <span className="ui-text-muted font-medium">{preset.category}</span>
                        <span
                          className={`font-medium whitespace-nowrap ${
                            isLoaded ? "ui-text-accent" : "ui-text-primary group-hover:ui-text-accent"
                          }`}
                        >
                          {isLoaded ? "Loaded" : "Open →"}
                        </span>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
