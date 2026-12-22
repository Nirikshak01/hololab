import { useEffect, useRef, useState } from "react";
import type { SavedDesign } from "../../store/designStore";
import { formatRelativeTime } from "../../utils/sceneStats";

interface DesignsModalProps {
  open: boolean;
  designs: SavedDesign[];
  activeDesignId: string | null;
  activeDesignTitle: string;
  onClose: () => void;
  onRenameActive: (nextTitle: string) => void;
  onNewFromPreset: () => void;
  onImportBundle: (file: File) => void;
  onOpenDesign: (design: SavedDesign) => void;
  onDeleteDesign: (id: string) => void;
}

export function DesignsModal({
  open,
  designs,
  activeDesignId,
  activeDesignTitle,
  onClose,
  onRenameActive,
  onNewFromPreset,
  onImportBundle,
  onOpenDesign,
  onDeleteDesign,
}: DesignsModalProps) {
  const [titleDraft, setTitleDraft] = useState(activeDesignTitle);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setTitleDraft(activeDesignTitle);
  }, [activeDesignTitle, open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  const commitTitle = () => {
    const trimmed = titleDraft.trim();
    if (trimmed && trimmed !== activeDesignTitle) {
      onRenameActive(trimmed);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-3 sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="My Designs"
    >
      <div
        className="w-full max-w-2xl max-h-[88dvh] rounded-xl ui-hud-strong flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="shrink-0 px-4 sm:px-6 py-3.5 sm:py-4 border-b ui-border flex items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold ui-text-primary">My designs</h2>
            <p className="text-xs ui-text-muted mt-0.5 leading-relaxed">
              Autosaved in this browser (IndexedDB). Export .hololab.json to move a design to
              another device.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close my designs modal"
            className="w-8 h-8 rounded-lg ui-btn flex items-center justify-center cursor-pointer text-base leading-none shrink-0"
          >
            ×
          </button>
        </div>

        {/* Active Title & Actions */}
        <div className="shrink-0 px-4 sm:px-6 py-3.5 sm:py-4 border-b ui-border space-y-3">
          <div>
            <label
              htmlFor="active-design-title"
              className="block text-xs font-medium ui-text-secondary mb-1.5"
            >
              Current design title
            </label>
            <div className="flex items-center gap-2">
              <input
                id="active-design-title"
                type="text"
                value={titleDraft}
                onChange={(e) => setTitleDraft(e.target.value)}
                onBlur={commitTitle}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    commitTitle();
                    e.currentTarget.blur();
                  }
                }}
                className="flex-1 h-9 px-3 rounded-lg ui-input text-sm"
              />
              <button
                type="button"
                onClick={commitTitle}
                className="h-9 px-3.5 rounded-lg text-xs font-medium ui-btn cursor-pointer whitespace-nowrap"
              >
                Save title
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                onClose();
                onNewFromPreset();
              }}
              className="h-9 px-3.5 rounded-lg text-xs font-medium ui-cta cursor-pointer whitespace-nowrap"
            >
              + New design from preset
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="h-9 px-3.5 rounded-lg text-xs font-medium ui-btn cursor-pointer whitespace-nowrap"
            >
              Import .hololab.json
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept=".json,.hololab.json,application/json"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) {
                  onImportBundle(file);
                  e.target.value = "";
                }
              }}
            />
          </div>
        </div>

        {/* Saved Designs List */}
        <div className="flex-1 min-h-0 overflow-y-auto holo-scroll p-4 space-y-2">
          {designs.length === 0 ? (
            <div className="py-12 text-center">
              <p className="text-sm font-medium ui-text-primary">No saved designs yet</p>
              <p className="text-xs ui-text-muted mt-1">
                Generate or edit a construct in Studio and it will autosave here.
              </p>
            </div>
          ) : (
            designs.map((design) => {
              const isActive = design.id === activeDesignId;
              return (
                <div
                  key={design.id}
                  className="p-3 rounded-xl border ui-border flex items-center gap-3 transition-colors"
                  style={{
                    backgroundColor: isActive ? "var(--accent-soft)" : "var(--bg-subtle)",
                    borderColor: isActive ? "var(--accent-border)" : "var(--border-subtle)",
                  }}
                >
                  {design.thumbnailDataUrl ? (
                    <img
                      src={design.thumbnailDataUrl}
                      alt={design.title}
                      className="w-16 h-12 rounded-lg object-cover border ui-border shrink-0 bg-[#0B0F17]"
                    />
                  ) : (
                    <div className="w-16 h-12 rounded-lg ui-panel border ui-border flex items-center justify-center font-mono-code text-[10px] ui-text-muted shrink-0">
                      3D
                    </div>
                  )}

                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-medium ui-text-primary truncate">
                      {design.title}
                      {isActive ? (
                        <span className="ml-2 text-xs font-normal ui-text-accent">Active</span>
                      ) : null}
                    </div>
                    <div className="text-xs ui-text-muted mt-0.5 tabular-nums">
                      {formatRelativeTime(design.updatedAt)}
                      <span className="mx-1.5" aria-hidden="true">·</span>
                      {design.partCount} parts
                      <span className="mx-1.5" aria-hidden="true">·</span>
                      {design.lineCount} lines
                    </div>
                  </div>

                  <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        onOpenDesign(design);
                        onClose();
                      }}
                      className="h-8 px-2.5 sm:px-3 rounded-lg text-xs font-medium ui-btn cursor-pointer"
                    >
                      Open
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteDesign(design.id)}
                      aria-label={`Delete design '${design.title}'`}
                      className="h-8 px-2 sm:px-2.5 rounded-lg text-xs font-medium ui-btn hover:text-rose-500 cursor-pointer"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
