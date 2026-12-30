import { useId } from "react";

interface MatrixLogoProps {
  size?: number;
  className?: string;
}

export default function MatrixLogo({ size = 40, className }: MatrixLogoProps) {
  const rawId = useId();
  const id = rawId.replace(/:/g, "");
  const bgId = `matrix-bg-${id}`;
  const sheenId = `matrix-sheen-${id}`;
  const strokeId = `matrix-stroke-${id}`;
  const clipId = `matrix-clip-${id}`;

  return (
    <svg
      aria-hidden="true"
      className={className}
      height={size}
      viewBox="0 0 64 64"
      width={size}
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        <linearGradient id={bgId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#1ba37a" />
          <stop offset="52%" stopColor="#0d5e48" />
          <stop offset="100%" stopColor="#063126" />
        </linearGradient>
        <linearGradient id={sheenId} x1="0.2" y1="0" x2="0.8" y2="1">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.28" />
          <stop offset="55%" stopColor="#ffffff" stopOpacity="0.04" />
          <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
        </linearGradient>
        <linearGradient id={strokeId} x1="0" y1="1" x2="1" y2="0">
          <stop offset="0%" stopColor="#d8f8eb" />
          <stop offset="65%" stopColor="#ffffff" />
          <stop offset="100%" stopColor="#8df0c6" />
        </linearGradient>
        <clipPath id={clipId}>
          <rect height="64" rx="16" width="64" />
        </clipPath>
      </defs>

      <rect fill={`url(#${bgId})`} height="64" rx="16" width="64" />

      <g clipPath={`url(#${clipId})`}>
        <path
          d="M-6 -4 H70 V26 C52 34 36 22 14 34 C4 39 -2 38 -6 36 Z"
          fill={`url(#${sheenId})`}
        />
        <circle cx="52" cy="14" fill="#8df0c6" fillOpacity="0.14" r="16" />
      </g>

      <rect
        fill="none"
        height="61.5"
        rx="14.8"
        stroke="#ffffff"
        strokeOpacity="0.16"
        strokeWidth="1.5"
        width="61.5"
        x="1.25"
        y="1.25"
      />

      <path
        d="M14 45.5 V22.5 C14 20.4 16.5 19.3 18 20.8 L31.2 33.9 C31.7 34.4 32.5 34.4 33 33.9 L45.8 21.1"
        fill="none"
        stroke={`url(#${strokeId})`}
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="5.4"
      />
      <path
        d="M49.5 18 V45.5"
        fill="none"
        stroke="#8df0c6"
        strokeLinecap="round"
        strokeOpacity="0.95"
        strokeWidth="5.4"
      />
      <path
        d="M21 45.5 L32 34.5 L41 25.5"
        fill="none"
        stroke="#0b493a"
        strokeLinecap="round"
        strokeOpacity="0.22"
        strokeWidth="2"
      />

      <circle cx="49.5" cy="18" fill="#8df0c6" r="4.1" />
      <circle cx="49.5" cy="18" fill="#ffffff" r="1.7" />
    </svg>
  );
}
