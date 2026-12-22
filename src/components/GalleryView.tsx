import { useMemo, useState } from "react";
import { HOLO_PRESETS, type HoloPreset } from "../presets";
import { filterPresets, type PresetCategory } from "../utils/sceneStats";
import { SiteTopBar, type AppView } from "./LandingView";
import { Preset3DPreview } from "./Preset3DPreview";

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

interface GalleryViewProps {
  isDark: boolean;
  onNavigate: (view: AppView) => void;
  onOpenPreset: (preset: HoloPreset) => void;
  onToggleTheme: () => void;
}

export function GalleryView({
  isDark,
  onNavigate,
  onOpenPreset,
  onToggleTheme,
}: GalleryViewProps) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<PresetCategory>("All");

  const filtered = useMemo(
    () => filterPresets(HOLO_PRESETS, query, category),
    [query, category]
  );

  return (
    <div className="min-h-screen flex flex-col ui-page">
      <SiteTopBar
        activeView="gallery"
        isDark={isDark}
        onNavigate={onNavigate}
        onToggleTheme={onToggleTheme}
      />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-8 py-10 sm:py-12">
        <div className="max-w-2xl">
          <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight ui-text-primary">
            Preset gallery
          </h1>
          <p className="mt-2.5 text-sm sm:text-base ui-text-secondary">
            Real 3D assemblies rendered directly from OpenUI Lang. Every preset runs 100% locally
            with zero API keys required.
          </p>
        </div>

        {/* Search + Category Filter Controls */}
        <div className="mt-8 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="relative w-full md:max-w-xs">
            <svg
              className="w-4 h-4 ui-text-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <circle cx="11" cy="11" r="8" />
              <path d="m21 21-4.3-4.3" />
            </svg>
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search constructs..."
              aria-label="Search preset gallery"
              className="w-full h-10 pl-9 pr-3 rounded-lg ui-input text-sm"
            />
          </div>

          <div
            className="flex flex-wrap items-center gap-1 p-1 rounded-lg ui-subtle border ui-border"
            role="tablist"
            aria-label="Filter presets by category"
          >
            {CATEGORIES.map((cat) => {
              const active = category === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setCategory(cat)}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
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

        {filtered.length === 0 ? (
          <div className="mt-14 rounded-xl border ui-border ui-panel p-12 text-center">
            <p className="text-sm font-medium ui-text-primary">No matching presets found</p>
            <p className="text-xs ui-text-muted mt-1">
              Try clearing your search or selecting the All category.
            </p>
            <button
              type="button"
              onClick={() => {
                setQuery("");
                setCategory("All");
              }}
              className="mt-4 h-9 px-4 rounded-lg text-xs font-medium ui-btn cursor-pointer"
            >
              Reset filters
            </button>
          </div>
        ) : (
          <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
            {filtered.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => onOpenPreset(preset)}
                className="group text-left rounded-xl overflow-hidden ui-card flex flex-col transition-all duration-200 hover:-translate-y-0.5 cursor-pointer"
              >
                <div className="w-full aspect-[4/3] preset-stage border-b ui-border p-4 flex items-center justify-center overflow-hidden">
                  <Preset3DPreview
                    preset={preset}
                    className="w-full h-full transition-transform duration-300 group-hover:scale-105"
                  />
                </div>
                <div className="p-4 sm:p-5 flex-1 flex flex-col w-full">
                  <div className="flex items-start justify-between gap-2">
                    <h2 className="text-base font-semibold ui-text-primary leading-snug">
                      {preset.title}
                    </h2>
                    <span className="shrink-0 font-mono-code text-[11px] ui-text-secondary border ui-border rounded-md px-1.5 py-0.5 tabular-nums">
                      {preset.partCount}
                    </span>
                  </div>
                  <p className="mt-2 text-xs sm:text-sm leading-relaxed ui-text-secondary line-clamp-2 flex-1">
                    {preset.description}
                  </p>
                  <div className="mt-4 pt-3 border-t ui-border flex items-center justify-between text-xs">
                    <span className="ui-text-muted font-medium">{preset.category}</span>
                    <span className="font-medium ui-text-accent whitespace-nowrap">
                      Open →
                    </span>
                  </div>
                </div>
              </button>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
