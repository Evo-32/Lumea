'use client';

import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useState, useTransition } from 'react';
import { ArrowUpDown, X } from 'lucide-react';
import { useI18n } from '@/i18n/I18nProvider';
import { PRICE_SLIDER_MAX } from '@/lib/config';
import type { ProductFilters } from '@/lib/types';

export function FilterBar({ filters, shown, total }: { filters: ProductFilters; shown: number; total: number }) {
  const { t, formatPrice } = useI18n();
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [pending, startTransition] = useTransition();

  const sliderMax = Math.max(PRICE_SLIDER_MAX, filters.maxPrice);
  const urlPrice = Number(params.get('maxPrice') ?? sliderMax);
  const [price, setPrice] = useState(urlPrice);
  useEffect(() => setPrice(urlPrice), [urlPrice]);

  const go = (next: URLSearchParams) => {
    next.delete('page');
    const s = next.toString();
    startTransition(() => router.push(`${pathname}${s ? `?${s}` : ''}`, { scroll: false }));
  };
  const update = (key: string, value?: string) => {
    const next = new URLSearchParams(params.toString());
    if (value) next.set(key, value);
    else next.delete(key);
    go(next);
  };
  const clear = () => {
    const next = new URLSearchParams();
    const category = params.get('category');
    if (category) next.set('category', category);
    go(next);
  };
  const commitPrice = () => update('maxPrice', price >= sliderMax ? undefined : String(price));
  const hasFilters = ['concern', 'base', 'maxPrice', 'q'].some((k) => params.get(k));

  return (
    <div className="rounded-tile border border-line/60 bg-card p-5 shadow-soft md:p-6" aria-busy={pending}>
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_1.2fr_auto] lg:items-end lg:gap-6">
        <Select label={t('shop.skinConcern')} value={params.get('concern') ?? ''} onChange={(v) => update('concern', v)} placeholder={t('shop.allGoals')} options={filters.concerns} />
        <Select label={t('shop.botanicalBase')} value={params.get('base') ?? ''} onChange={(v) => update('base', v)} placeholder={t('shop.allBases')} options={filters.bases} />
        <label className="block">
          <span className="label flex justify-between">
            {t('shop.maxPrice')} <span className="text-accent">{formatPrice(price)}</span>
          </span>
          <input
            type="range"
            min={5000}
            max={sliderMax}
            step={500}
            value={price}
            onChange={(e) => setPrice(Number(e.target.value))}
            onPointerUp={commitPrice}
            onKeyUp={commitPrice}
            className="mt-2 h-10 w-full accent-primary-600"
          />
        </label>
        <label className="flex items-center gap-2 rounded-full border border-line bg-bg px-4 py-2.5 text-xs">
          <span className="text-muted">{t('shop.sortBy')}:</span>
          <select
            value={params.get('sort') ?? 'featured'}
            onChange={(e) => update('sort', e.target.value === 'featured' ? undefined : e.target.value)}
            className="bg-transparent font-semibold text-ink focus:outline-none"
          >
            <option value="featured">{t('shop.sortFeatured')}</option>
            <option value="rating">{t('shop.sortRating')}</option>
            <option value="price-asc">{t('shop.sortPriceAsc')}</option>
            <option value="price-desc">{t('shop.sortPriceDesc')}</option>
            <option value="newest">{t('shop.sortNewest')}</option>
          </select>
          <ArrowUpDown className="h-3.5 w-3.5 text-subtle" aria-hidden />
        </label>
      </div>
      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-line/60 pt-4 text-xs text-muted">
        <span aria-live="polite">{t('shop.showing', { shown, total })}</span>
        {hasFilters && (
          <button type="button" onClick={clear} className="inline-flex items-center gap-1 rounded-full bg-tint px-3 py-1.5 font-medium text-accent">
            <X className="h-3 w-3" /> {t('shop.clear')}
          </button>
        )}
      </div>
    </div>
  );
}

function Select({ label, value, onChange, placeholder, options }: { label: string; value: string; onChange: (v: string) => void; placeholder: string; options: string[] }) {
  return (
    <label className="block">
      <span className="label">{label}</span>
      <select value={value} onChange={(e) => onChange(e.target.value)} className="field rounded-full py-2.5 text-13">
        <option value="">{placeholder}</option>
        {options.map((o) => (
          <option key={o} value={o}>
            {o}
          </option>
        ))}
      </select>
    </label>
  );
}
