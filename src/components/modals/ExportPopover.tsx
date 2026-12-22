import { useEffect, useRef } from "react";

interface ExportPopoverProps {
  open: boolean;
  isExportingGlb: boolean;
  onClose: () => void;
  onExportPng: () => void;
  onExportGlb: () => void;
  onExportStl: () => void;
  onExportOpenUI: () => void;
  onExportBundle: () => void;
  onCopyCode: () => void;
}

export function ExportPopover({
  open,
  isExportingGlb,
  onClose,
  onExportPng,
  onExportGlb,
  onExportStl,
  onExportOpenUI,
  onExportBundle,
  onCopyCode,
}: ExportPopoverProps) {
  const ref = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const onMouseDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        onClose();
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("mousedown", onMouseDown);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("mousedown", onMouseDown);
      window.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      ref={ref}
      role="menu"
      aria-label="Export scene options"
      className="fixed sm:absolute right-3 sm:right-0 top-[56px] sm:top-[calc(100%+8px)] z-50 w-64 max-w-[calc(100vw-24px)] rounded-xl ui-hud-strong p-2 space-y-1"
    >
      <button
        type="button"
        role="menuitem"
        onClick={() => {
          onExportPng();
          onClose();
        }}
        className="w-full h-10 px-3 rounded-lg ui-cta text-xs font-medium flex items-center justify-between cursor-pointer transition-colors"
      >
        <span>Export PNG Snapshot</span>
        <span className="font-mono-code text-[10px] opacity-80">.png</span>
      </button>

      <div className="h-px my-1" style={{ backgroundColor: "var(--border-subtle)" }} />

      <button
        type="button"
        role="menuitem"
        disabled={isExportingGlb}
        onClick={() => {
          onExportGlb();
          onClose();
        }}
        className="w-full h-9 px-3 rounded-lg text-xs font-medium ui-text-primary hover:bg-black/5 dark:hover:bg-white/5 flex items-center justify-between cursor-pointer transition-colors disabled:opacity-60"
      >
        <span>{isExportingGlb ? "Exporting GLB..." : "3D Mesh (.glb)"}</span>
        <span className="font-mono-code text-[10px] ui-text-muted">GLTF</span>
      </button>

      <button
        type="button"
        role="menuitem"
        onClick={() => {
          onExportStl();
          onClose();
        }}
        className="w-full h-9 px-3 rounded-lg text-xs font-medium ui-text-primary hover:bg-black/5 dark:hover:bg-white/5 flex items-center justify-between cursor-pointer transition-colors"
      >
        <span>3D Print Mesh (.stl)</span>
        <span className="font-mono-code text-[10px] ui-text-muted">STL</span>
      </button>

      <button
        type="button"
        role="menuitem"
        onClick={() => {
          onExportOpenUI();
          onClose();
        }}
        className="w-full h-9 px-3 rounded-lg text-xs font-medium ui-text-primary hover:bg-black/5 dark:hover:bg-white/5 flex items-center justify-between cursor-pointer transition-colors"
      >
        <span>Source code (.openui)</span>
        <span className="font-mono-code text-[10px] ui-text-muted">RAW</span>
      </button>

      <button
        type="button"
        role="menuitem"
        onClick={() => {
          onExportBundle();
          onClose();
        }}
        className="w-full h-9 px-3 rounded-lg text-xs font-medium ui-text-primary hover:bg-black/5 dark:hover:bg-white/5 flex items-center justify-between cursor-pointer transition-colors"
      >
        <span>Design bundle (.json)</span>
        <span className="font-mono-code text-[10px] ui-text-muted">FULL</span>
      </button>

      <div className="h-px my-1" style={{ backgroundColor: "var(--border-subtle)" }} />

      <button
        type="button"
        role="menuitem"
        onClick={() => {
          onCopyCode();
          onClose();
        }}
        className="w-full h-9 px-3 rounded-lg text-xs font-medium ui-text-secondary hover:ui-text-primary hover:bg-black/5 dark:hover:bg-white/5 flex items-center justify-between cursor-pointer transition-colors"
      >
        <span>Copy code</span>
        <span className="font-mono-code text-[10px] ui-text-muted">CLIP</span>
      </button>
    </div>
  );
}
