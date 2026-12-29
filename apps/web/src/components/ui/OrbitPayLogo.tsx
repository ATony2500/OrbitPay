interface OrbitPayLogoProps {
  size?: number;
  className?: string;
}

export function OrbitPayLogo({ size = 40, className }: OrbitPayLogoProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 200 200"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="OrbitPay logo"
    >
      {/* Outer orbit ring */}
      <ellipse
        cx="100" cy="100" rx="88" ry="36"
        stroke="#38bdf8" strokeWidth="3" strokeDasharray="8 4"
        opacity="0.5"
        transform="rotate(-20 100 100)"
      />
      {/* Inner orbit ring */}
      <ellipse
        cx="100" cy="100" rx="60" ry="24"
        stroke="#2a63ed" strokeWidth="2.5"
        opacity="0.7"
        transform="rotate(-20 100 100)"
      />
      {/* Core globe */}
      <circle cx="100" cy="100" r="38" fill="url(#coreGrad)" />
      {/* Globe lines */}
      <ellipse cx="100" cy="100" rx="38" ry="14" stroke="white" strokeWidth="1" opacity="0.25" />
      <line x1="62" y1="100" x2="138" y2="100" stroke="white" strokeWidth="1" opacity="0.25" />
      <line x1="100" y1="62" x2="100" y2="138" stroke="white" strokeWidth="1" opacity="0.25" />
      {/* Dollar symbol */}
      <text
        x="100" y="109"
        textAnchor="middle"
        fontFamily="system-ui, sans-serif"
        fontSize="30"
        fontWeight="700"
        fill="white"
        opacity="0.95"
      >
        $
      </text>
      {/* Satellite dot */}
      <circle cx="156" cy="78" r="6" fill="#38bdf8" />
      <circle cx="156" cy="78" r="3" fill="white" />
      {/* Accent dot */}
      <circle cx="47" cy="123" r="4" fill="#2a63ed" opacity="0.8" />
      <defs>
        <radialGradient id="coreGrad" cx="38%" cy="35%" r="65%">
          <stop offset="0%" stopColor="#4f7ef1" />
          <stop offset="100%" stopColor="#0f175c" />
        </radialGradient>
      </defs>
    </svg>
  );
}
