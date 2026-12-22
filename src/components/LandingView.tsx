import { HOLO_PRESETS, type HoloPreset } from "../presets";
import { HoloMascot } from "./HoloMascot";
import { Preset3DPreview } from "./Preset3DPreview";

export type AppView = "home" | "gallery" | "docs" | "studio";

interface SiteTopBarProps {
  activeView: Exclude<AppView, "studio">;
  isDark: boolean;
  onNavigate: (view: AppView) => void;
  onToggleTheme: () => void;
}

export function SiteTopBar({
  activeView,
  isDark,
  onNavigate,
  onToggleTheme,
}: SiteTopBarProps) {
  const navItems: Array<{ id: Exclude<AppView, "studio">; label: string }> = [
    { id: "home", label: "Home" },
    { id: "gallery", label: "Gallery" },
    { id: "docs", label: "Docs" },
  ];

  return (
    <header className="sticky top-0 z-30 w-full pointer-events-none px-3 sm:px-8 pt-3 sm:pt-5">
      <div className="max-w-7xl mx-auto flex items-center justify-between gap-2 sm:gap-4">
        {/* Left: Circular floating mascot-only pill (no HoloLab text) */}
        <button
          type="button"
          onClick={() => onNavigate("home")}
          className="pointer-events-auto w-10 h-10 sm:w-11 sm:h-11 rounded-full ui-floating-pill flex items-center justify-center cursor-pointer transition-transform duration-200 hover:scale-105 shrink-0"
          aria-label="HoloLab Home"
        >
          <HoloMascot className="w-7 h-7 sm:w-8 sm:h-8" alt="" />
        </button>

        {/* Center: Floating borderless rounded-full nav capsule */}
        <nav
          aria-label="Primary navigation"
          className="pointer-events-auto flex items-center gap-0.5 sm:gap-1 p-1 sm:p-1.5 rounded-full ui-floating-pill shrink-0"
        >
          {navItems.map((item) => {
            const active = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className={`px-3 sm:px-4 py-1.5 text-xs sm:text-sm font-medium rounded-full transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  active
                    ? "ui-floating-pill-active"
                    : "ui-text-secondary hover:ui-text-primary"
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Right: Floating GitHub pill, circular theme toggle, and Open Studio CTA */}
        <div className="pointer-events-auto flex items-center gap-1.5 sm:gap-2.5 shrink-0">
          <a
            href="https://github.com/Nirikshak01/hololab"
            target="_blank"
            rel="noreferrer"
            aria-label="GitHub repository"
            className="hidden md:inline-flex items-center gap-1.5 h-10 sm:h-11 px-4 rounded-full text-sm font-medium ui-floating-pill ui-text-primary transition-transform duration-200 hover:scale-[1.03] whitespace-nowrap shrink-0"
          >
            <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z" />
            </svg>
            <span>GitHub</span>
          </a>

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={isDark ? "Switch to Mineral Light theme" : "Switch to Carbon Slate theme"}
            className="w-10 h-10 sm:w-11 sm:h-11 rounded-full ui-floating-pill ui-text-secondary hover:ui-text-primary flex items-center justify-center cursor-pointer transition-transform duration-200 hover:scale-105 shrink-0"
          >
            {isDark ? (
              <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <circle cx="12" cy="12" r="4" />
                <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
              </svg>
            ) : (
              <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
              </svg>
            )}
          </button>

          <button
            type="button"
            onClick={() => onNavigate("studio")}
            className="h-10 sm:h-11 px-3.5 sm:px-5 rounded-full text-xs sm:text-sm font-medium ui-floating-cta transition-all duration-200 hover:scale-[1.03] cursor-pointer whitespace-nowrap shrink-0 flex items-center gap-1.5"
          >
            <span className="hidden sm:inline">Open Studio</span>
            <span className="sm:hidden">Studio</span>
            <span aria-hidden="true">→</span>
          </button>
        </div>
      </div>
    </header>
  );
}

// Organic floating perimeter constellation for desktop (6 on lg, 18 on xl+)
const FLOATER_SLOTS: Array<{
  className: string;
  sizeClass: string;
  floatClass: string;
  delay: string;
}> = [
  // 0: Top-left outer
  {
    className: "top-[82px] left-[2.5%] xl:left-[3%]",
    sizeClass: "w-28 h-28 lg:w-32 lg:h-32 xl:w-[132px] xl:h-[132px] 2xl:w-36 2xl:h-36",
    floatClass: "holo-float-a",
    delay: "0s",
  },
  // 1: Top-right outer
  {
    className: "top-[82px] right-[2.5%] xl:right-[3%]",
    sizeClass: "w-28 h-28 lg:w-32 lg:h-32 xl:w-[132px] xl:h-[132px] 2xl:w-36 2xl:h-36",
    floatClass: "holo-float-b",
    delay: "-1.4s",
  },
  // 2: Mid-left outer
  {
    className: "top-1/2 -translate-y-1/2 left-[1.5%] xl:left-[2%]",
    sizeClass: "w-28 h-28 lg:w-32 lg:h-32 xl:w-[128px] xl:h-[128px] 2xl:w-36 2xl:h-36",
    floatClass: "holo-float-b",
    delay: "-2.8s",
  },
  // 3: Mid-right outer
  {
    className: "top-1/2 -translate-y-1/2 right-[1.5%] xl:right-[2%]",
    sizeClass: "w-28 h-28 lg:w-32 lg:h-32 xl:w-[128px] xl:h-[128px] 2xl:w-36 2xl:h-36",
    floatClass: "holo-float-a",
    delay: "-0.9s",
  },
  // 4: Bottom-left outer
  {
    className: "bottom-5 left-[2.5%] xl:left-[3%]",
    sizeClass: "w-28 h-28 lg:w-32 lg:h-32 xl:w-[132px] xl:h-[132px] 2xl:w-36 2xl:h-36",
    floatClass: "holo-float-a",
    delay: "-3.4s",
  },
  // 5: Bottom-right outer
  {
    className: "bottom-5 right-[2.5%] xl:right-[3%]",
    sizeClass: "w-28 h-28 lg:w-32 lg:h-32 xl:w-[132px] xl:h-[132px] 2xl:w-36 2xl:h-36",
    floatClass: "holo-float-b",
    delay: "-2.1s",
  },
  // 6: Top-inner-left (xl+)
  {
    className: "hidden xl:block top-[84px] left-[19%]",
    sizeClass: "w-28 h-28 2xl:w-32 2xl:h-32",
    floatClass: "holo-float-b",
    delay: "-0.6s",
  },
  // 7: Top-inner-right (xl+)
  {
    className: "hidden xl:block top-[84px] right-[19%]",
    sizeClass: "w-28 h-28 2xl:w-32 2xl:h-32",
    floatClass: "holo-float-a",
    delay: "-1.9s",
  },
  // 8: Bottom-inner-left (xl+)
  {
    className: "hidden xl:block bottom-5 left-[19.5%]",
    sizeClass: "w-28 h-28 2xl:w-32 2xl:h-32",
    floatClass: "holo-float-a",
    delay: "-2.6s",
  },
  // 9: Bottom-inner-right (xl+)
  {
    className: "hidden xl:block bottom-5 right-[19.5%]",
    sizeClass: "w-28 h-28 2xl:w-32 2xl:h-32",
    floatClass: "holo-float-b",
    delay: "-3.1s",
  },
  // 10: Top-center-left (xl+)
  {
    className: "hidden xl:block top-[94px] left-[36%]",
    sizeClass: "w-24 h-24 2xl:w-28 2xl:h-28",
    floatClass: "holo-float-a",
    delay: "-1.1s",
  },
  // 11: Top-center-right (xl+)
  {
    className: "hidden xl:block top-[94px] right-[36%]",
    sizeClass: "w-24 h-24 2xl:w-28 2xl:h-28",
    floatClass: "holo-float-b",
    delay: "-2.4s",
  },
  // 12: Upper-mid-left diagonal flank (xl+)
  {
    className: "hidden xl:block top-[28%] left-[11.5%]",
    sizeClass: "w-24 h-24 2xl:w-28 2xl:h-28",
    floatClass: "holo-float-b",
    delay: "-1.7s",
  },
  // 13: Upper-mid-right diagonal flank (xl+)
  {
    className: "hidden xl:block top-[28%] right-[11.5%]",
    sizeClass: "w-24 h-24 2xl:w-28 2xl:h-28",
    floatClass: "holo-float-a",
    delay: "-0.4s",
  },
  // 14: Lower-mid-left diagonal flank (xl+)
  {
    className: "hidden xl:block bottom-[24%] left-[11.5%]",
    sizeClass: "w-24 h-24 2xl:w-28 2xl:h-28",
    floatClass: "holo-float-a",
    delay: "-2.9s",
  },
  // 15: Lower-mid-right diagonal flank (xl+)
  {
    className: "hidden xl:block bottom-[24%] right-[11.5%]",
    sizeClass: "w-24 h-24 2xl:w-28 2xl:h-28",
    floatClass: "holo-float-b",
    delay: "-1.3s",
  },
  // 16: Bottom-center-left (xl+)
  {
    className: "hidden xl:block bottom-5 left-[36.5%]",
    sizeClass: "w-24 h-24 2xl:w-28 2xl:h-28",
    floatClass: "holo-float-b",
    delay: "-0.8s",
  },
  // 17: Bottom-center-right (xl+)
  {
    className: "hidden xl:block bottom-5 right-[36.5%]",
    sizeClass: "w-24 h-24 2xl:w-28 2xl:h-28",
    floatClass: "holo-float-a",
    delay: "-2.2s",
  },
];

interface LandingViewProps {
  isDark: boolean;
  onNavigate: (view: AppView) => void;
  onOpenPreset: (preset: HoloPreset) => void;
  onToggleTheme: () => void;
}

export function LandingView({
  isDark,
  onNavigate,
  onOpenPreset,
  onToggleTheme,
}: LandingViewProps) {
  return (
    <div className="relative h-[100dvh] w-full overflow-hidden flex flex-col ui-page studio-dot-grid">
      <div className="absolute top-0 inset-x-0 z-30 pointer-events-none">
        <SiteTopBar
          activeView="home"
          isDark={isDark}
          onNavigate={onNavigate}
          onToggleTheme={onToggleTheme}
        />
      </div>

      {/* Single Non-Scrolling Full-Viewport Editorial Hero with Floating Real 3D Objects */}
      <main className="relative flex-1 min-h-0 flex flex-col items-center justify-center overflow-hidden px-5 sm:px-8 pt-16 pb-6">
        {/* Desktop Perimeter Floating 3D Holograms (Zero Card Boxes!) */}
        <div className="hidden lg:block pointer-events-none absolute inset-0 max-w-[1440px] mx-auto">
          {HOLO_PRESETS.slice(0, FLOATER_SLOTS.length).map((preset, idx) => {
            const slot = FLOATER_SLOTS[idx];
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => onOpenPreset(preset)}
                aria-label={`Open ${preset.title} in Studio`}
                className={`pointer-events-auto group absolute ${slot.className} ${slot.floatClass} cursor-pointer focus:outline-none rounded-2xl`}
                style={{ animationDelay: slot.delay }}
              >
                <div
                  className={`${slot.sizeClass} transition-transform duration-300 ease-out group-hover:scale-110`}
                >
                  <Preset3DPreview preset={preset} className="w-full h-full" />
                </div>
                <span
                  className="pointer-events-none opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition-opacity duration-200 absolute left-1/2 -translate-x-1/2 -bottom-2 translate-y-full px-2.5 py-1 rounded-md text-[11px] font-medium whitespace-nowrap ui-hud-strong ui-text-primary z-20"
                >
                  {preset.title}
                  <span className="ml-1.5 font-mono-code ui-text-accent">
                    {preset.partCount}
                  </span>
                </span>
              </button>
            );
          })}
        </div>

        {/* Center Editorial Hero Copy */}
        <div className="relative z-10 max-w-xl lg:max-w-2xl mx-auto text-center">
          <h1
            className="text-4xl sm:text-5xl lg:text-[58px] font-semibold tracking-tight leading-[1.2] ui-text-primary"
            style={{ textWrap: "balance" }}
          >
            Project with{" "}
            <span className="relative inline-flex items-center align-middle overflow-visible rounded-full ui-floating-pill h-[0.78em] pl-[1.22em] pr-[0.38em] ml-[0.14em] mr-[0.06em] -translate-y-[0.08em] whitespace-nowrap">
              <HoloMascot
                className="pointer-events-none select-none absolute -left-[0.06em] top-1/2 -translate-y-[53%] w-[1.16em] h-[1.16em] object-contain drop-shadow-[0_4px_10px_rgba(15,23,42,0.14)]"
                alt=""
              />
              <span
                className="text-[0.58em] font-bold tracking-[-0.03em] leading-none ui-text-primary"
                style={{ fontFamily: "'Bricolage Grotesque', var(--font-sans)" }}
              >
                HoloLab
              </span>
            </span>{" "}
            in one sentence.
          </h1>

          <p
            className="mt-5 sm:mt-6 text-sm sm:text-lg leading-relaxed ui-text-secondary max-w-lg mx-auto"
            style={{ textWrap: "balance" }}
          >
            Real-time 3D holographic CAD assemblies, live OpenUI Lang streaming, and interactive
            inspection — rendered right in your browser.
          </p>

          <div className="mt-7 sm:mt-8 flex flex-wrap items-center justify-center gap-3 sm:gap-4">
            <button
              type="button"
              onClick={() => onNavigate("studio")}
              className="h-11 px-6 rounded-full text-sm font-medium ui-floating-cta transition-all duration-200 hover:scale-[1.03] cursor-pointer whitespace-nowrap flex items-center gap-2"
            >
              <span>Open Studio</span>
              <span aria-hidden="true">→</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate("gallery")}
              className="h-11 px-5 rounded-full text-sm font-medium ui-text-secondary hover:ui-text-primary transition-colors cursor-pointer whitespace-nowrap flex items-center gap-1.5"
            >
              <span>Browse gallery</span>
              <span aria-hidden="true">→</span>
            </button>
          </div>
        </div>

        {/* Mobile & Portrait Tablet Compact Horizontal Strip of Floating 3D Objects (< 1024px) */}
        <div className="lg:hidden w-full mt-8 sm:mt-10 -mx-5 px-5 sm:-mx-8 sm:px-8">
          <div className="flex items-start gap-4 sm:gap-5 overflow-x-auto no-scrollbar pb-2 pt-1 px-1 snap-x snap-mandatory">
            {HOLO_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => onOpenPreset(preset)}
                className="snap-center shrink-0 w-28 sm:w-32 flex flex-col items-center gap-1.5 cursor-pointer group"
              >
                <div className="w-24 h-24 sm:w-28 sm:h-28 transition-transform duration-200 group-active:scale-95">
                  <Preset3DPreview preset={preset} className="w-full h-full" />
                </div>
                <span className="text-[11px] sm:text-xs font-medium ui-text-secondary text-center leading-tight line-clamp-1">
                  {preset.title}
                </span>
              </button>
            ))}
          </div>
        </div>
      </main>
    </div>
  );
}
