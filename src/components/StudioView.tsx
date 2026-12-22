import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  createHoloParser,
  estimateTokenSavings,
  extractHoloScene,
  type AxisValue,
  type HoloControlData,
  type HoloCutawayData,
  type HoloSceneState,
} from "../library";
import { HOLO_PRESETS, type HoloPreset } from "../presets";
import {
  HoloEngine,
  type HoloCameraView,
  type HoloToolMode,
  type MeasureReadout,
  type SelectedPartProjection,
  type TransformCommitPatch,
} from "../holoEngine";
import { evaluateMetricValue, patchObjectTransformInCode } from "../utils/spatialValidator";
import { NeedsApiKeyError, streamOpenUIGeneration } from "../llmClient";
import {
  createDesignId,
  deleteDesign,
  listDesigns,
  saveDesign,
  type SavedDesign,
} from "../store/designStore";
import {
  getThemeMeta,
  STREAM_SPEED_META,
  THEME_LIST,
  type HoloThemeId,
  type StreamSpeedId,
  type StudioSettings,
} from "../store/settingsStore";
import {
  countOpenUILines,
  createDesignBundle,
  parseDesignBundle,
  sanitizeFilename,
  type ChatMessage,
} from "../utils/sceneStats";
import { HoloMascot } from "./HoloMascot";
import { OpenUICodeView } from "./OpenUICodeView";
import { PresetsModal } from "./modals/PresetsModal";
import { DesignsModal } from "./modals/DesignsModal";
import { ExportPopover } from "./modals/ExportPopover";
import { SettingsModal } from "./modals/SettingsModal";

const parser = createHoloParser();

interface StudioViewProps {
  settings: StudioSettings;
  initialPreset: HoloPreset | null;
  onUpdateSettings: (next: StudioSettings) => void;
  onPreviewTheme: (theme: HoloThemeId) => void;
  onBackHome: () => void;
}

function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function downloadDataUrl(dataUrl: string, filename: string): void {
  const a = document.createElement("a");
  a.href = dataUrl;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}

export function StudioView({
  settings,
  initialPreset,
  onUpdateSettings,
  onPreviewTheme,
  onBackHome,
}: StudioViewProps) {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const viewportSectionRef = useRef<HTMLElement | null>(null);
  const engineRef = useRef<HoloEngine | null>(null);
  const streamTimerRef = useRef<number | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const autosaveTimerRef = useRef<number | null>(null);
  const imageInputRef = useRef<HTMLInputElement | null>(null);
  const chatEndRef = useRef<HTMLDivElement | null>(null);
  const [leftOpen, setLeftOpen] = useState(true);
  const [rightOpen, setRightOpen] = useState(true);
  const toolbarRef = useRef<HTMLDivElement | null>(null);
  const toolbarDragRef = useRef<{
    active: boolean;
    startX: number;
    startScrollLeft: number;
    moved: boolean;
  }>({ active: false, startX: 0, startScrollLeft: 0, moved: false });
  const [toolbarScroll, setToolbarScroll] = useState<{
    canLeft: boolean;
    canRight: boolean;
  }>({ canLeft: false, canRight: false });

  const updateToolbarScroll = useCallback(() => {
    const el = toolbarRef.current;
    if (!el) return;
    setToolbarScroll({
      canLeft: el.scrollLeft > 4,
      canRight: el.scrollLeft + el.clientWidth < el.scrollWidth - 4,
    });
  }, []);

  useEffect(() => {
    updateToolbarScroll();
    const el = toolbarRef.current;
    if (!el) return;
    const ro = new ResizeObserver(updateToolbarScroll);
    ro.observe(el);
    window.addEventListener("resize", updateToolbarScroll);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", updateToolbarScroll);
    };
  }, [updateToolbarScroll, leftOpen, rightOpen]);

  const scrollToolbarBy = useCallback((delta: number) => {
    const el = toolbarRef.current;
    if (!el) return;
    el.scrollBy({ left: delta, behavior: "smooth" });
  }, []);

  const handleToolbarPointerDown = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      const el = toolbarRef.current;
      if (!el || e.pointerType === "touch") return; // native touch swipe is already smooth on mobile
      toolbarDragRef.current = {
        active: true,
        startX: e.clientX,
        startScrollLeft: el.scrollLeft,
        moved: false,
      };
    },
    []
  );

  const handleToolbarPointerMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      const st = toolbarDragRef.current;
      const el = toolbarRef.current;
      if (!st.active || !el) return;
      const dx = e.clientX - st.startX;
      if (Math.abs(dx) > 6) st.moved = true;
      if (st.moved) {
        el.scrollLeft = st.startScrollLeft - dx;
      }
    },
    []
  );

  const handleToolbarPointerUp = useCallback(() => {
    toolbarDragRef.current.active = false;
    window.setTimeout(() => {
      toolbarDragRef.current.moved = false;
    }, 0);
  }, []);

  const handleToolbarClickCapture = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      if (toolbarDragRef.current.moved) {
        e.preventDefault();
        e.stopPropagation();
      }
    },
    []
  );
  const [rightTab, setRightTab] = useState<"inspect" | "code">("inspect");
  const [mobileDrawer, setMobileDrawer] = useState<"none" | "chat" | "edit">("none");
  const [bomOpen, setBomOpen] = useState(true);

  const [architectMode, setArchitectMode] = useState<"new" | "edit">("new");
  const [promptText, setPromptText] = useState("");
  const [attachedImage, setAttachedImage] = useState<string | null>(null);
  const [chatHistory, setChatHistory] = useState<ChatMessage[]>([]);

  const [activeDesignId, setActiveDesignId] = useState<string>(() => createDesignId());
  const [activePresetId, setActivePresetId] = useState<string | null>(
    (initialPreset ?? HOLO_PRESETS[0]).id
  );
  const [activeTitle, setActiveTitle] = useState<string>(
    (initialPreset ?? HOLO_PRESETS[0]).title
  );
  const [code, setCode] = useState<string>("");
  const [sceneState, setSceneState] = useState<HoloSceneState | null>(null);
  const [isStreaming, setIsStreaming] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);

  const [explodeVal, setExplodeVal] = useState(0);
  const [speedVal, setSpeedVal] = useState(1);
  const [bloomVal, setBloomVal] = useState(settings.bloom ? 0.45 : 0);
  const [wireframeOn, setWireframeOn] = useState(settings.wireframe);
  const [autoRotateOn, setAutoRotateOn] = useState(settings.autoRotate);
  const [groundGridOn, setGroundGridOn] = useState(settings.groundGrid);
  const [cameraView, setCameraView] = useState<HoloCameraView>("iso");
  const [toolMode, setToolMode] = useState<HoloToolMode>("orbit");
  const [cutaway, setCutaway] = useState<HoloCutawayData>({
    axis: "z",
    position: 0,
    enabled: false,
  });
  const [measureReadout, setMeasureReadout] = useState<MeasureReadout | null>(null);
  const [showTelemetryHud, setShowTelemetryHud] = useState(true);
  const [undoStack, setUndoStack] = useState<string[]>([]);
  const [redoStack, setRedoStack] = useState<string[]>([]);
  const [hiddenParts, setHiddenParts] = useState<Record<string, boolean>>({});
  const [fps, setFps] = useState<number>(60);
  const [contextLost, setContextLost] = useState(false);

  const [selectedPart, setSelectedPart] = useState<SelectedPartProjection | null>(null);
  const [hoveredLabel, setHoveredLabel] = useState<string | null>(null);
  const [laserProj, setLaserProj] = useState<{ x: number; y: number; visible: boolean } | null>(null);

  const codeRef = useRef(code);
  codeRef.current = code;

  const [savedDesigns, setSavedDesigns] = useState<SavedDesign[]>([]);
  const [presetsModalOpen, setPresetsModalOpen] = useState(false);
  const [designsModalOpen, setDesignsModalOpen] = useState(false);
  const [exportMenuOpen, setExportMenuOpen] = useState(false);
  const [settingsModalOpen, setSettingsModalOpen] = useState(false);
  const [settingsNotice, setSettingsNotice] = useState<string | null>(null);
  const [isExportingGlb, setIsExportingGlb] = useState(false);

  const [toast, setToast] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 2400);
  }, []);

  // Load saved IndexedDB designs on mount
  const refreshDesigns = useCallback(async () => {
    const items = await listDesigns();
    setSavedDesigns(items);
  }, []);

  useEffect(() => {
    void refreshDesigns();
  }, [refreshDesigns]);

  // Stop any running stream cleanly
  const stopActiveStream = useCallback(() => {
    if (streamTimerRef.current !== null) {
      window.clearInterval(streamTimerRef.current);
      streamTimerRef.current = null;
    }
    if (abortRef.current) {
      abortRef.current.abort();
      abortRef.current = null;
    }
    setIsStreaming(false);
  }, []);

  // Refs for latest settings inside callbacks & WebGL mount effect
  const settingsRef = useRef(settings);
  settingsRef.current = settings;

  // Parse OpenUI Lang string and reconcile with Three.js engine
  const parseAndApply = useCallback(
    (
      nextCode: string,
      opts?: { resetCamera?: boolean; applyControlDefaults?: boolean }
    ): HoloSceneState | null => {
      setCode(nextCode);
      const parseResult = parser.parse(nextCode);
      const parsed = extractHoloScene(parseResult);
      if (parsed && engineRef.current) {
        setSceneState(parsed);
        engineRef.current.reconcile(parsed, Boolean(opts?.resetCamera));
        if (opts?.applyControlDefaults) {
          const cur = settingsRef.current;
          for (const c of parsed.controls) {
            if (c.param === "explode") {
              engineRef.current.setParam("explode", c.value);
              setExplodeVal(c.value);
            } else if (c.param === "speed") {
              engineRef.current.setParam("speed", c.value);
              setSpeedVal(c.value);
            } else if (c.param === "bloom") {
              const targetBloom = cur.bloom ? c.value : 0;
              engineRef.current.setParam("bloom", targetBloom);
              setBloomVal(targetBloom);
            } else if (c.param === "wireframe") {
              const nextW = cur.wireframe ? true : c.value >= 0.5;
              engineRef.current.setParam("wireframe", nextW ? 1 : 0);
              setWireframeOn(nextW);
            } else if (c.param === "autoRotate") {
              engineRef.current.setParam("autoRotate", cur.autoRotate ? 1 : 0);
              setAutoRotateOn(cur.autoRotate);
            }
          }
          if (parsed.cutaway) {
            setCutaway(parsed.cutaway);
            engineRef.current.setCutaway(parsed.cutaway);
          } else {
            const resetCut: HoloCutawayData = { axis: "z", position: 0, enabled: false };
            setCutaway(resetCut);
            engineRef.current.setCutaway(resetCut);
          }
        }
      }
      return parsed;
    },
    []
  );

  // Mount Three.js HoloEngine ONCE
  useEffect(() => {
    const mount = canvasMountRef.current;
    if (!mount) return;

    const engine = new HoloEngine(mount, {
      onSelectPart: (sel) => {
        setSelectedPart(sel);
        if (sel) {
          setLaserProj({ x: sel.screenX, y: sel.screenY, visible: sel.visible });
        } else {
          setLaserProj(null);
        }
      },
      onHoverPart: (part) => {
        setHoveredLabel(part ? `${part.label} (${part.shape} · ${part.material})` : null);
      },
      onProjectionUpdate: (proj) => setLaserProj(proj),
      onContextLost: (lost) => setContextLost(lost),
      onFpsUpdate: (nextFps) => setFps(nextFps),
      onMeasureUpdate: (readout) => setMeasureReadout(readout),
      onTransformCommit: (targetId: string, patch: TransformCommitPatch) => {
        const prev = codeRef.current;
        if (!prev.trim()) return;
        const patched = patchObjectTransformInCode(prev, targetId, patch);
        if (patched !== prev) {
          setUndoStack((st) => [...st.slice(-29), prev]);
          setRedoStack([]);
          parseAndApply(patched, { resetCamera: false, applyControlDefaults: false });
          showToast(`Updated ${targetId}`);
        }
      },
    });

    engine.setTheme(settingsRef.current.theme);
    engine.setGroundGridVisible(settingsRef.current.groundGrid);
    engine.setParam("autoRotate", settingsRef.current.autoRotate ? 1 : 0);
    engine.setParam("wireframe", settingsRef.current.wireframe ? 1 : 0);
    engine.setParam("bloom", settingsRef.current.bloom ? 0.45 : 0);

    engineRef.current = engine;

    return () => {
      stopActiveStream();
      engine.dispose();
      engineRef.current = null;
    };
  }, [stopActiveStream, parseAndApply, showToast]);

  // Sync theme / viewport defaults when settings change
  useEffect(() => {
    const engine = engineRef.current;
    if (!engine) return;
    engine.setTheme(settings.theme);
  }, [settings.theme]);

  // Stream arbitrary OpenUI Lang text respecting settings.streamSpeed
  const streamCodeText = useCallback(
    (
      fullText: string,
      meta: { presetId: string | null; title: string; designId?: string; chat?: ChatMessage[] }
    ) => {
      stopActiveStream();
      setErrorMsg(null);
      setIsEditMode(false);
      setHiddenParts({});
      setSelectedPart(null);
      setLaserProj(null);

      setActivePresetId(meta.presetId);
      setActiveTitle(meta.title);
      if (meta.designId) setActiveDesignId(meta.designId);
      if (meta.chat) setChatHistory(meta.chat);

      engineRef.current?.clearScene();
      engineRef.current?.setParam("explode", 0);
      engineRef.current?.clearMeasure();
      setMeasureReadout(null);
      setToolMode("orbit");
      engineRef.current?.setToolMode("orbit");
      setUndoStack([]);
      setRedoStack([]);
      setExplodeVal(0);

      const speedMeta = STREAM_SPEED_META[settingsRef.current.streamSpeed];
      if (speedMeta.lineDelayMs <= 0) {
        parseAndApply(fullText, { resetCamera: true, applyControlDefaults: true });
        setIsStreaming(false);
        return;
      }

      setIsStreaming(true);
      const lines = fullText.split("\n");
      let lineIdx = 1;
      let cameraInitialized = false;

      const step = () => {
        const slice = lines.slice(0, lineIdx).join("\n");
        const done = lineIdx >= lines.length;
        parseAndApply(slice, {
          resetCamera: !cameraInitialized,
          applyControlDefaults: done,
        });
        cameraInitialized = true;
        if (done) {
          if (streamTimerRef.current !== null) {
            window.clearInterval(streamTimerRef.current);
            streamTimerRef.current = null;
          }
          setIsStreaming(false);
        } else {
          lineIdx += 1;
        }
      };

      step();
      if (lines.length > 1) {
        streamTimerRef.current = window.setInterval(step, speedMeta.lineDelayMs);
      }
    },
    [parseAndApply, stopActiveStream]
  );

  // Stream initial preset once engine mounts (StrictMode safe, never re-runs on viewport toggles)
  const streamCodeTextRef = useRef(streamCodeText);
  streamCodeTextRef.current = streamCodeText;
  useEffect(() => {
    const preset = initialPreset ?? HOLO_PRESETS[0];
    streamCodeTextRef.current(preset.code, {
      presetId: preset.id,
      title: preset.title,
      designId: `preset-${preset.id}`,
    });
    return () => {
      stopActiveStream();
    };
  }, [initialPreset, stopActiveStream]);

  // Autosave active construct into IndexedDB (debounced)
  useEffect(() => {
    if (!code.trim() || isStreaming) return;
    if (autosaveTimerRef.current !== null) window.clearTimeout(autosaveTimerRef.current);
    autosaveTimerRef.current = window.setTimeout(() => {
      let thumb: string | undefined;
      try {
        thumb = engineRef.current?.captureSnapshot();
      } catch {
        thumb = undefined;
      }
      const record: SavedDesign = {
        id: activeDesignId,
        title: activeTitle || sceneState?.title || "Untitled Construct",
        code,
        chatHistory,
        partCount: sceneState?.parts.length ?? 0,
        lineCount: countOpenUILines(code),
        updatedAt: Date.now(),
        thumbnailDataUrl: thumb,
      };
      void saveDesign(record).then(() => refreshDesigns());
    }, 900);
    return () => {
      if (autosaveTimerRef.current !== null) window.clearTimeout(autosaveTimerRef.current);
    };
  }, [code, isStreaming, activeDesignId, activeTitle, sceneState, chatHistory, refreshDesigns]);

  // Auto-scroll architect feed
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chatHistory, isStreaming]);

  // Parameter handlers
  const handleExplodeChange = useCallback((next: number) => {
    const clamped = Math.max(0, Math.min(1, next));
    setExplodeVal(clamped);
    engineRef.current?.setParam("explode", clamped);
  }, []);

  const handleSpeedChange = useCallback((next: number) => {
    setSpeedVal(next);
    engineRef.current?.setParam("speed", next);
  }, []);

  const handleBloomChange = useCallback(
    (next: number) => {
      setBloomVal(next);
      engineRef.current?.setParam("bloom", next);
      onUpdateSettings({ ...settingsRef.current, bloom: next > 0.02 });
    },
    [onUpdateSettings]
  );

  const handleToggleWireframe = useCallback(() => {
    setWireframeOn((prev) => {
      const next = !prev;
      engineRef.current?.setParam("wireframe", next ? 1 : 0);
      onUpdateSettings({ ...settingsRef.current, wireframe: next });
      return next;
    });
  }, [onUpdateSettings]);

  const handleToggleAutoRotate = useCallback(() => {
    setAutoRotateOn((prev) => {
      const next = !prev;
      engineRef.current?.setParam("autoRotate", next ? 1 : 0);
      onUpdateSettings({ ...settingsRef.current, autoRotate: next });
      return next;
    });
  }, [onUpdateSettings]);

  const handleToggleGroundGrid = useCallback(() => {
    setGroundGridOn((prev) => {
      const next = !prev;
      engineRef.current?.setGroundGridVisible(next);
      onUpdateSettings({ ...settingsRef.current, groundGrid: next });
      return next;
    });
  }, [onUpdateSettings]);

  const handleSetCameraView = useCallback(
    (view: HoloCameraView) => {
      setCameraView(view);
      engineRef.current?.setCameraView(view);
      showToast(`Camera view: ${view.toUpperCase()}`);
    },
    [showToast]
  );

  const handleResetCamera = useCallback(() => {
    setCameraView("iso");
    engineRef.current?.resetCamera();
  }, []);

  const handleToolModeChange = useCallback(
    (next: HoloToolMode) => {
      setToolMode(next);
      engineRef.current?.setToolMode(next);
      if (next === "measure") {
        showToast("Measure mode: click two parts");
      } else if (next === "translate" || next === "rotate" || next === "scale") {
        showToast(`${next[0].toUpperCase() + next.slice(1)} gizmo: select a part to drag`);
      } else {
        setMeasureReadout(null);
      }
    },
    [showToast]
  );

  const handleCutawayChange = useCallback((next: HoloCutawayData) => {
    setCutaway(next);
    engineRef.current?.setCutaway(next);
  }, []);

  const handleUndo = useCallback(() => {
    setUndoStack((prev) => {
      if (prev.length === 0) return prev;
      const last = prev[prev.length - 1];
      setRedoStack((r) => [...r.slice(-29), codeRef.current]);
      parseAndApply(last, { resetCamera: false, applyControlDefaults: false });
      showToast("Undid change");
      return prev.slice(0, -1);
    });
  }, [parseAndApply, showToast]);

  const handleRedo = useCallback(() => {
    setRedoStack((prev) => {
      if (prev.length === 0) return prev;
      const nextCode = prev[prev.length - 1];
      setUndoStack((u) => [...u.slice(-29), codeRef.current]);
      parseAndApply(nextCode, { resetCamera: false, applyControlDefaults: false });
      showToast("Redid change");
      return prev.slice(0, -1);
    });
  }, [parseAndApply, showToast]);

  const handleTogglePartVisibility = useCallback((partId: string) => {
    setHiddenParts((prev) => {
      const nextHidden = !prev[partId];
      engineRef.current?.setPartVisibility(partId, !nextHidden);
      return { ...prev, [partId]: nextHidden };
    });
  }, []);

  const handleReplay = useCallback(() => {
    if (!code.trim()) return;
    streamCodeText(code, {
      presetId: activePresetId,
      title: activeTitle,
      designId: activeDesignId,
    });
  }, [code, activePresetId, activeTitle, activeDesignId, streamCodeText]);

  // Keyboard shortcuts: H, Esc, R, X, E
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (document.activeElement?.tagName || "").toLowerCase();
      if (tag === "input" || tag === "textarea" || tag === "select") return;
      if (presetsModalOpen || designsModalOpen || settingsModalOpen) return;

      const key = e.key.toLowerCase();
      if ((e.metaKey || e.ctrlKey) && key === "z") {
        e.preventDefault();
        if (e.shiftKey) handleRedo();
        else handleUndo();
      } else if (key === "h") {
        setRightOpen((prev) => !prev);
      } else if (key === "e") {
        handleExplodeChange(explodeVal > 0.4 ? 0 : 0.85);
      } else if (key === "x") {
        handleToggleWireframe();
      } else if (key === "r") {
        handleResetCamera();
      } else if (e.key === "Escape") {
        setExportMenuOpen(false);
        engineRef.current?.selectPartById(null);
        engineRef.current?.clearMeasure();
        setMeasureReadout(null);
        if (toolMode !== "orbit") {
          setToolMode("orbit");
          engineRef.current?.setToolMode("orbit");
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    presetsModalOpen,
    designsModalOpen,
    settingsModalOpen,
    explodeVal,
    toolMode,
    handleExplodeChange,
    handleToggleWireframe,
    handleResetCamera,
    handleUndo,
    handleRedo,
  ]);

  // AI Architect Submit Handler
  const handleSendPrompt = useCallback(async () => {
    const trimmed = promptText.trim();
    if (!trimmed || isStreaming) return;

    const userMsg: ChatMessage = {
      id: `msg-u-${Date.now()}`,
      role: "user",
      content: trimmed,
      mode: architectMode,
      imageDataUrl: attachedImage ?? undefined,
      timestamp: Date.now(),
    };
    const nextHistory = [...chatHistory, userMsg];
    setChatHistory(nextHistory);
    setPromptText("");
    const currentImage = attachedImage ?? undefined;
    setAttachedImage(null);
    setErrorMsg(null);
    setIsEditMode(false);

    if (architectMode === "new") {
      engineRef.current?.clearScene();
      setActivePresetId(null);
      setActiveDesignId(createDesignId());
      setActiveTitle(trimmed.slice(0, 36));
      setHiddenParts({});
      setExplodeVal(0);
      engineRef.current?.setParam("explode", 0);
    }

    stopActiveStream();
    const controller = new AbortController();
    abortRef.current = controller;
    setIsStreaming(true);

    let cameraResetDone = architectMode === "edit";

    try {
      const finalCode = await streamOpenUIGeneration({
        prompt: trimmed,
        mode: architectMode,
        currentCode: architectMode === "edit" ? code : undefined,
        imageDataUrl: currentImage,
        settings: settingsRef.current,
        signal: controller.signal,
        onChunk: (clean) => {
          const parsed = parseAndApply(clean, {
            resetCamera: !cameraResetDone,
            applyControlDefaults: false,
          });
          if (parsed && !cameraResetDone) {
            cameraResetDone = true;
            setActiveTitle(parsed.title);
          }
        },
      });

      abortRef.current = null;
      const finalScene = parseAndApply(finalCode, {
        resetCamera: !cameraResetDone,
        applyControlDefaults: true,
      });

      if (finalScene) {
        setActiveTitle(finalScene.title);
      }

      setChatHistory((prev) => [
        ...prev,
        {
          id: `msg-a-${Date.now()}`,
          role: "assistant",
          content: finalScene
            ? `Materialized ${finalScene.title} (${finalScene.parts.length} parts, ${finalScene.rings.length} rings).`
            : "Stream complete. Review the generated script in the Code tab.",
          mode: architectMode,
          timestamp: Date.now(),
        },
      ]);
      setIsStreaming(false);
      showToast(
        architectMode === "edit"
          ? "Updated active construct"
          : `Materialized ${finalScene?.title ?? "new construct"}`
      );
    } catch (err) {
      abortRef.current = null;
      setIsStreaming(false);
      if (err instanceof DOMException && err.name === "AbortError") return;

      if (err instanceof NeedsApiKeyError) {
        setSettingsNotice(err.message);
        setSettingsModalOpen(true);
        setChatHistory((prev) => [
          ...prev,
          {
            id: `msg-s-${Date.now()}`,
            role: "system",
            content: err.message,
            timestamp: Date.now(),
          },
        ]);
        return;
      }

      const msg = err instanceof Error ? err.message : "Live generation failed.";
      setErrorMsg(msg);
      setChatHistory((prev) => [
        ...prev,
        {
          id: `msg-e-${Date.now()}`,
          role: "system",
          content: msg,
          timestamp: Date.now(),
        },
      ]);
    }
  }, [
    promptText,
    isStreaming,
    architectMode,
    attachedImage,
    chatHistory,
    code,
    parseAndApply,
    stopActiveStream,
    showToast,
  ]);

  // Export Actions
  const handleCopyCode = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(code);
      showToast("Copied OpenUI Lang to clipboard");
    } catch {
      setErrorMsg("Clipboard write was blocked by browser permissions.");
    }
  }, [code, showToast]);

  const handleExportPng = useCallback(() => {
    if (!engineRef.current) return;
    try {
      const dataUrl = engineRef.current.captureSnapshot();
      downloadDataUrl(dataUrl, `${sanitizeFilename(activeTitle)}.png`);
      showToast("Exported PNG snapshot");
    } catch {
      setErrorMsg("Unable to capture canvas snapshot.");
    }
  }, [activeTitle, showToast]);

  const handleExportGlb = useCallback(async () => {
    if (!engineRef.current) return;
    setIsExportingGlb(true);
    try {
      const blob = await engineRef.current.exportGlb();
      downloadBlob(blob, `${sanitizeFilename(activeTitle)}.glb`);
      showToast("Exported 3D mesh (.glb)");
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "GLB export failed.");
    } finally {
      setIsExportingGlb(false);
    }
  }, [activeTitle, showToast]);

  const handleExportStl = useCallback(() => {
    if (!engineRef.current) return;
    try {
      const blob = engineRef.current.exportStl();
      downloadBlob(blob, `${sanitizeFilename(activeTitle)}.stl`);
      showToast("Exported 3D print mesh (.stl)");
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "STL export failed.");
    }
  }, [activeTitle, showToast]);

  const handleExportOpenUI = useCallback(() => {
    const blob = new Blob([code], { type: "text/plain;charset=utf-8" });
    downloadBlob(blob, `${sanitizeFilename(activeTitle)}.openui`);
    showToast("Downloaded .openui source");
  }, [code, activeTitle, showToast]);

  const handleExportBundle = useCallback(() => {
    const bundle = createDesignBundle({
      title: activeTitle,
      code,
      chatHistory,
    });
    const blob = new Blob([JSON.stringify(bundle, null, 2)], {
      type: "application/json;charset=utf-8",
    });
    downloadBlob(blob, `${sanitizeFilename(activeTitle)}.hololab.json`);
    showToast("Exported .hololab.json bundle");
  }, [activeTitle, code, chatHistory, showToast]);

  const handleImportBundle = useCallback(
    async (file: File) => {
      try {
        const text = await file.text();
        const bundle = parseDesignBundle(text);
        const newId = createDesignId();
        streamCodeText(bundle.code, {
          presetId: null,
          title: bundle.title,
          designId: newId,
          chat: bundle.chatHistory,
        });
        showToast(`Imported "${bundle.title}"`);
        setDesignsModalOpen(false);
      } catch (err) {
        setErrorMsg(err instanceof Error ? err.message : "Failed to import design bundle.");
      }
    },
    [streamCodeText, showToast]
  );

  // Cycle theme quickly from Studio top bar
  const handleCycleTheme = useCallback(() => {
    const idx = THEME_LIST.findIndex((t) => t.id === settings.theme);
    const next = THEME_LIST[(idx + 1) % THEME_LIST.length];
    onUpdateSettings({ ...settings, theme: next.id });
    showToast(`Theme: ${next.name}`);
  }, [settings, onUpdateSettings, showToast]);

  // Token savings & metrics
  const tokenStats = useMemo(() => estimateTokenSavings(code, sceneState), [code, sceneState]);
  const activeThemeMeta = getThemeMeta(settings.theme);
  const partCount = sceneState?.parts.length ?? 0;
  const cadNodeCount =
    (sceneState?.groups.length ?? 0) +
    (sceneState?.arrays.length ?? 0) +
    (sceneState?.lathes.length ?? 0) +
    (sceneState?.tubes.length ?? 0);
  const ringCount = sceneState?.rings.length ?? 0;
  const emitterCount = sceneState?.particles.length ?? 0;

  const liveMetrics = useMemo(() => {
    const params = {
      explode: explodeVal,
      speed: speedVal,
      bloom: bloomVal,
      wireframe: wireframeOn ? 1 : 0,
      autoRotate: autoRotateOn ? 1 : 0,
    };
    return (sceneState?.metrics ?? []).map((m) => ({
      ...m,
      displayValue: evaluateMetricValue(m.value, m.scaleParam, m.scaleFactor, params),
    }));
  }, [sceneState?.metrics, explodeVal, speedVal, bloomVal, wireframeOn, autoRotateOn]);

  // Dynamic HoloControl helper
  const renderHoloControl = (ctrl: HoloControlData) => {
    if (ctrl.param === "wireframe") {
      return (
        <button
          key={ctrl.id}
          type="button"
          onClick={handleToggleWireframe}
          className={`w-full h-8 px-3 rounded-lg text-xs font-medium flex items-center justify-between gap-3 cursor-pointer transition-colors ${
            wireframeOn ? "ui-btn-active" : "ui-btn"
          }`}
        >
          <span>{ctrl.label}</span>
          <span className="font-mono-code text-[11px] shrink-0">{wireframeOn ? "ON" : "OFF"}</span>
        </button>
      );
    }
    if (ctrl.param === "autoRotate") {
      return (
        <button
          key={ctrl.id}
          type="button"
          onClick={handleToggleAutoRotate}
          className={`w-full h-8 px-3 rounded-lg text-xs font-medium flex items-center justify-between gap-3 cursor-pointer transition-colors ${
            autoRotateOn ? "ui-btn-active" : "ui-btn"
          }`}
        >
          <span>{ctrl.label}</span>
          <span className="font-mono-code text-[11px] shrink-0">{autoRotateOn ? "ON" : "OFF"}</span>
        </button>
      );
    }

    const value =
      ctrl.param === "explode"
        ? explodeVal
        : ctrl.param === "speed"
        ? speedVal
        : bloomVal;
    const display =
      ctrl.param === "explode"
        ? `${Math.round(value * 100)}%`
        : `${value.toFixed(1)}${ctrl.unit}`;

    return (
      <div key={ctrl.id} className="space-y-1.5">
        <div className="flex items-center justify-between text-xs">
          <label htmlFor={`hud-ctrl-${ctrl.id}`} className="ui-text-secondary font-medium">
            {ctrl.label}
          </label>
          <span className="font-mono-code text-[11px] ui-text-accent tabular-nums">
            {display}
          </span>
        </div>
        <input
          id={`hud-ctrl-${ctrl.id}`}
          type="range"
          min={ctrl.min}
          max={ctrl.max}
          step={ctrl.max - ctrl.min <= 1 ? 0.01 : 0.05}
          value={value}
          onChange={(e) => {
            const v = parseFloat(e.target.value);
            if (ctrl.param === "explode") handleExplodeChange(v);
            else if (ctrl.param === "speed") handleSpeedChange(v);
            else handleBloomChange(v);
          }}
          className="holo-slider w-full"
        />
      </div>
    );
  };

  // Compute SVG laser connector geometry cleanly
  const laserPoints = useMemo(() => {
    if (!selectedPart || !laserProj?.visible || !viewportSectionRef.current) return null;
    const vpWidth = viewportSectionRef.current.clientWidth;
    const cardLeft = vpWidth - 24 - 288;
    const anchorX = Math.max(40, cardLeft);
    const anchorY = 56;
    const elbowX = anchorX - 24;
    return {
      points: `${laserProj.x.toFixed(1)},${laserProj.y.toFixed(1)} ${elbowX.toFixed(1)},${anchorY} ${anchorX},${anchorY}`,
      cx: laserProj.x,
      cy: laserProj.y,
    };
  }, [selectedPart, laserProj]);

  // Shared Holo Architect inner UI (reused by desktop sidebar & mobile overlay drawer)
  const renderArchitectPanel = () => (
    <>
      <div className="shrink-0 p-3.5 border-b ui-border space-y-2.5">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold ui-text-primary">Holo architect</h2>
          {isStreaming ? (
            <button
              type="button"
              onClick={stopActiveStream}
              className="text-[11px] font-medium text-rose-500 hover:underline cursor-pointer"
            >
              Stop
            </button>
          ) : null}
        </div>

        <div
          className="grid grid-cols-2 gap-1 p-1 rounded-lg ui-subtle border ui-border"
          role="tablist"
          aria-label="Architect generation mode"
        >
          <button
            type="button"
            role="tab"
            aria-selected={architectMode === "new"}
            onClick={() => setArchitectMode("new")}
            className={`h-7 rounded-md text-xs font-medium cursor-pointer transition-colors whitespace-nowrap ${
              architectMode === "new"
                ? "ui-panel ui-text-primary shadow-sm"
                : "ui-text-secondary hover:ui-text-primary"
            }`}
          >
            New construct
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={architectMode === "edit"}
            onClick={() => setArchitectMode("edit")}
            className={`h-7 rounded-md text-xs font-medium cursor-pointer transition-colors whitespace-nowrap ${
              architectMode === "edit"
                ? "ui-panel ui-text-primary shadow-sm"
                : "ui-text-secondary hover:ui-text-primary"
            }`}
          >
            Edit current
          </button>
        </div>
      </div>

      {/* Conversation History / Real Mascot Empty State */}
      <div className="flex-1 min-h-0 overflow-y-auto holo-scroll p-3.5 space-y-3">
        {chatHistory.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center px-4 py-8">
            <HoloMascot className="w-20 h-20 mb-3" alt="" />
            <h3 className="text-sm font-semibold ui-text-primary">
              What should we project?
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed ui-text-muted max-w-[230px]">
              Describe a 3D machine, organ, reactor, or spacecraft to materialize live in OpenUI
              Lang.
            </p>
          </div>
        ) : (
          chatHistory.map((msg) => (
            <div
              key={msg.id}
              className={`rounded-xl p-3 text-xs leading-relaxed border ${
                msg.role === "user"
                  ? "ui-subtle ui-border ui-text-primary ml-3"
                  : msg.role === "system"
                  ? "border-amber-500/35 bg-amber-500/10 ui-text-primary"
                  : "ui-panel ui-border ui-text-secondary mr-3"
              }`}
            >
              <div className="flex items-center justify-between text-[10px] ui-text-muted mb-1">
                <span className="font-medium">
                  {msg.role === "user"
                    ? `You · ${msg.mode === "edit" ? "Edit" : "New"}`
                    : msg.role === "system"
                    ? "Notice"
                    : "Architect"}
                </span>
              </div>
              {msg.imageDataUrl ? (
                <img
                  src={msg.imageDataUrl}
                  alt="Attached reference"
                  className="w-full h-24 object-cover rounded-lg mb-2 border ui-border"
                />
              ) : null}
              <p className="whitespace-pre-wrap break-words">{msg.content}</p>
            </div>
          ))
        )}
        <div ref={chatEndRef} />
      </div>

      {/* Sticky Bottom Prompt Composer */}
      <div className="shrink-0 p-3 border-t ui-border safe-pb">
        <div className="rounded-xl ui-subtle border ui-border p-2.5 space-y-2 transition-colors focus-within:border-[var(--accent-border)]">
          {attachedImage ? (
            <div className="relative inline-block">
              <img
                src={attachedImage}
                alt="Reference preview"
                className="w-16 h-12 object-cover rounded-lg border ui-border"
              />
              <button
                type="button"
                onClick={() => setAttachedImage(null)}
                aria-label="Remove attached image"
                className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-slate-900 text-white text-xs flex items-center justify-center cursor-pointer"
              >
                ×
              </button>
            </div>
          ) : null}
          <textarea
            value={promptText}
            onChange={(e) => setPromptText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                void handleSendPrompt();
              }
            }}
            rows={2}
            placeholder="Message holo architect..."
            aria-label="Message holo architect"
            className="composer-textarea w-full resize-none border-0 bg-transparent text-xs leading-relaxed ui-text-primary placeholder:ui-text-muted focus:outline-none focus:ring-0"
          />
          <div className="flex items-center justify-between pt-1">
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => imageInputRef.current?.click()}
                aria-label="Attach reference image"
                title="Attach reference image"
                className="w-8 h-8 rounded-lg ui-btn flex items-center justify-center cursor-pointer"
              >
                <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <rect width="18" height="18" x="3" y="3" rx="2" ry="2" />
                  <circle cx="9" cy="9" r="2" />
                  <path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21" />
                </svg>
              </button>
            </div>
            <button
              type="button"
              disabled={!promptText.trim() || isStreaming}
              onClick={() => {
                void handleSendPrompt();
                setMobileDrawer("none");
              }}
              aria-label="Send prompt"
              className="h-8 px-3 rounded-lg ui-cta text-xs font-medium flex items-center gap-1.5 cursor-pointer disabled:opacity-45"
            >
              <span>Send</span>
              <span aria-hidden="true">→</span>
            </button>
          </div>
        </div>
      </div>
    </>
  );

  // Shared Inspector / Code inner UI (reused by desktop sidebar & mobile overlay sheet)
  const renderInspectorPanelBody = () =>
    rightTab === "inspect" ? (
      <div className="flex-1 min-h-0 overflow-y-auto holo-scroll p-4 space-y-5 safe-pb">
        {/* Active Construct Header */}
        <div className="pb-3 border-b ui-border">
          <h2 className="text-sm font-semibold ui-text-primary">
            {sceneState?.title || activeTitle}
          </h2>
          <p className="mt-1 text-xs font-mono-code ui-text-muted tabular-nums">
            {partCount} parts{cadNodeCount > 0 ? ` · ${cadNodeCount} CAD` : ""} · {ringCount} rings · {emitterCount} emitters
          </p>
        </div>

        {/* Live Telemetry (HoloMetric) */}
        {liveMetrics.length > 0 ? (
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold ui-text-secondary">Live telemetry</h3>
              <button
                type="button"
                onClick={() => setShowTelemetryHud((v) => !v)}
                className="text-[10px] font-medium ui-text-accent hover:underline cursor-pointer"
              >
                {showTelemetryHud ? "Hide HUD" : "Show HUD"}
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {liveMetrics.map((m) => (
                <div
                  key={m.id}
                  className="rounded-lg border ui-border ui-subtle px-2.5 py-2"
                >
                  <div className="text-[10px] ui-text-muted truncate">{m.label}</div>
                  <div className="mt-0.5 font-mono-code text-xs font-semibold ui-text-primary tabular-nums">
                    {m.displayValue}{" "}
                    <span className="text-[10px] font-normal ui-text-accent">{m.unit}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : null}

        {/* Section Cutaway Slicer Card */}
        <div className="border-t ui-border pt-4 space-y-2.5">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-semibold ui-text-secondary">Section cutaway</h3>
            <button
              type="button"
              onClick={() =>
                handleCutawayChange({ ...cutaway, enabled: !cutaway.enabled })
              }
              className={`h-6 px-2.5 rounded-md text-[10px] font-mono-code font-medium cursor-pointer transition-colors ${
                cutaway.enabled ? "ui-btn-active" : "ui-btn"
              }`}
            >
              {cutaway.enabled ? "ON" : "OFF"}
            </button>
          </div>
          <div className="grid grid-cols-3 gap-1 p-1 rounded-lg ui-subtle border ui-border">
            {(["x", "y", "z"] as AxisValue[]).map((axis) => {
              const active = cutaway.axis === axis;
              return (
                <button
                  key={axis}
                  type="button"
                  onClick={() => handleCutawayChange({ ...cutaway, axis, enabled: true })}
                  className={`h-6 rounded-md text-[11px] font-mono-code font-medium uppercase cursor-pointer transition-colors ${
                    active
                      ? "ui-panel ui-text-primary shadow-sm"
                      : "ui-text-secondary hover:ui-text-primary"
                  }`}
                >
                  {axis}-Cut
                </button>
              );
            })}
          </div>
          <div className="space-y-1">
            <div className="flex items-center justify-between text-[11px]">
              <span className="ui-text-muted">Slice plane</span>
              <span className="font-mono-code ui-text-accent tabular-nums">
                {cutaway.position.toFixed(2)} m
              </span>
            </div>
            <input
              type="range"
              min={-4}
              max={4}
              step={0.05}
              value={cutaway.position}
              onChange={(e) =>
                handleCutawayChange({
                  ...cutaway,
                  enabled: true,
                  position: parseFloat(e.target.value),
                })
              }
              aria-label="Section cutaway slice position"
              className="holo-slider w-full"
            />
          </div>
        </div>

        {/* Dynamic HoloControl Sliders */}
        <div className="border-t ui-border pt-4 space-y-3">
          <h3 className="text-xs font-semibold ui-text-secondary">Scene controls</h3>
          {sceneState && sceneState.controls.length > 0 ? (
            <div className="space-y-3">
              {sceneState.controls.map((ctrl) => renderHoloControl(ctrl))}
            </div>
          ) : (
            <p className="text-xs ui-text-muted">Controls stream in with the construct.</p>
          )}
        </div>

        {/* Collapsible Parts BOM */}
        <div className="border-t ui-border pt-4">
          <button
            type="button"
            aria-expanded={bomOpen}
            onClick={() => setBomOpen((v) => !v)}
            className="w-full flex items-center justify-between text-xs font-semibold ui-text-secondary cursor-pointer"
          >
            <span>Parts BOM ({partCount})</span>
            <span aria-hidden="true">{bomOpen ? "▾" : "▸"}</span>
          </button>
          {bomOpen ? (
            <div className="mt-2.5 max-h-56 overflow-y-auto holo-scroll space-y-1 pr-1">
              {(sceneState?.parts ?? []).map((part) => {
                const isHidden = Boolean(hiddenParts[part.id]);
                const isSelected = selectedPart?.part.id === part.id;
                return (
                  <div
                    key={part.id}
                    className={`flex items-center gap-2 px-2 py-1.5 rounded-lg border text-xs transition-colors ${
                      isSelected ? "ui-btn-active" : "border-transparent hover:bg-black/5 dark:hover:bg-white/5"
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        engineRef.current?.focusPart(part.id);
                        setMobileDrawer("none");
                      }}
                      className={`flex-1 min-w-0 flex items-center gap-2 text-left cursor-pointer ${
                        isHidden ? "opacity-45" : ""
                      }`}
                    >
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0 border border-white/25"
                        style={{ backgroundColor: part.color }}
                        aria-hidden="true"
                      />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-medium ui-text-primary">
                          {part.label}
                        </span>
                        <span className="block truncate text-[10px] font-mono-code ui-text-muted">
                          {part.shape} · {part.material}
                        </span>
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleTogglePartVisibility(part.id)}
                      aria-label={
                        isHidden ? `Show part ${part.label}` : `Hide part ${part.label}`
                      }
                      className="w-6 h-6 rounded flex items-center justify-center ui-text-muted hover:ui-text-primary cursor-pointer shrink-0"
                    >
                      {isHidden ? (
                        <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                          <path d="M9.88 9.88a3 3 0 1 0 4.24 4.24" />
                          <path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c7 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68" />
                          <path d="M6.61 6.61A13.526 13.526 0 0 0 2 12s3 7 10 7a9.74 9.74 0 0 0 5.39-1.61" />
                          <line x1="2" x2="22" y1="2" y2="22" />
                        </svg>
                      ) : (
                        <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                          <path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z" />
                          <circle cx="12" cy="12" r="3" />
                        </svg>
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
          ) : null}
        </div>

        {/* Stream Speed */}
        <div className="border-t ui-border pt-4 space-y-2">
          <h3 className="text-xs font-semibold ui-text-secondary">Stream speed</h3>
          <div className="grid grid-cols-3 gap-1 p-1 rounded-lg ui-subtle border ui-border">
            {(["cinematic", "fast", "instant"] as StreamSpeedId[]).map((id) => {
              const active = settings.streamSpeed === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => onUpdateSettings({ ...settings, streamSpeed: id })}
                  className={`h-7 rounded-md text-[11px] font-medium cursor-pointer transition-colors ${
                    active
                      ? "ui-panel ui-text-primary shadow-sm"
                      : "ui-text-secondary hover:ui-text-primary"
                  }`}
                >
                  {STREAM_SPEED_META[id].label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Quick Viewport Toggles */}
        <div className="border-t ui-border pt-4 space-y-2">
          <h3 className="text-xs font-semibold ui-text-secondary">Viewport toggles</h3>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={handleToggleGroundGrid}
              className={`h-8 px-2.5 rounded-lg text-[11px] font-medium cursor-pointer ${
                groundGridOn ? "ui-btn-active" : "ui-btn"
              }`}
            >
              Ground grid
            </button>
            <button
              type="button"
              onClick={handleToggleAutoRotate}
              className={`h-8 px-2.5 rounded-lg text-[11px] font-medium cursor-pointer ${
                autoRotateOn ? "ui-btn-active" : "ui-btn"
              }`}
            >
              Auto-rotate
            </button>
            <button
              type="button"
              onClick={handleToggleWireframe}
              className={`h-8 px-2.5 rounded-lg text-[11px] font-medium cursor-pointer ${
                wireframeOn ? "ui-btn-active" : "ui-btn"
              }`}
            >
              Wireframe x-ray
            </button>
            <button
              type="button"
              onClick={() => handleBloomChange(bloomVal > 0.02 ? 0 : 0.45)}
              className={`h-8 px-2.5 rounded-lg text-[11px] font-medium cursor-pointer ${
                bloomVal > 0.02 ? "ui-btn-active" : "ui-btn"
              }`}
            >
              Bloom glow
            </button>
          </div>
        </div>

        {/* Scene Footprint Card */}
        <div className="rounded-xl border ui-border ui-subtle p-3.5 space-y-2">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-semibold ui-text-primary">Scene footprint</h3>
            <span className="font-mono-code text-[11px] font-medium ui-text-indigo tabular-nums">
              -{tokenStats.savedPercent}% saved
            </span>
          </div>
          <div className="grid grid-cols-2 gap-2 pt-1 font-mono-code tabular-nums">
            <div>
              <div className="text-[10px] ui-text-muted">OpenUI Lang</div>
              <div className="text-sm font-semibold ui-text-primary">
                {tokenStats.openuiTokens} tok
              </div>
            </div>
            <div>
              <div className="text-[10px] ui-text-muted">Equivalent JSON</div>
              <div className="text-sm font-semibold ui-text-secondary">
                {tokenStats.jsonTokens} tok
              </div>
            </div>
          </div>
        </div>
      </div>
    ) : (
      <OpenUICodeView
        code={code}
        parts={sceneState?.parts ?? []}
        isStreaming={isStreaming}
        isEditMode={isEditMode}
        onChangeCode={(next) => {
          setUndoStack((u) => [...u.slice(-29), codeRef.current]);
          setRedoStack([]);
          parseAndApply(next, { resetCamera: false, applyControlDefaults: false });
        }}
        onToggleEdit={() => {
          stopActiveStream();
          setIsEditMode((v) => !v);
        }}
        onCopy={() => void handleCopyCode()}
        onReplay={handleReplay}
      />
    );

  return (
    <div className="h-[100dvh] w-screen overflow-hidden flex flex-col ui-page">
      {/* Hidden shared image input for both desktop & mobile composers */}
      <input
        ref={imageInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (!file) return;
          const reader = new FileReader();
          reader.onload = () => {
            if (typeof reader.result === "string") {
              setAttachedImage(reader.result);
            }
          };
          reader.readAsDataURL(file);
          e.target.value = "";
        }}
      />

      {/* TOP STUDIO BAR (compact icon-only on < 1024px, full toolbar on lg+) */}
      <header className="shrink-0 h-14 px-2.5 sm:px-3 border-b ui-border ui-panel flex items-center justify-between gap-2 z-30">
        {/* Left: Back arrow + mascot + desktop sidebar toggle */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <button
            type="button"
            onClick={onBackHome}
            aria-label="Back to Home"
            title="Back to Home"
            className="w-8 h-8 rounded-lg ui-btn flex items-center justify-center cursor-pointer transition-colors shrink-0"
          >
            <svg
              className="w-4 h-4"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M19 12H5" />
              <path d="m12 19-7-7 7-7" />
            </svg>
          </button>
          <div className="flex items-center gap-2 px-0.5 whitespace-nowrap">
            <HoloMascot className="w-7 h-7 sm:w-8 sm:h-8" alt="" />
            <span className="font-semibold text-sm tracking-tight ui-text-primary hidden lg:inline">
              HoloLab
            </span>
          </div>
          <button
            type="button"
            onClick={() => setLeftOpen((v) => !v)}
            aria-label={leftOpen ? "Collapse architect sidebar" : "Expand architect sidebar"}
            title={leftOpen ? "Collapse architect sidebar" : "Expand architect sidebar"}
            className={`hidden lg:flex w-8 h-8 rounded-lg items-center justify-center cursor-pointer ${
              leftOpen ? "ui-btn-active" : "ui-btn"
            }`}
          >
            <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <rect x="3" y="3" width="18" height="18" rx="2" />
              <path d="M9 3v18" />
            </svg>
          </button>
        </div>

        {/* Center Action Pill (compact icon-only on mobile, text labels on lg+) */}
        <div className="flex items-center gap-0.5 sm:gap-1 p-1 rounded-lg ui-subtle border ui-border shrink-0">
          <button
            type="button"
            onClick={() => handleExplodeChange(explodeVal > 0.4 ? 0 : 0.85)}
            aria-label="Toggle explode view"
            title="Explode View (E)"
            className={`h-7 px-2 lg:px-3 rounded-md text-xs font-medium cursor-pointer transition-colors whitespace-nowrap flex items-center justify-center ${
              explodeVal > 0.4 ? "ui-btn-active" : "ui-text-secondary hover:ui-text-primary"
            }`}
          >
            <svg className="w-3.5 h-3.5 lg:hidden" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M12 2L2 7l10 5 10-5-10-5z" />
              <path d="m2 17 10 5 10-5" />
              <path d="m2 12 10 5 10-5" />
            </svg>
            <span className="hidden lg:inline">Explode</span>
          </button>
          <button
            type="button"
            onClick={handleToggleWireframe}
            aria-label="Toggle X-Ray wireframe"
            title="X-Ray Mode (X)"
            className={`hidden lg:flex h-7 px-3 rounded-md text-xs font-medium cursor-pointer transition-colors whitespace-nowrap items-center ${
              wireframeOn ? "ui-btn-active" : "ui-text-secondary hover:ui-text-primary"
            }`}
          >
            X-Ray
          </button>
          <button
            type="button"
            onClick={handleReplay}
            aria-label="Replay stream animation"
            title="Replay stream"
            className="h-7 px-2 lg:px-3 rounded-md text-xs font-medium ui-text-secondary hover:ui-text-primary cursor-pointer transition-colors whitespace-nowrap flex items-center justify-center"
          >
            <svg className="w-3.5 h-3.5 lg:hidden" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
              <path d="M3 3v5h5" />
            </svg>
            <span className="hidden lg:inline">Replay</span>
          </button>
        </div>

        {/* Right Stats & Actions (compact icons on < lg, full labels on lg+) */}
        <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
          <div className="hidden xl:flex items-center gap-2 pr-2 font-mono-code text-xs ui-text-muted tabular-nums whitespace-nowrap">
            <span>{partCount} parts</span>
            <span aria-hidden="true">·</span>
            <span className="ui-text-indigo">-{tokenStats.savedPercent}% tokens saved</span>
            <span aria-hidden="true">·</span>
            <span>{fps} FPS</span>
          </div>

          <button
            type="button"
            onClick={() => setPresetsModalOpen(true)}
            aria-label="Studio presets"
            title="Studio presets"
            className="w-8 lg:w-auto h-8 px-0 lg:px-3 rounded-lg text-xs font-medium ui-btn cursor-pointer whitespace-nowrap flex items-center justify-center shrink-0"
          >
            <svg className="w-4 h-4 lg:hidden" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <rect x="3" y="3" width="7" height="7" rx="1" />
              <rect x="14" y="3" width="7" height="7" rx="1" />
              <rect x="14" y="14" width="7" height="7" rx="1" />
              <rect x="3" y="14" width="7" height="7" rx="1" />
            </svg>
            <span className="hidden lg:inline">Presets</span>
          </button>

          <button
            type="button"
            onClick={() => {
              void refreshDesigns();
              setDesignsModalOpen(true);
            }}
            aria-label="My Designs"
            title="My Designs (IndexedDB)"
            className="w-8 h-8 rounded-lg ui-btn flex items-center justify-center cursor-pointer shrink-0"
          >
            <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M4 20h16a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.93a2 2 0 0 1-1.66-.9l-.82-1.2A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13c0 1.1.9 2 2 2Z" />
            </svg>
          </button>

          <button
            type="button"
            onClick={handleCycleTheme}
            aria-label={`Cycle visual theme (current: ${activeThemeMeta.name})`}
            title={`Theme: ${activeThemeMeta.name}`}
            className="w-8 lg:w-auto h-8 px-0 lg:px-2.5 rounded-lg text-xs font-medium ui-btn cursor-pointer whitespace-nowrap flex items-center justify-center gap-1.5 shrink-0"
          >
            <span
              className="w-3 h-3 lg:w-2.5 lg:h-2.5 rounded-full border border-white/25 shrink-0"
              style={{ backgroundColor: activeThemeMeta.swatches[2] }}
              aria-hidden="true"
            />
            <span className="hidden lg:inline">{activeThemeMeta.name}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setSettingsNotice(null);
              setSettingsModalOpen(true);
            }}
            aria-label="Studio Settings"
            title="Studio Settings"
            className="w-8 h-8 rounded-lg ui-btn flex items-center justify-center cursor-pointer shrink-0"
          >
            <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <circle cx="12" cy="12" r="3" />
              <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.6.85 1 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
            </svg>
          </button>

          <div className="relative">
            <button
              type="button"
              onClick={() => setExportMenuOpen((v) => !v)}
              aria-expanded={exportMenuOpen}
              aria-label="Export options"
              className="w-8 lg:w-auto h-8 px-0 lg:px-3 rounded-lg text-xs font-medium ui-cta cursor-pointer whitespace-nowrap flex items-center justify-center gap-1 shrink-0"
            >
              <svg className="w-4 h-4 lg:hidden" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                <polyline points="7 10 12 15 17 10" />
                <line x1="12" x2="12" y1="15" y2="3" />
              </svg>
              <span className="hidden lg:inline">Export</span>
              <span aria-hidden="true" className="hidden lg:inline text-[10px]">▾</span>
            </button>
            <ExportPopover
              open={exportMenuOpen}
              isExportingGlb={isExportingGlb}
              onClose={() => setExportMenuOpen(false)}
              onExportPng={handleExportPng}
              onExportGlb={() => void handleExportGlb()}
              onExportStl={handleExportStl}
              onExportOpenUI={handleExportOpenUI}
              onExportBundle={handleExportBundle}
              onCopyCode={() => void handleCopyCode()}
            />
          </div>

          <button
            type="button"
            onClick={() => setRightOpen((v) => !v)}
            aria-label={rightOpen ? "Collapse inspector sidebar" : "Expand inspector sidebar"}
            title={rightOpen ? "Collapse inspector sidebar (H)" : "Expand inspector sidebar (H)"}
            className={`hidden lg:flex w-8 h-8 rounded-lg items-center justify-center cursor-pointer ${
              rightOpen ? "ui-btn-active" : "ui-btn"
            }`}
          >
            <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <rect x="3" y="3" width="18" height="18" rx="2" />
              <path d="M15 3v18" />
            </svg>
          </button>
        </div>
      </header>

      {/* 3-COLUMN STUDIO BODY (Full-screen 3D viewport on < lg) */}
      <div className="flex-1 min-h-0 flex overflow-hidden relative">
        {/* LEFT SIDEBAR: Holo Architect (desktop lg+ only) */}
        {leftOpen ? (
          <aside className="hidden lg:flex w-[290px] shrink-0 border-r ui-border ui-panel flex-col overflow-hidden">
            {renderArchitectPanel()}
          </aside>
        ) : null}

        {/* CENTER 3D VIEWPORT */}
        <section
          ref={viewportSectionRef}
          className="flex-1 min-w-0 h-full relative overflow-hidden select-none"
          style={{ backgroundColor: "var(--bg-page)" }}
        >
          {/* Isolated WebGL Mount */}
          <div
            ref={canvasMountRef}
            data-testid="holo-webgl-mount"
            className="w-full h-full touch-none"
          />

          {/* Top-Left Active Construct Titleplate & Optional Live Telemetry Strip */}
          <div className="pointer-events-none absolute top-3.5 left-4 lg:top-4 lg:left-5 z-10 max-w-[75%] sm:max-w-md space-y-2">
            <div>
              <h1 className="text-base lg:text-lg font-semibold tracking-tight ui-text-primary leading-tight truncate">
                {sceneState?.title || activeTitle}
              </h1>
              <p className="text-[11px] lg:text-xs ui-text-secondary mt-0.5 truncate">
                {hoveredLabel || sceneState?.subtitle || "Drag to orbit · Click any mesh to inspect"}
              </p>
            </div>
            {showTelemetryHud && liveMetrics.length > 0 ? (
              <div className="hidden sm:flex flex-wrap items-center gap-1.5">
                {liveMetrics.slice(0, 4).map((m) => (
                  <div
                    key={m.id}
                    className="px-2 py-1 rounded-md ui-hud text-[10px] font-mono-code tabular-nums flex items-center gap-1.5"
                  >
                    <span className="ui-text-muted">{m.label}</span>
                    <span className="font-semibold ui-text-primary">
                      {m.displayValue}
                      <span className="ml-0.5 ui-text-accent">{m.unit}</span>
                    </span>
                  </div>
                ))}
              </div>
            ) : null}
          </div>

          {/* Live 3D Distance Measure Readout */}
          {measureReadout ? (
            <div className="absolute bottom-16 lg:bottom-[68px] left-1/2 -translate-x-1/2 z-20 rounded-xl ui-hud-strong px-3.5 py-2 flex items-center gap-3 max-w-[calc(100vw-24px)]">
              <div className="font-mono-code text-xs ui-text-primary tabular-nums whitespace-nowrap">
                <span className="font-semibold ui-text-accent">d = {measureReadout.distance.toFixed(2)} m</span>
                <span className="hidden sm:inline ui-text-muted ml-2">
                  Δx {measureReadout.dx.toFixed(2)} · Δy {measureReadout.dy.toFixed(2)} · Δz {measureReadout.dz.toFixed(2)}
                </span>
              </div>
              <button
                type="button"
                onClick={() => {
                  engineRef.current?.clearMeasure();
                  setMeasureReadout(null);
                }}
                aria-label="Clear measurement"
                className="w-5 h-5 rounded ui-btn flex items-center justify-center text-xs cursor-pointer shrink-0"
              >
                ×
              </button>
            </div>
          ) : null}

          {/* Toast Notification */}
          {toast ? (
            <div className="absolute top-4 left-1/2 -translate-x-1/2 z-30 px-3.5 py-2 rounded-lg ui-hud-strong text-xs font-medium ui-text-primary whitespace-nowrap max-w-[calc(100vw-2rem)] truncate">
              {toast}
            </div>
          ) : null}

          {/* Error Banner */}
          {errorMsg ? (
            <div className="absolute top-4 right-4 z-30 max-w-[min(22rem,calc(100vw-2rem))] rounded-xl border border-rose-500/40 bg-rose-950/95 px-4 py-3 text-xs text-rose-100 flex items-start gap-3">
              <div className="flex-1 min-w-0">
                <div className="font-semibold text-rose-200">Error</div>
                <p className="mt-0.5 leading-relaxed">{errorMsg}</p>
              </div>
              <button
                type="button"
                onClick={() => setErrorMsg(null)}
                aria-label="Dismiss error"
                className="text-rose-200 hover:text-white cursor-pointer"
              >
                ×
              </button>
            </div>
          ) : null}

          {/* WebGL Context Lost Overlay */}
          {contextLost ? (
            <div
              className="absolute inset-0 z-30 flex flex-col items-center justify-center p-8 text-center"
              style={{ backgroundColor: "var(--bg-page)" }}
            >
              <h2 className="text-base font-semibold ui-text-primary">WebGL context suspended</h2>
              <p className="text-xs ui-text-muted mt-1 max-w-sm">
                The 3D renderer temporarily lost GPU context. Wait a moment or reset the camera once
                restored.
              </p>
            </div>
          ) : null}

          {/* Laser Connector SVG (desktop only where side offset stays crisp) */}
          {selectedPart && laserPoints ? (
            <svg className="hidden sm:block pointer-events-none absolute inset-0 w-full h-full z-10">
              <polyline
                points={laserPoints.points}
                fill="none"
                stroke="var(--accent)"
                strokeWidth="1.5"
                strokeDasharray="4 3"
              />
              <circle cx={laserPoints.cx} cy={laserPoints.cy} r="4.5" fill="var(--accent)" />
              <circle
                cx={laserPoints.cx}
                cy={laserPoints.cy}
                r="9"
                fill="none"
                stroke="var(--accent)"
                strokeWidth="1.2"
                opacity="0.6"
              />
            </svg>
          ) : null}

          {/* Floating HoloCallout Inspection Card */}
          {selectedPart ? (
            <div className="absolute top-14 sm:top-5 right-3 sm:right-5 z-20 w-[min(18rem,calc(100%-1.5rem))] rounded-xl ui-hud-strong p-3.5 sm:p-4">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="font-mono-code text-[10px] sm:text-[11px] ui-text-accent truncate">
                    {selectedPart.part.id} · {selectedPart.part.shape} · {selectedPart.part.material}
                  </div>
                  <h2 className="text-sm font-semibold ui-text-primary mt-0.5 leading-snug">
                    {selectedPart.callout?.title || selectedPart.part.label}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => engineRef.current?.selectPartById(null)}
                  aria-label="Close inspection card"
                  className="w-7 h-7 rounded-lg ui-btn flex items-center justify-center cursor-pointer shrink-0"
                >
                  ×
                </button>
              </div>
              <p className="mt-2 text-xs leading-relaxed ui-text-secondary">
                {selectedPart.callout?.detail ||
                  `Active 3D part (${selectedPart.part.label}) materialized via OpenUI Lang.`}
              </p>
              <div className="mt-3 pt-2.5 border-t ui-border flex items-center justify-between font-mono-code text-[10px] ui-text-muted tabular-nums">
                <span>
                  POS {selectedPart.part.x.toFixed(1)}, {selectedPart.part.y.toFixed(1)},{" "}
                  {selectedPart.part.z.toFixed(1)}
                </span>
                <span>
                  EXP {selectedPart.part.explodeX.toFixed(1)}, {selectedPart.part.explodeY.toFixed(1)},{" "}
                  {selectedPart.part.explodeZ.toFixed(1)}
                </span>
              </div>
            </div>
          ) : null}

          {/* Right-Edge Vertical Explode / Slicer Rail */}
          <div className="hidden sm:flex absolute right-4 top-1/2 -translate-y-1/2 z-20 rounded-xl ui-hud px-2.5 py-3 flex-col items-center gap-2">
            <span className="font-mono-code text-[10px] ui-text-muted tabular-nums">
              {Math.round(explodeVal * 100)}%
            </span>
            <input
              type="range"
              min={0}
              max={1}
              step={0.01}
              value={explodeVal}
              onChange={(e) => handleExplodeChange(parseFloat(e.target.value))}
              aria-label="Explode slicer rail"
              className="holo-slider-vertical"
            />
            <span className="text-[10px] font-medium ui-text-secondary">Exp</span>
          </div>

          {/* Floating Swipeable & Draggable CAD Toolbar with Overflow Chevrons & Crisp Icons */}
          <div className="absolute bottom-3 lg:bottom-4 left-1/2 -translate-x-1/2 z-20 max-w-[calc(100%-24px)] rounded-xl ui-hud flex items-center overflow-hidden">
            {toolbarScroll.canLeft ? (
              <button
                type="button"
                aria-label="Scroll toolbar left"
                onClick={() => scrollToolbarBy(-180)}
                className="shrink-0 h-9 w-7 flex items-center justify-center border-r ui-border ui-text-primary cursor-pointer hover:bg-[var(--accent-soft)] transition-colors z-20"
                style={{ backgroundColor: "var(--bg-panel)" }}
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" className="w-3.5 h-3.5" aria-hidden="true">
                  <path d="M15 18l-6-6 6-6" />
                </svg>
              </button>
            ) : null}

            <div
              ref={toolbarRef}
              data-testid="studio-bottom-toolbar"
              onScroll={updateToolbarScroll}
              onPointerDown={handleToolbarPointerDown}
              onPointerMove={handleToolbarPointerMove}
              onPointerUp={handleToolbarPointerUp}
              onPointerLeave={handleToolbarPointerUp}
              onPointerCancel={handleToolbarPointerUp}
              onClickCapture={handleToolbarClickCapture}
              className="flex flex-nowrap items-center gap-0.5 px-1.5 py-1 overflow-x-auto touch-pan-x no-scrollbar whitespace-nowrap cursor-grab active:cursor-grabbing select-none"
            >
              <button
                type="button"
                onClick={() => handleToolModeChange("orbit")}
                title="Orbit"
                className={`h-7 px-1.5 rounded-lg text-[11px] font-medium cursor-pointer whitespace-nowrap shrink-0 inline-flex items-center gap-1 transition-colors ${
                  toolMode === "orbit"
                    ? "ui-btn-active"
                    : "ui-text-secondary hover:ui-text-primary"
                }`}
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} className="w-3 h-3 shrink-0" aria-hidden="true">
                  <circle cx="12" cy="12" r="7" />
                  <ellipse cx="12" cy="12" rx="10" ry="3.5" transform="rotate(-24 12 12)" />
                </svg>
                <span>Orbit</span>
              </button>
              <button
                type="button"
                onClick={() => handleToolModeChange("translate")}
                title="Move"
                className={`h-7 px-1.5 rounded-lg text-[11px] font-medium cursor-pointer whitespace-nowrap shrink-0 inline-flex items-center gap-1 transition-colors ${
                  toolMode === "translate"
                    ? "ui-btn-active"
                    : "ui-text-secondary hover:ui-text-primary"
                }`}
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" className="w-3 h-3 shrink-0" aria-hidden="true">
                  <path d="M12 3v18M3 12h18M9 6l3-3 3 3M9 18l3 3 3-3M6 9l-3 3 3 3M18 9l3 3-3 3" />
                </svg>
                <span>Move</span>
              </button>
              <button
                type="button"
                onClick={() => handleToolModeChange("rotate")}
                title="Rotate"
                className={`h-7 px-1.5 rounded-lg text-[11px] font-medium cursor-pointer whitespace-nowrap shrink-0 inline-flex items-center gap-1 transition-colors ${
                  toolMode === "rotate"
                    ? "ui-btn-active"
                    : "ui-text-secondary hover:ui-text-primary"
                }`}
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" className="w-3 h-3 shrink-0" aria-hidden="true">
                  <path d="M21 12a9 9 0 1 1-3-6.7L21 8" />
                  <path d="M21 3v5h-5" />
                </svg>
                <span>Rotate</span>
              </button>
              <button
                type="button"
                onClick={() => handleToolModeChange("scale")}
                title="Scale"
                className={`h-7 px-1.5 rounded-lg text-[11px] font-medium cursor-pointer whitespace-nowrap shrink-0 inline-flex items-center gap-1 transition-colors ${
                  toolMode === "scale"
                    ? "ui-btn-active"
                    : "ui-text-secondary hover:ui-text-primary"
                }`}
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" className="w-3 h-3 shrink-0" aria-hidden="true">
                  <path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7" />
                </svg>
                <span>Scale</span>
              </button>

              <div className="h-4 w-px mx-0.5 shrink-0" style={{ backgroundColor: "var(--border-subtle)" }} />

              <button
                type="button"
                onClick={() => handleCutawayChange({ ...cutaway, enabled: !cutaway.enabled })}
                title="Cutaway Section"
                className={`h-7 px-1.5 rounded-lg text-[11px] font-medium cursor-pointer whitespace-nowrap shrink-0 inline-flex items-center gap-1 transition-colors ${
                  cutaway.enabled
                    ? "ui-btn-active"
                    : "ui-text-secondary hover:ui-text-primary"
                }`}
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" className="w-3 h-3 shrink-0" aria-hidden="true">
                  <rect x="4" y="4" width="16" height="16" rx="2" strokeDasharray="3 2" />
                  <path d="M12 4v16" />
                </svg>
                <span>Cut</span>
              </button>
              <button
                type="button"
                onClick={() => handleToolModeChange(toolMode === "measure" ? "orbit" : "measure")}
                title="Measure Distance"
                className={`h-7 px-1.5 rounded-lg text-[11px] font-medium cursor-pointer whitespace-nowrap shrink-0 inline-flex items-center gap-1 transition-colors ${
                  toolMode === "measure"
                    ? "ui-btn-active"
                    : "ui-text-secondary hover:ui-text-primary"
                }`}
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" className="w-3 h-3 shrink-0" aria-hidden="true">
                  <path d="M3 17L17 3l4 4L7 21z" />
                  <path d="M12 8l2 2M9 11l2 2M6 14l2 2" />
                </svg>
                <span>Measure</span>
              </button>
              <button
                type="button"
                onClick={() => handleExplodeChange(explodeVal > 0.4 ? 0 : 0.85)}
                title="Explode Assembly"
                className={`h-7 px-1.5 rounded-lg text-[11px] font-medium cursor-pointer whitespace-nowrap shrink-0 inline-flex items-center gap-1 transition-colors ${
                  explodeVal > 0.4
                    ? "ui-btn-active"
                    : "ui-text-secondary hover:ui-text-primary"
                }`}
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" className="w-3 h-3 shrink-0" aria-hidden="true">
                  <path d="M12 12L4 4M12 12l8-8M12 12l-8 8M12 12l8 8" />
                  <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />
                </svg>
                <span>Explode</span>
              </button>
              <button
                type="button"
                onClick={handleToggleWireframe}
                title="X-Ray Wireframe"
                className={`h-7 px-1.5 rounded-lg text-[11px] font-medium cursor-pointer whitespace-nowrap shrink-0 inline-flex items-center gap-1 transition-colors ${
                  wireframeOn ? "ui-btn-active" : "ui-text-secondary hover:ui-text-primary"
                }`}
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinejoin="round" className="w-3 h-3 shrink-0" aria-hidden="true">
                  <polygon points="12 2 21 7 21 17 12 22 3 17 3 7 12 2" />
                  <path d="M12 22V12M21 7l-9 5-9-5" />
                </svg>
                <span>X-Ray</span>
              </button>
              <button
                type="button"
                onClick={handleToggleAutoRotate}
                title="Auto-Rotate"
                className={`h-7 px-1.5 rounded-lg text-[11px] font-medium cursor-pointer whitespace-nowrap shrink-0 inline-flex items-center gap-1 transition-colors ${
                  autoRotateOn ? "ui-btn-active" : "ui-text-secondary hover:ui-text-primary"
                }`}
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" className="w-3 h-3 shrink-0" aria-hidden="true">
                  <path d="M3 12a9 9 0 0 1 15.5-6.3L21 8" />
                  <path d="M21 12a9 9 0 0 1-15.5 6.3L3 16" />
                </svg>
                <span className="hidden 2xl:inline">Auto-Rotate</span>
                <span className="2xl:hidden">Spin</span>
              </button>

              <div className="h-4 w-px mx-0.5 shrink-0" style={{ backgroundColor: "var(--border-subtle)" }} />

              {(["iso", "front", "top", "side"] as HoloCameraView[]).map((v) => (
                <button
                  key={v}
                  type="button"
                  onClick={() => handleSetCameraView(v)}
                  className={`h-7 px-1.5 rounded-lg text-[10px] font-medium font-mono-code uppercase cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
                    cameraView === v
                      ? "ui-btn-active"
                      : "ui-text-secondary hover:ui-text-primary"
                  }`}
                >
                  {v}
                </button>
              ))}

              <div className="h-4 w-px mx-0.5 shrink-0" style={{ backgroundColor: "var(--border-subtle)" }} />

              <button
                type="button"
                disabled={undoStack.length === 0}
                onClick={handleUndo}
                aria-label="Undo transform or code edit"
                title="Undo (Ctrl+Z)"
                className="h-7 px-1 rounded-lg text-[11px] font-medium ui-text-secondary hover:ui-text-primary cursor-pointer whitespace-nowrap shrink-0 inline-flex items-center disabled:opacity-35 disabled:cursor-not-allowed"
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round" className="w-3.5 h-3.5 shrink-0" aria-hidden="true">
                  <path d="M9 14L4 9l5-5" />
                  <path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11" />
                </svg>
              </button>
              <button
                type="button"
                disabled={redoStack.length === 0}
                onClick={handleRedo}
                aria-label="Redo transform or code edit"
                title="Redo (Ctrl+Shift+Z)"
                className="h-7 px-1 rounded-lg text-[11px] font-medium ui-text-secondary hover:ui-text-primary cursor-pointer whitespace-nowrap shrink-0 inline-flex items-center disabled:opacity-35 disabled:cursor-not-allowed"
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round" className="w-3.5 h-3.5 shrink-0" aria-hidden="true">
                  <path d="M15 14l5-5-5-5" />
                  <path d="M20 9H9.5a5.5 5.5 0 0 0 0 11H13" />
                </svg>
              </button>

              <div className="h-4 w-px mx-0.5 shrink-0" style={{ backgroundColor: "var(--border-subtle)" }} />

              <button
                type="button"
                onClick={handleResetCamera}
                title="Reset Camera"
                className="h-7 px-1.5 rounded-lg text-[11px] font-medium ui-text-secondary hover:ui-text-primary cursor-pointer whitespace-nowrap shrink-0 inline-flex items-center gap-1"
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" className="w-3 h-3 shrink-0" aria-hidden="true">
                  <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
                  <path d="M3 3v5h5" />
                </svg>
                <span>Reset</span>
              </button>
              <button
                type="button"
                onClick={handleToggleGroundGrid}
                title="Toggle Ground Grid"
                className={`h-7 px-1.5 rounded-lg text-[11px] font-medium cursor-pointer whitespace-nowrap shrink-0 inline-flex items-center gap-1 transition-colors ${
                  groundGridOn ? "ui-btn-active" : "ui-text-secondary hover:ui-text-primary"
                }`}
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" className="w-3 h-3 shrink-0" aria-hidden="true">
                  <rect x="3" y="3" width="18" height="18" rx="2" />
                  <path d="M3 9h18M3 15h18M9 3v18M15 3v18" />
                </svg>
                <span>Grid</span>
              </button>
            </div>

            {toolbarScroll.canRight ? (
              <button
                type="button"
                aria-label="Scroll toolbar right"
                onClick={() => scrollToolbarBy(180)}
                className="shrink-0 h-9 w-7 flex items-center justify-center border-l ui-border ui-text-primary cursor-pointer hover:bg-[var(--accent-soft)] transition-colors z-20"
                style={{ backgroundColor: "var(--bg-panel)" }}
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" className="w-3.5 h-3.5" aria-hidden="true">
                  <path d="M9 18l6-6-6-6" />
                </svg>
              </button>
            ) : null}
          </div>
        </section>

        {/* RIGHT SIDEBAR: Inspect | Code (desktop lg+ only) */}
        {rightOpen ? (
          <aside className="hidden lg:flex w-[320px] shrink-0 border-l ui-border ui-panel flex-col overflow-hidden">
            {/* Segmented Tab Switch */}
            <div className="shrink-0 p-3 border-b ui-border">
              <div
                className="grid grid-cols-2 gap-1 p-1 rounded-lg ui-subtle border ui-border"
                role="tablist"
                aria-label="Right panel tabs"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={rightTab === "inspect"}
                  onClick={() => setRightTab("inspect")}
                  className={`h-8 rounded-md text-xs font-medium cursor-pointer transition-colors ${
                    rightTab === "inspect"
                      ? "ui-panel ui-text-primary shadow-sm"
                      : "ui-text-secondary hover:ui-text-primary"
                  }`}
                >
                  Inspect
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={rightTab === "code"}
                  onClick={() => setRightTab("code")}
                  className={`h-8 rounded-md text-xs font-medium cursor-pointer transition-colors ${
                    rightTab === "code"
                      ? "ui-panel ui-text-primary shadow-sm"
                      : "ui-text-secondary hover:ui-text-primary"
                  }`}
                >
                  Code
                </button>
              </div>
            </div>

            {renderInspectorPanelBody()}
          </aside>
        ) : null}

        {/* MOBILE OVERLAY: Studio Chat (Create) */}
        {mobileDrawer === "chat" ? (
          <div
            className="lg:hidden fixed inset-0 z-40 ui-panel flex flex-col overflow-hidden"
            role="dialog"
            aria-modal="true"
            aria-label="Studio chat"
          >
            <div className="shrink-0 h-14 px-3 border-b ui-border flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setMobileDrawer("none")}
                className="h-8 px-2.5 rounded-lg ui-btn text-xs font-medium flex items-center gap-1 cursor-pointer"
              >
                <span aria-hidden="true">←</span>
                <span>Editor</span>
              </button>
              <div className="flex items-center gap-2">
                <HoloMascot className="w-7 h-7" alt="" />
                <span className="text-sm font-semibold ui-text-primary">Studio chat</span>
              </div>
            </div>
            {renderArchitectPanel()}
          </div>
        ) : null}

        {/* MOBILE OVERLAY: Inspect / Code Sheet */}
        {mobileDrawer === "edit" ? (
          <div
            className="lg:hidden fixed inset-0 z-40 ui-panel flex flex-col overflow-hidden"
            role="dialog"
            aria-modal="true"
            aria-label={rightTab === "code" ? "OpenUI Lang Code" : "Inspect scene controls"}
          >
            <div className="shrink-0 h-14 px-3 border-b ui-border flex items-center justify-between gap-3">
              <div
                className="flex-1 max-w-[240px] grid grid-cols-2 gap-1 p-1 rounded-lg ui-subtle border ui-border"
                role="tablist"
                aria-label="Mobile panel tabs"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={rightTab === "inspect"}
                  onClick={() => setRightTab("inspect")}
                  className={`h-8 rounded-md text-xs font-medium cursor-pointer transition-colors ${
                    rightTab === "inspect"
                      ? "ui-panel ui-text-primary shadow-sm"
                      : "ui-text-secondary hover:ui-text-primary"
                  }`}
                >
                  Inspect
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={rightTab === "code"}
                  onClick={() => setRightTab("code")}
                  className={`h-8 rounded-md text-xs font-medium cursor-pointer transition-colors ${
                    rightTab === "code"
                      ? "ui-panel ui-text-primary shadow-sm"
                      : "ui-text-secondary hover:ui-text-primary"
                  }`}
                >
                  Code
                </button>
              </div>
              <button
                type="button"
                onClick={() => setMobileDrawer("none")}
                aria-label="Close panel"
                className="w-8 h-8 rounded-lg ui-btn flex items-center justify-center cursor-pointer text-base leading-none shrink-0"
              >
                ×
              </button>
            </div>
            {renderInspectorPanelBody()}
          </div>
        ) : null}
      </div>

      {/* FIXED MOBILE BOTTOM NAVIGATION BAR (4 Tabs, h-14, lg:hidden) */}
      <nav
        aria-label="Mobile studio navigation"
        className="lg:hidden shrink-0 border-t ui-border ui-panel grid grid-cols-4 h-14 safe-pb z-30"
      >
        <button
          type="button"
          onClick={() => setMobileDrawer("chat")}
          className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium cursor-pointer transition-colors ${
            mobileDrawer === "chat" ? "ui-text-accent" : "ui-text-secondary"
          }`}
        >
          <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M12 3l1.9 5.8a2 2 0 0 0 1.3 1.3L21 12l-5.8 1.9a2 2 0 0 0-1.3 1.3L12 21l-1.9-5.8a2 2 0 0 0-1.3-1.3L3 12l5.8-1.9a2 2 0 0 0 1.3-1.3Z" />
          </svg>
          <span>Create</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setMobileDrawer("none");
            setPresetsModalOpen(true);
          }}
          className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium cursor-pointer transition-colors ${
            presetsModalOpen ? "ui-text-accent" : "ui-text-secondary"
          }`}
        >
          <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <rect x="3" y="3" width="7" height="7" rx="1" />
            <rect x="14" y="3" width="7" height="7" rx="1" />
            <rect x="14" y="14" width="7" height="7" rx="1" />
            <rect x="3" y="14" width="7" height="7" rx="1" />
          </svg>
          <span>Presets</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setRightTab("inspect");
            setMobileDrawer("edit");
          }}
          className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium cursor-pointer transition-colors ${
            mobileDrawer === "edit" && rightTab === "inspect" ? "ui-text-accent" : "ui-text-secondary"
          }`}
        >
          <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <line x1="4" x2="20" y1="7" y2="7" />
            <line x1="4" x2="20" y1="17" y2="17" />
            <circle cx="9" cy="7" r="2.5" />
            <circle cx="15" cy="17" r="2.5" />
          </svg>
          <span>Edit</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setRightTab("code");
            setMobileDrawer("edit");
          }}
          className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium cursor-pointer transition-colors ${
            mobileDrawer === "edit" && rightTab === "code" ? "ui-text-accent" : "ui-text-secondary"
          }`}
        >
          <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <polyline points="16 18 22 12 16 6" />
            <polyline points="8 6 2 12 8 18" />
          </svg>
          <span>Code</span>
        </button>
      </nav>

      {/* STUDIO MODALS */}
      <PresetsModal
        open={presetsModalOpen}
        activePresetId={activePresetId}
        onClose={() => setPresetsModalOpen(false)}
        onSelectPreset={(preset) => {
          streamCodeText(preset.code, {
            presetId: preset.id,
            title: preset.title,
            designId: `preset-${preset.id}`,
          });
          showToast(`Loaded ${preset.title}`);
        }}
      />

      <DesignsModal
        open={designsModalOpen}
        designs={savedDesigns}
        activeDesignId={activeDesignId}
        activeDesignTitle={activeTitle}
        onClose={() => setDesignsModalOpen(false)}
        onRenameActive={(nextTitle) => {
          setActiveTitle(nextTitle);
          showToast(`Renamed to "${nextTitle}"`);
        }}
        onNewFromPreset={() => setPresetsModalOpen(true)}
        onImportBundle={(file) => void handleImportBundle(file)}
        onOpenDesign={(design) => {
          streamCodeText(design.code, {
            presetId: null,
            title: design.title,
            designId: design.id,
            chat: design.chatHistory,
          });
          showToast(`Opened "${design.title}"`);
        }}
        onDeleteDesign={(id) => {
          void deleteDesign(id).then(() => {
            void refreshDesigns();
            showToast("Deleted saved design");
          });
        }}
      />

      <SettingsModal
        open={settingsModalOpen}
        settings={settings}
        notice={settingsNotice}
        onClose={() => {
          setSettingsModalOpen(false);
          setSettingsNotice(null);
        }}
        onPreviewTheme={onPreviewTheme}
        onSave={(next) => {
          onUpdateSettings(next);
          setGroundGridOn(next.groundGrid);
          setAutoRotateOn(next.autoRotate);
          setWireframeOn(next.wireframe);
          setBloomVal(next.bloom ? 0.45 : 0);
          engineRef.current?.setTheme(next.theme);
          engineRef.current?.setGroundGridVisible(next.groundGrid);
          engineRef.current?.setParam("autoRotate", next.autoRotate ? 1 : 0);
          engineRef.current?.setParam("wireframe", next.wireframe ? 1 : 0);
          engineRef.current?.setParam("bloom", next.bloom ? 0.45 : 0);
          showToast("Settings saved");
        }}
      />
    </div>
  );
}
