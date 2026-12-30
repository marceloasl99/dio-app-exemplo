import { useId } from "react";

interface MatrixLogoProps {
  size?: number;
  className?: string;
}

export default function MatrixLogo({ size = 40, className }: MatrixLogoProps) {
  const rawId = useId();
  const id = rawId.replace(/:/g, "");
  const bgId = `mx-bg-${id}`;
  const ringId = `mx-ring-${id}`;
  const leftFacetId = `mx-left-${id}`;
  const rightFacetId = `mx-right-${id}`;
  const glowId = `mx-glow-${id}`;
  const clipId = `mx-clip-${id}`;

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
          <stop offset="0%" stopColor="#169c75" />
          <stop offset="48%" stopColor="#0c5a45" />
          <stop offset="100%" stopColor="#04241c" />
        </linearGradient>
        <linearGradient id={ringId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#8df0c6" stopOpacity="0.65" />
          <stop offset="55%" stopColor="#ffffff" stopOpacity="0.18" />
          <stop offset="100%" stopColor="#f3d286" stopOpacity="0.65" />
        </linearGradient>
        <linearGradient id={leftFacetId} x1="0" y1="0" x2="0.4" y2="1">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="100%" stopColor="#cdeee0" />
        </linearGradient>
        <linearGradient id={rightFacetId} x1="0" y1="1" x2="1" y2="0">
          <stop offset="0%" stopColor="#5edba8" />
          <stop offset="58%" stopColor="#9bf5cf" />
          <stop offset="100%" stopColor="#f3d286" />
        </linearGradient>
        <radialGradient id={glowId} cx="0.78" cy="0.22" r="0.52">
          <stop offset="0%" stopColor="#8df0c6" stopOpacity="0.32" />
          <stop offset="100%" stopColor="#8df0c6" stopOpacity="0" />
        </radialGradient>
        <clipPath id={clipId}>
          <rect height="64" rx="16" width="64" />
        </clipPath>
      </defs>

      <rect fill={`url(#${bgId})`} height="64" rx="16" width="64" />

      <g clipPath={`url(#${clipId})`}>
        <rect fill={`url(#${glowId})`} height="64" width="64" />
        <g opacity="0.08" stroke="#d8f8eb" strokeWidth="0.75">
          <line x1="0" x2="64" y1="16" y2="16" />
          <line x1="0" x2="64" y1="32" y2="32" />
          <line x1="0" x2="64" y1="48" y2="48" />
          <line x1="16" x2="16" y1="0" y2="64" />
          <line x1="32" x2="32" y1="0" y2="64" />
          <line x1="48" x2="48" y1="0" y2="64" />
        </g>
        <g fill="#ffffff" opacity="0.14">
          <circle cx="16" cy="16" r="1.1" />
          <circle cx="32" cy="16" r="1.1" />
          <circle cx="16" cy="48" r="1.1" />
          <circle cx="48" cy="48" r="1.1" />
        </g>
        <path
          d="M-8 0 H72 V24 C52 33 34 20 12 31 C3 35 -3 34 -8 32 Z"
          fill="#ffffff"
          opacity="0.08"
        />
      </g>

      <rect
        fill="none"
        height="61"
        rx="14.5"
        stroke={`url(#${ringId})`}
        strokeWidth="1.4"
        width="61"
        x="1.5"
        y="1.5"
      />

      {/* Faceta esquerda e dobra central do monograma M */}
      <path
        d="M13 46.5 V19.5 C13 17.6 15.3 16.7 16.6 18 L32 33.4 L26.9 38.5 L20.2 31.8 V46.5 C20.2 47.6 19.3 48.5 18.2 48.5 H15 C13.9 48.5 13 47.6 13 46.5 Z"
        fill={`url(#${leftFacetId})`}
      />

      {/* Faceta direita ascendente representando Open Finance e crescimento */}
      <path
        d="M26.9 38.5 L47.4 18 C48.7 16.7 51 17.6 51 19.5 V46.5 C51 47.6 50.1 48.5 49 48.5 H45.8 C44.7 48.5 43.8 47.6 43.8 46.5 V31.8 L32 43.6 C30.6 45 28.3 45 26.9 43.6 L26.9 38.5 Z"
        fill={`url(#${rightFacetId})`}
      />

      {/* Sombra sutil na interseção das duas fitas */}
      <path
        d="M26.9 38.5 L32 33.4 L36.1 37.5 L31 42.6 Z"
        fill="#052a20"
        opacity="0.18"
      />

      {/* Diamante luminoso dourado-menta no vértice superior direito */}
      <path
        d="M47.4 9.5 L50.4 12.5 L47.4 15.5 L44.4 12.5 Z"
        fill="#f3d286"
      />
      <circle cx="47.4" cy="12.5" fill="#ffffff" r="1.2" />
    </svg>
  );
}
