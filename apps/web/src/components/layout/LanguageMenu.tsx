'use client';

import { useEffect, useRef, useState } from 'react';
import clsx from 'clsx';
import { Check, Globe } from 'lucide-react';
import { LOCALES, LOCALE_LABELS } from '@/i18n/config';
import { useI18n } from '@/i18n/I18nProvider';

/** Globe button → English / Français / Kinyarwanda */
export function LanguageMenu({ compact }: { compact?: boolean }) {
  const { locale, setLocale, t, switching } = useI18n();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`${t('header.language')}: ${LOCALE_LABELS[locale].label}`}
        className="flex h-10 items-center gap-1.5 rounded-full px-2.5 text-ink transition-colors hover:bg-surface hover:text-accent"
      >
        <Globe className={clsx('h-[18px] w-[18px]', switching && 'animate-spin')} aria-hidden />
        {!compact && <span className="hidden text-xs font-semibold sm:inline">{LOCALE_LABELS[locale].short}</span>}
      </button>
      {open && (
        <ul
          role="menu"
          className="absolute right-0 z-50 mt-2 w-48 overflow-hidden rounded-2xl border border-line bg-card p-1.5 shadow-soft"
        >
          {LOCALES.map((l) => (
            <li key={l} role="none">
              <button
                type="button"
                role="menuitemradio"
                aria-checked={l === locale}
                lang={l}
                onClick={() => {
                  setOpen(false);
                  if (l !== locale) setLocale(l);
                }}
                className={clsx(
                  'flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left text-sm transition-colors',
                  l === locale ? 'bg-tint font-semibold text-accent' : 'text-ink hover:bg-surface',
                )}
              >
                {LOCALE_LABELS[l].label}
                {l === locale && <Check className="h-4 w-4" aria-hidden />}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
