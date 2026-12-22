import { useState } from "react";

interface HoloMascotProps {
  className?: string;
  alt?: string;
}

export function HoloMascot({ className = "w-7 h-7", alt = "HoloLab" }: HoloMascotProps) {
  const [imgFailed, setImgFailed] = useState(false);

  if (imgFailed) {
    return (
      <svg
        viewBox="0 0 40 40"
        className={className}
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <rect width="40" height="40" rx="10" fill="#0B0F17" />
        <rect
          x="0.75"
          y="0.75"
          width="38.5"
          height="38.5"
          rx="9.25"
          stroke="#22D3EE"
          strokeOpacity="0.32"
          strokeWidth="1.5"
        />
        <polygon
          points="20,6 32,13 32,27 20,34 8,27 8,13"
          fill="#06B6D4"
          fillOpacity="0.14"
          stroke="#22D3EE"
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <polygon
          points="20,12 27,16 27,24 20,28 13,24 13,16"
          fill="#0891B2"
          fillOpacity="0.22"
          stroke="#67E8F9"
          strokeWidth="1.4"
          strokeLinejoin="round"
        />
        <path
          d="M20 12V20M20 20L27 16M20 20L13 16M20 20V28"
          stroke="#67E8F9"
          strokeWidth="1.3"
          strokeLinecap="round"
        />
        <circle cx="20" cy="20" r="2.6" fill="#F8FAFC" />
        <circle cx="20" cy="20" r="1.2" fill="#0891B2" />
      </svg>
    );
  }

  return (
    <img
      src="/assets/hololab-mascot.svg"
      alt={alt}
      draggable={false}
      onError={() => setImgFailed(true)}
      className={`${className} object-contain shrink-0 select-none`}
    />
  );
}
