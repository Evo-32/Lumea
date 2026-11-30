'use client';

import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import clsx from 'clsx';
import { useI18n } from '@/i18n/I18nProvider';

export const PRICE_BANDS = {
  all: {},
  under15: { maxPrice: 14999 },
  '15to20': { minPrice: 15000, maxPrice: 20000 },
  over20: { minPrice: 20001 },
} as const;
export type PriceBand = keyof typeof PRICE_BANDS;

export function BestSellersControls({ band }: { band: PriceBand }) {
  const { t, formatPrice } = useI18n();
  const params = useSearchParams();
  const pathname = usePathname();
  const router = useRouter();

  const href = (key: string, value?: string) => {
    const next = new URLSearchParams(params.toString());
    if (value) next.set(key, value);
    else next.delete(key);
    const s = next.toString();
    return `${pathname}${s ? `?${s}` : ''}#best-sellers`;
  };

  const bands: { key: PriceBand; label: string }[] = [
    { key: 'all', label: t('home.allPrices') },
    { key: 'under15', label: t('home.under', { price: formatPrice(15000) }) },
    { key: '15to20', label: t('home.between', { min: '15,000', max: '20,000' }) },
    { key: 'over20', label: t('home.over', { price: formatPrice(20000) }) },
  ];

  return (
    <div className="flex flex-wrap items-center gap-3">
      <div className="flex flex-wrap gap-1 rounded-full border border-line bg-card p-1" role="group" aria-label={t('shop.maxPrice')}>
        {bands.map((b) => (
          <Link
            key={b.key}
            href={href('price', b.key === 'all' ? undefined : b.key)}
            scroll={false}
            aria-current={band === b.key ? 'true' : undefined}
            className={clsx(
              'rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors',
              band === b.key ? 'bg-primary text-white' : 'text-muted hover:text-accent',
            )}
          >
            {b.label}
          </Link>
        ))}
      </div>
      <label className="flex items-center gap-2 rounded-full border border-line bg-card px-4 py-2 text-xs">
        <span className="sr-only">{t('shop.sortBy')}</span>
        <select
          value={params.get('sort') ?? 'featured'}
          onChange={(e) => router.push(href('sort', e.target.value === 'featured' ? undefined : e.target.value), { scroll: false })}
          className="bg-transparent font-medium focus:outline-none"
        >
          <option value="featured">{t('shop.sortFeatured')}</option>
          <option value="rating">{t('shop.sortRating')}</option>
          <option value="price-asc">{t('shop.sortPriceAsc')}</option>
          <option value="price-desc">{t('shop.sortPriceDesc')}</option>
        </select>
      </label>
    </div>
  );
}
