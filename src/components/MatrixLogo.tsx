interface MatrixLogoProps {
  size?: number;
}

export default function MatrixLogo({ size = 40 }: MatrixLogoProps) {
  return (
    <svg
      aria-hidden="true"
      height={size}
      viewBox="0 0 48 48"
      width={size}
    >
      <defs>
        <linearGradient id="matrix-logo-gradient" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#2bb98a" />
          <stop offset="1" stopColor="#0b493a" />
        </linearGradient>
      </defs>
      <rect height="48" width="48" rx="13" fill="url(#matrix-logo-gradient)" />
      <path
        d="M9 34 L15.5 21 L19.5 27.5 L24.5 14.5 L28.5 21.5 L33.5 17 L39 11"
        fill="none"
        stroke="#ffffff"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="3.2"
      />
      <circle cx="39" cy="11" fill="#8df0c6" r="2.8" />
    </svg>
  );
}
