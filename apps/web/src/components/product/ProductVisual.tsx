import Image from 'next/image';
import clsx from 'clsx';

/**
 * Product image. Shows the real photo when `imageUrl` is set; otherwise draws an
 * illustrated LUMEA bottle so the layout looks finished before photography exists.
 */
interface Props {
  name: string;
  slug: string;
  vessel: string;
  imageUrl?: string | null;
  className?: string;
  sizes?: string;
  priority?: boolean;
}

export const GLASS = [
  { body: '#8a4f24', shine: '#c98b55', label: '#fbf8fe', ink: '#532a75' }, // amber glass
  { body: '#d6bfe8', shine: '#f1e4fa', label: '#532a75', ink: '#fbf8fe' }, // frosted lilac
  { body: '#f3eef7', shine: '#ffffff', label: '#6c428e', ink: '#fbf8fe' }, // milk glass
  { body: '#5b3478', shine: '#8d63ad', label: '#f4d9ff', ink: '#532a75' }, // plum glass
];

function hash(s: string) {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return Math.abs(h);
}

export function ProductVisual({ name, slug, vessel, imageUrl, className, sizes, priority }: Props) {
  if (imageUrl) {
    return (
      <div className={clsx('relative overflow-hidden bg-surface', className)}>
        <Image
          src={imageUrl}
          alt={name}
          fill
          sizes={sizes ?? '(min-width: 1024px) 25vw, 50vw'}
          className="object-cover"
          priority={priority}
        />
      </div>
    );
  }

  const g = GLASS[hash(slug) % GLASS.length];
  const id = `pv-${slug}`;

  return (
    <div className={clsx('relative overflow-hidden bg-surface', className)} role="img" aria-label={name}>
      <svg viewBox="0 0 200 200" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 h-full w-full" aria-hidden>
        <defs>
          <radialGradient id={`${id}-bg`} cx="50%" cy="35%" r="75%">
            <stop offset="0%" style={{ stopColor: 'var(--lm-art-bg-1)' }} />
            <stop offset="55%" style={{ stopColor: 'var(--lm-art-bg-2)' }} />
            <stop offset="100%" style={{ stopColor: 'var(--lm-art-bg-3)' }} />
          </radialGradient>
          <linearGradient id={`${id}-glass`} x1="0" x2="1">
            <stop offset="0%" stopColor={g.body} />
            <stop offset="35%" stopColor={g.shine} stopOpacity="0.9" />
            <stop offset="60%" stopColor={g.body} />
            <stop offset="100%" stopColor={g.body} />
          </linearGradient>
        </defs>

        <rect width="200" height="200" fill={`url(#${id}-bg)`} />
        {/* surface the product sits on */}
        <ellipse cx="100" cy="168" rx="70" ry="9" fill="#532a75" opacity="0.08" />
        <Sprig x={38} y={150} flip={false} />
        <Sprig x={162} y={152} flip />

        <g>
          <Vessel kind={vessel} fill={`url(#${id}-glass)`} g={g} />
        </g>
      </svg>
    </div>
  );
}

/** A little lavender sprig drawn with circles — swap for real props in photos later. */
export function Sprig({ x, y, flip }: { x: number; y: number; flip: boolean }) {
  const s = flip ? -1 : 1;
  return (
    <g transform={`translate(${x} ${y}) scale(${s} 1) rotate(-18)`} opacity="0.9">
      <path d="M0 0 C 2 -20, 4 -40, 6 -62" stroke="#7c8f5a" strokeWidth="1.6" fill="none" />
      {Array.from({ length: 9 }).map((_, i) => (
        <circle key={i} cx={4 + (i % 2 ? 3 : -1) + i * 0.3} cy={-28 - i * 4} r={2.6 - i * 0.12} fill={i % 3 ? '#8e6bb5' : '#a786cc'} />
      ))}
    </g>
  );
}

function Label({ x, y, w, h, g }: { x: number; y: number; w: number; h: number; g: (typeof GLASS)[number] }) {
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx="3" fill={g.label} />
      <text
        x={x + w / 2}
        y={y + h / 2 - 1}
        textAnchor="middle"
        fontFamily="Playfair Display Variable, Georgia, serif"
        fontSize={Math.min(9, w / 5)}
        fontWeight="600"
        fill={g.ink}
      >
        LUMEA
      </text>
      <line x1={x + w * 0.3} x2={x + w * 0.7} y1={y + h / 2 + 5} y2={y + h / 2 + 5} stroke={g.ink} strokeWidth="0.6" opacity="0.6" />
    </g>
  );
}

export function Vessel({ kind, fill, g }: { kind: string; fill: string; g: (typeof GLASS)[number] }) {
  const cap = '#2b1838';
  switch (kind) {
    case 'mist':
      return (
        <g>
          <rect x="78" y="70" width="44" height="98" rx="12" fill={fill} />
          <rect x="92" y="54" width="16" height="18" rx="2" fill={cap} />
          <rect x="88" y="44" width="24" height="12" rx="4" fill={cap} />
          <rect x="112" y="47" width="8" height="4" rx="1" fill={cap} />
          <Label x={84} y={104} w={32} h={34} g={g} />
        </g>
      );
    case 'pump':
      return (
        <g>
          <rect x="76" y="76" width="48" height="92" rx="10" fill={fill} />
          <rect x="93" y="58" width="14" height="20" fill={cap} />
          <path d="M88 52 h30 v8 h-30 z" fill={cap} />
          <rect x="116" y="52" width="10" height="5" rx="2" fill={cap} />
          <Label x={83} y={106} w={34} h={36} g={g} />
        </g>
      );
    case 'jar':
      return (
        <g>
          <rect x="62" y="112" width="76" height="56" rx="12" fill={fill} />
          <rect x="60" y="96" width="80" height="20" rx="6" fill={cap} />
          <rect x="60" y="96" width="80" height="4" rx="2" fill="#ffffff" opacity="0.15" />
          <Label x={78} y={126} w={44} h={28} g={g} />
        </g>
      );
    case 'tube':
      return (
        <g transform="rotate(-6 100 110)">
          <path d="M80 48 h40 l-6 98 h-28 z" fill={fill} />
          <rect x="80" y="44" width="40" height="6" rx="1" fill={g.body} opacity="0.8" />
          <rect x="86" y="146" width="28" height="22" rx="5" fill={cap} />
          <Label x={89} y={82} w={22} h={38} g={g} />
        </g>
      );
    case 'balm':
      return (
        <g>
          <ellipse cx="100" cy="150" rx="44" ry="16" fill={cap} />
          <rect x="56" y="128" width="88" height="22" fill={cap} />
          <ellipse cx="100" cy="128" rx="44" ry="16" fill={fill} />
          <ellipse cx="100" cy="128" rx="30" ry="10" fill={g.label} />
          <text x="100" y="131" textAnchor="middle" fontSize="8" fontWeight="600" fill={g.ink} fontFamily="Playfair Display Variable, Georgia, serif">
            LUMEA
          </text>
        </g>
      );
    case 'dropper':
    default:
      return (
        <g>
          <rect x="74" y="92" width="52" height="76" rx="10" fill={fill} />
          <rect x="90" y="78" width="20" height="16" rx="2" fill={cap} />
          <path d="M94 78 v-18 a6 6 0 0 1 12 0 v18 z" fill="#3b2a45" />
          <Label x={81} y={112} w={38} h={36} g={g} />
        </g>
      );
  }
}
