import { useCallback, useEffect, useState } from "react";
import { HOLO_PRESETS, type HoloPreset } from "./presets";
import {
  getThemeMeta,
  loadStudioSettings,
  saveStudioSettings,
  type HoloThemeId,
  type StudioSettings,
} from "./store/settingsStore";
import { LandingView, type AppView } from "./components/LandingView";
import { GalleryView } from "./components/GalleryView";
import { DocsView } from "./components/DocsView";
import { StudioView } from "./components/StudioView";

function getInitialView(): AppView {
  if (typeof window === "undefined") return "home";
  const params = new URLSearchParams(window.location.search);
  if (params.get("autostart") === "1") return "studio";
  const hash = window.location.hash.replace(/^#\/?/, "").toLowerCase();
  if (hash === "studio" || hash === "gallery" || hash === "docs") {
    return hash;
  }
  return "home";
}

function applyThemeToDocument(theme: HoloThemeId): void {
  const root = document.documentElement;
  root.setAttribute("data-theme", theme);
  const meta = getThemeMeta(theme);
  root.classList.toggle("dark", meta.isDark);
}

export function App() {
  const [view, setView] = useState<AppView>(getInitialView);
  const [settings, setSettings] = useState<StudioSettings>(() => loadStudioSettings());
  const [landingTheme, setLandingTheme] = useState<"light" | "carbon">("light");
  const [selectedPreset, setSelectedPreset] = useState<HoloPreset | null>(HOLO_PRESETS[0]);

  // Keep document theme synchronized with active view
  useEffect(() => {
    const activeTheme: HoloThemeId = view === "studio" ? settings.theme : landingTheme;
    applyThemeToDocument(activeTheme);
  }, [view, settings.theme, landingTheme]);

  // Listen to browser hash navigation (compatible with Cloudflare Pages static SPA)
  useEffect(() => {
    const onHashChange = () => {
      const hash = window.location.hash.replace(/^#\/?/, "").toLowerCase();
      if (hash === "studio" || hash === "gallery" || hash === "docs") {
        setView(hash);
      } else {
        setView("home");
      }
    };
    window.addEventListener("hashchange", onHashChange);
    return () => window.removeEventListener("hashchange", onHashChange);
  }, []);

  const navigate = useCallback((next: AppView) => {
    setView(next);
    const targetHash = next === "home" ? "#/" : `#/${next}`;
    if (window.location.hash !== targetHash) {
      window.location.hash = targetHash;
    }
    window.scrollTo({ top: 0, behavior: "auto" });
  }, []);

  const handleOpenPreset = useCallback(
    (preset: HoloPreset) => {
      setSelectedPreset(preset);
      navigate("studio");
    },
    [navigate]
  );

  const handleUpdateSettings = useCallback((next: StudioSettings) => {
    setSettings(next);
    saveStudioSettings(next);
  }, []);

  const handlePreviewTheme = useCallback((theme: HoloThemeId) => {
    applyThemeToDocument(theme);
  }, []);

  const toggleLandingTheme = useCallback(() => {
    setLandingTheme((prev) => (prev === "light" ? "carbon" : "light"));
  }, []);

  if (view === "studio") {
    return (
      <StudioView
        settings={settings}
        initialPreset={selectedPreset}
        onUpdateSettings={handleUpdateSettings}
        onPreviewTheme={handlePreviewTheme}
        onBackHome={() => navigate("home")}
      />
    );
  }

  if (view === "gallery") {
    return (
      <GalleryView
        isDark={landingTheme === "carbon"}
        onNavigate={navigate}
        onOpenPreset={handleOpenPreset}
        onToggleTheme={toggleLandingTheme}
      />
    );
  }

  if (view === "docs") {
    return (
      <DocsView
        isDark={landingTheme === "carbon"}
        onNavigate={navigate}
        onToggleTheme={toggleLandingTheme}
      />
    );
  }

  return (
    <LandingView
      isDark={landingTheme === "carbon"}
      onNavigate={navigate}
      onOpenPreset={handleOpenPreset}
      onToggleTheme={toggleLandingTheme}
    />
  );
}

export default App;
