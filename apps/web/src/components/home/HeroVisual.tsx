import { GLASS, Sprig, Vessel } from '@/components/product/ProductVisual';

/** Illustrated hero composition — replace with the real campaign photo when it's ready. */
export function HeroVisual({ className }: { className?: string }) {
  const bottles = [
    { kind: 'pump', glass: 3, x: -48, y: 6, s: 1.05 },
    { kind: 'tube', glass: 2, x: 12, y: 20, s: 0.95 },
    { kind: 'dropper', glass: 0, x: 66, y: 22, s: 0.9 },
    { kind: 'jar', glass: 1, x: 112, y: 30, s: 0.8 },
  ];
  return (
    <div className={className} role="img" aria-label="LUMEA botanical collection">
      <svg viewBox="0 0 360 260" className="h-full w-full" preserveAspectRatio="xMidYMid slice">
        <defs>
          <linearGradient id="hero-bg" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" style={{ stopColor: 'var(--lm-art-bg-1)' }} />
            <stop offset="0.6" style={{ stopColor: 'var(--lm-art-bg-2)' }} />
            <stop offset="1" style={{ stopColor: 'var(--lm-art-bg-3)' }} />
          </linearGradient>
          {GLASS.map((g, i) => (
            <linearGradient key={i} id={`hero-glass-${i}`} x1="0" x2="1">
              <stop offset="0%" stopColor={g.body} />
              <stop offset="35%" stopColor={g.shine} stopOpacity="0.9" />
              <stop offset="60%" stopColor={g.body} />
              <stop offset="100%" stopColor={g.body} />
            </linearGradient>
          ))}
        </defs>
        <rect width="360" height="260" fill="url(#hero-bg)" />
        {/* soft folded towel */}
        <path d="M0 40 Q 90 10 170 34 T 360 26 V 0 H 0 Z" fill="#b89fcf" opacity="0.28" />
        {/* marble surface */}
        <path d="M0 196 Q 180 176 360 192 V 260 H 0 Z" style={{ fill: "var(--lm-art-bg-1)" }} opacity="0.85" />
        <path d="M20 222 Q 120 206 210 230 T 350 214" stroke="#cdbfd8" strokeWidth="1" fill="none" opacity="0.7" />
        <Sprig x={34} y={214} flip={false} />
        <Sprig x={60} y={220} flip />
        <Sprig x={330} y={210} flip />
        {bottles.map((b, i) => (
          <g key={i} transform={`translate(${104 + b.x} ${30 + b.y}) scale(${b.s})`}>
            <Vessel kind={b.kind} fill={`url(#hero-glass-${b.glass})`} g={GLASS[b.glass]} />
          </g>
        ))}
        {/* scattered buds */}
        {[
          [250, 236],
          [262, 242],
          [92, 238],
          [300, 232],
        ].map(([x, y], i) => (
          <circle key={i} cx={x} cy={y} r="2.6" fill="#9b7bc2" />
        ))}
      </svg>
    </div>
  );
}
