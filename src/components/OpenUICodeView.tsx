import { useEffect, useRef } from "react";
import { computeMaterialDistribution, extractHexColors } from "../utils/sceneStats";
import type { HoloPartData, PartMaterial } from "../library";

interface OpenUICodeViewProps {
  code: string;
  parts: HoloPartData[];
  isStreaming: boolean;
  isEditMode: boolean;
  onChangeCode: (next: string) => void;
  onToggleEdit: () => void;
  onCopy: () => void;
  onReplay: () => void;
}

function renderTokenizedLine(line: string) {
  const tokenRegex =
    /("(?:\\.|[^"\\])*")|\b(HoloScene|HoloPart|HoloRing|HoloParticles|HoloControl|HoloCallout)\b|(-?\d+(?:\.\d+)?)|([a-zA-Z_][a-zA-Z0-9_]*)(?=\s*=)|([=,()[\]])/g;

  const nodes: React.ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let key = 0;

  while ((match = tokenRegex.exec(line)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(<span key={key++}>{line.slice(lastIndex, match.index)}</span>);
    }
    if (match[1]) {
      const strVal = match[1];
      const hexMatches = extractHexColors(strVal);
      if (hexMatches.length === 1 && strVal.toUpperCase() === `"${hexMatches[0]}"`) {
        nodes.push(
          <span key={key++} className="inline-flex items-center gap-1 tok-str">
            <span
              className="inline-block w-2.5 h-2.5 rounded-[3px] border border-white/25 shrink-0 align-middle"
              style={{ backgroundColor: hexMatches[0] }}
              aria-hidden="true"
            />
            {strVal}
          </span>
        );
      } else {
        nodes.push(
          <span key={key++} className="tok-str">
            {strVal}
          </span>
        );
      }
    } else if (match[2]) {
      nodes.push(
        <span key={key++} className="tok-comp">
          {match[2]}
        </span>
      );
    } else if (match[3]) {
      nodes.push(
        <span key={key++} className="tok-num">
          {match[3]}
        </span>
      );
    } else if (match[4]) {
      nodes.push(
        <span key={key++} className="tok-ident">
          {match[4]}
        </span>
      );
    } else if (match[5]) {
      nodes.push(
        <span key={key++} className={match[5] === "=" ? "tok-eq" : "tok-punct"}>
          {match[5]}
        </span>
      );
    }
    lastIndex = tokenRegex.lastIndex;
  }

  if (lastIndex < line.length) {
    nodes.push(<span key={key++}>{line.slice(lastIndex)}</span>);
  }
  return nodes;
}

const MATERIAL_ORDER: Array<{ id: PartMaterial; label: string; color: string }> = [
  { id: "metallic", label: "Metallic", color: "#94a3b8" },
  { id: "hologram", label: "Hologram", color: "#06b6d4" },
  { id: "glass", label: "Glass", color: "#38bdf8" },
  { id: "neon", label: "Neon", color: "#f59e0b" },
  { id: "wireframe", label: "Wireframe", color: "#6366f1" },
];

export function OpenUICodeView({
  code,
  parts,
  isStreaming,
  isEditMode,
  onChangeCode,
  onToggleEdit,
  onCopy,
  onReplay,
}: OpenUICodeViewProps) {
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const userScrolledRef = useRef(false);

  useEffect(() => {
    if (!isStreaming || isEditMode || !scrollRef.current || userScrolledRef.current) return;
    scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [code, isStreaming, isEditMode]);

  useEffect(() => {
    if (isStreaming) {
      userScrolledRef.current = false;
    }
  }, [isStreaming]);

  const lines = code ? code.split("\n") : [];
  const matCounts = computeMaterialDistribution(parts);

  return (
    <div className="flex-1 min-h-0 flex flex-col">
      {/* Toolbar */}
      <div className="shrink-0 px-3 py-2 border-b ui-border flex items-center justify-between gap-2">
        <span className="font-mono-code text-[11px] ui-text-muted tabular-nums">
          {lines.length} {lines.length === 1 ? "line" : "lines"}
        </span>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onCopy}
            className="h-7 px-2.5 rounded-md text-[11px] font-medium ui-btn cursor-pointer whitespace-nowrap"
          >
            Copy
          </button>
          <button
            type="button"
            onClick={onReplay}
            className="h-7 px-2.5 rounded-md text-[11px] font-medium ui-btn cursor-pointer whitespace-nowrap"
          >
            Stream
          </button>
          <button
            type="button"
            onClick={onToggleEdit}
            className={`h-7 px-2.5 rounded-md text-[11px] font-medium cursor-pointer whitespace-nowrap ${
              isEditMode ? "ui-btn-active" : "ui-btn"
            }`}
          >
            {isEditMode ? "Done" : "Edit"}
          </button>
        </div>
      </div>

      {/* Editor or Syntax-Highlighted Stream Viewer */}
      {isEditMode ? (
        <textarea
          value={code}
          onChange={(e) => onChangeCode(e.target.value)}
          spellCheck={false}
          aria-label="Live OpenUI Lang code editor"
          className="flex-1 min-h-0 w-full resize-none p-3 font-mono-code text-[11px] leading-[1.55] focus:outline-none holo-scroll ui-text-primary"
          style={{ backgroundColor: "var(--bg-code)" }}
        />
      ) : (
        <div
          ref={scrollRef}
          onScroll={(e) => {
            const el = e.currentTarget;
            userScrolledRef.current = el.scrollHeight - el.scrollTop - el.clientHeight > 40;
          }}
          className="flex-1 min-h-0 overflow-auto holo-scroll p-2.5 font-mono-code text-[11px]"
          style={{ backgroundColor: "var(--bg-code)" }}
        >
          {lines.length === 0 ? (
            <div className="ui-text-muted italic px-2 py-3">
              Awaiting OpenUI Lang stream...
            </div>
          ) : (
            <div className="min-w-max">
              {lines.map((line, idx) => {
                const isLast = idx === lines.length - 1;
                return (
                  <div
                    key={idx}
                    className="flex leading-[1.6] rounded px-1 hover:bg-black/5 dark:hover:bg-white/5"
                  >
                    <span className="select-none w-7 shrink-0 text-right pr-2.5 ui-text-muted text-[10px]">
                      {idx + 1}
                    </span>
                    <span className="whitespace-pre flex-1">
                      {renderTokenizedLine(line)}
                      {isStreaming && isLast ? <span className="stream-cursor" /> : null}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Material Distribution Footer */}
      <div className="shrink-0 px-3 py-2.5 border-t ui-border ui-subtle">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] font-mono-code">
          {MATERIAL_ORDER.map((m) => (
            <span key={m.id} className="inline-flex items-center gap-1 ui-text-secondary">
              <span
                className="w-2 h-2 rounded-full shrink-0"
                style={{ backgroundColor: m.color }}
                aria-hidden="true"
              />
              <span>{m.label}</span>
              <span className="ui-text-primary font-medium tabular-nums">{matCounts[m.id]}</span>
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
