import { Star } from 'lucide-react';

export function Stars({ rating, reviews, label, size = 12 }: { rating: number; reviews?: number; label?: string; size?: number }) {
  return (
    <div className="flex items-center gap-1.5">
      <div className="flex gap-0.5" role="img" aria-label={label ?? `${rating.toFixed(1)} / 5`}>
        {Array.from({ length: 5 }).map((_, i) => (
          <Star
            key={i}
            width={size}
            height={size}
            className={i < Math.round(rating) ? 'fill-star text-star' : 'fill-line text-line'}
            aria-hidden
          />
        ))}
      </div>
      <span className="text-xs text-muted">
        {rating.toFixed(1)}
        {reviews !== undefined && ` (${reviews})`}
      </span>
    </div>
  );
}
