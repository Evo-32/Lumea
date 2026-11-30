'use client';

import { Minus, Plus } from 'lucide-react';
import { useI18n } from '@/i18n/I18nProvider';

export function QuantityStepper({ value, onChange, min = 1, max = 20 }: { value: number; onChange: (v: number) => void; min?: number; max?: number }) {
  const { t } = useI18n();
  return (
    <div className="inline-flex items-center rounded-full border border-line bg-card" role="group" aria-label={t('product.quantity')}>
      <button
        type="button"
        className="grid h-10 w-10 place-items-center rounded-full text-muted hover:text-accent disabled:opacity-40"
        onClick={() => onChange(Math.max(min, value - 1))}
        disabled={value <= min}
        aria-label={t('product.decrease')}
      >
        <Minus className="h-3.5 w-3.5" />
      </button>
      <span className="w-8 text-center text-sm font-semibold tabular-nums" aria-live="polite">
        {value}
      </span>
      <button
        type="button"
        className="grid h-10 w-10 place-items-center rounded-full text-muted hover:text-accent disabled:opacity-40"
        onClick={() => onChange(Math.min(max, value + 1))}
        disabled={value >= max}
        aria-label={t('product.increase')}
      >
        <Plus className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}
