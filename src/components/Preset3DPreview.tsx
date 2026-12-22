import { useEffect, useState } from "react";
import type { HoloPreset } from "../presets";
import {
  getCachedPresetThumbnail,
  requestPresetThumbnail,
} from "../utils/presetThumbnailRenderer";
import { HoloMascot } from "./HoloMascot";

export function usePresetThumbnail(preset: HoloPreset): {
  src: string | null;
  loading: boolean;
} {
  const [src, setSrc] = useState<string | null>(() =>
    getCachedPresetThumbnail(preset.id, preset.code)
  );
  const [loading, setLoading] = useState<boolean>(!src);

  useEffect(() => {
    const cached = getCachedPresetThumbnail(preset.id, preset.code);
    if (cached) {
      setSrc(cached);
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);
    void requestPresetThumbnail(preset.id, preset.code).then((url) => {
      if (cancelled) return;
      setSrc(url);
      setLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, [preset.id, preset.code]);

  return { src, loading };
}

interface Preset3DPreviewProps {
  preset: HoloPreset;
  className?: string;
  imgClassName?: string;
  alt?: string;
}

export function Preset3DPreview({
  preset,
  className = "w-full h-full",
  imgClassName = "",
  alt,
}: Preset3DPreviewProps) {
  const { src, loading } = usePresetThumbnail(preset);

  if (loading && !src) {
    return (
      <div
        className={`${className} flex items-center justify-center`}
        aria-hidden="true"
      >
        <div
          className="w-16 h-16 rounded-full border-2 border-t-transparent animate-spin opacity-45"
          style={{ borderColor: `${preset.accent}55`, borderTopColor: "transparent" }}
        />
      </div>
    );
  }

  if (!src) {
    return (
      <div className={`${className} flex items-center justify-center`}>
        <HoloMascot className="w-12 h-12 opacity-85" alt="" />
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt ?? `${preset.title} 3D render`}
      draggable={false}
      className={`${className} object-contain select-none holo-object-shadow ${imgClassName}`}
    />
  );
}
