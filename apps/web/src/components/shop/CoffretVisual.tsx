/** Illustrated wooden gift box — placeholder until the coffret photo is ready. */
export function CoffretVisual({ className }: { className?: string }) {
  const bottles = [
    { x: 66, h: 46, c: '#8a4f24' },
    { x: 98, h: 54, c: '#d6bfe8' },
    { x: 130, h: 42, c: '#5b3478' },
    { x: 162, h: 50, c: '#8a4f24' },
  ];
  return (
    <div className={className} role="img" aria-label="Musanze Highland Bespoke Coffret gift box">
      <svg viewBox="0 0 260 180" className="h-full w-full">
        <defs>
          <linearGradient id="cof-bg" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" style={{ stopColor: 'var(--lm-art-bg-1)' }} />
            <stop offset="1" style={{ stopColor: 'var(--lm-art-bg-3)' }} />
          </linearGradient>
          <linearGradient id="cof-wood" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" stopColor="#a8693b" />
            <stop offset="1" stopColor="#7a4523" />
          </linearGradient>
        </defs>
        <rect width="260" height="180" fill="url(#cof-bg)" />
        {/* open lid */}
        <path d="M44 70 L64 26 H210 L222 70 Z" fill="#8f5530" />
        <path d="M56 66 L72 32 H202 L212 66 Z" fill="#b97d4f" opacity="0.5" />
        <text x="134" y="54" textAnchor="middle" fontFamily="Playfair Display Variable, Georgia, serif" fontSize="12" fill="#e9c77a" letterSpacing="2">
          L ✦ M
        </text>
        {/* bottles */}
        {bottles.map((b) => (
          <g key={b.x}>
            <rect x={b.x - 11} y={112 - b.h} width="22" height={b.h} rx="4" fill={b.c} />
            <rect x={b.x - 5} y={104 - b.h} width="10" height="9" rx="1.5" fill="#2b1838" />
            <rect x={b.x - 8} y={124 - b.h} width="16" height="14" rx="2" fill="#fbf8fe" opacity="0.9" />
          </g>
        ))}
        {/* lavender */}
        {[52, 206].map((x, k) => (
          <g key={x} transform={`translate(${x} 112) rotate(${k ? 18 : -18})`}>
            <path d="M0 0 V-40" stroke="#7c8f5a" strokeWidth="1.5" />
            {Array.from({ length: 7 }).map((_, i) => (
              <circle key={i} cx={i % 2 ? 2 : -2} cy={-18 - i * 3.5} r="2.3" fill="#9b7bc2" />
            ))}
          </g>
        ))}
        {/* box front */}
        <rect x="40" y="100" width="186" height="56" rx="6" fill="url(#cof-wood)" />
        <rect x="40" y="100" width="186" height="5" fill="#c08a5a" opacity="0.6" />
        <rect x="112" y="120" width="42" height="18" rx="3" fill="#e9c77a" opacity="0.9" />
        <text x="133" y="133" textAnchor="middle" fontFamily="Playfair Display Variable, Georgia, serif" fontSize="9" fill="#5b3478">
          LUMEA
        </text>
      </svg>
    </div>
  );
}
