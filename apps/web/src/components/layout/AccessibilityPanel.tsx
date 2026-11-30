'use client';

import { useEffect, useRef } from 'react';
import clsx from 'clsx';
import { Monitor, Moon, PersonStanding, RotateCcw, Sun, X } from 'lucide-react';
import { usePreferences, type Preferences } from '@/context/PreferencesContext';
import { useI18n } from '@/i18n/I18nProvider';

/** Floating button (bottom-right) + the side panel it opens. The header icon opens the same panel. */
export function AccessibilityPanel() {
  const { prefs, setPref, reset, panelOpen, setPanelOpen } = usePreferences();
  const { t } = useI18n();
  const panelRef = useRef<HTMLDivElement>(null);
  const lastFocus = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!panelOpen) return;
    lastFocus.current = document.activeElement as HTMLElement;
    panelRef.current?.querySelector<HTMLElement>('button')?.focus();
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setPanelOpen(false);
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
      lastFocus.current?.focus();
    };
  }, [panelOpen, setPanelOpen]);

  return (
    <>
      <button
        type="button"
        onClick={() => setPanelOpen(true)}
        aria-label={t('a11y.open')}
        className="fixed right-4 bottom-24 z-40 grid h-12 w-12 place-items-center rounded-full bg-primary text-white shadow-lg ring-4 ring-bg transition-transform hover:scale-105 lg:right-6 lg:bottom-6"
      >
        <PersonStanding className="h-5 w-5" aria-hidden />
      </button>

      {panelOpen && (
        <div className="fixed inset-0 z-50">
          <button
            type="button"
            aria-label={t('nav.close')}
            className="absolute inset-0 bg-black/30"
            onClick={() => setPanelOpen(false)}
            tabIndex={-1}
          />
          <div
            ref={panelRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="a11y-title"
            className="absolute top-0 right-0 flex h-full w-full max-w-[24rem] flex-col overflow-y-auto bg-bg shadow-2xl"
          >
            <div className="flex items-start justify-between gap-4 border-b border-line px-6 py-5">
              <div>
                <h2 id="a11y-title" className="h-display text-xl">
                  {t('a11y.title')}
                </h2>
                <p className="mt-1 text-13 text-muted">{t('a11y.intro')}</p>
              </div>
              <button
                type="button"
                onClick={() => setPanelOpen(false)}
                aria-label={t('nav.close')}
                className="grid h-10 w-10 shrink-0 place-items-center rounded-full hover:bg-surface"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 space-y-7 px-6 py-6">
              <Group label={t('a11y.theme')}>
                <Segmented<Preferences['theme']>
                  value={prefs.theme}
                  onChange={(v) => setPref('theme', v)}
                  options={[
                    { value: 'light', label: t('a11y.light'), icon: Sun },
                    { value: 'dark', label: t('a11y.dark'), icon: Moon },
                    { value: 'system', label: t('a11y.system'), icon: Monitor },
                  ]}
                />
              </Group>

              <Group label={t('a11y.textSize')}>
                <Segmented<Preferences['text']>
                  value={prefs.text}
                  onChange={(v) => setPref('text', v)}
                  options={[
                    { value: 'md', label: t('a11y.textNormal'), sample: 'text-sm' },
                    { value: 'lg', label: t('a11y.textLarge'), sample: 'text-base' },
                    { value: 'xl', label: t('a11y.textXL'), sample: 'text-lg' },
                  ]}
                />
              </Group>

              <div className="space-y-2">
                <Toggle
                  label={t('a11y.readableFont')}
                  hint={t('a11y.readableFontHint')}
                  checked={prefs.font === 'readable'}
                  onChange={(v) => setPref('font', v ? 'readable' : 'default')}
                />
                <Toggle label={t('a11y.contrast')} hint={t('a11y.contrastHint')} checked={prefs.contrast} onChange={(v) => setPref('contrast', v)} />
                <Toggle label={t('a11y.motion')} hint={t('a11y.motionHint')} checked={prefs.motion} onChange={(v) => setPref('motion', v)} />
                <Toggle label={t('a11y.links')} hint={t('a11y.linksHint')} checked={prefs.links} onChange={(v) => setPref('links', v)} />
              </div>
            </div>

            <div className="border-t border-line px-6 py-4">
              <button type="button" onClick={reset} className="btn-outline w-full">
                <RotateCcw className="h-4 w-4" /> {t('a11y.reset')}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

function Group({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <fieldset>
      <legend className="label">{label}</legend>
      {children}
    </fieldset>
  );
}

function Segmented<T extends string>({
  value,
  onChange,
  options,
}: {
  value: T;
  onChange: (v: T) => void;
  options: { value: T; label: string; icon?: React.ComponentType<{ className?: string }>; sample?: string }[];
}) {
  return (
    <div className="grid grid-cols-3 gap-2">
      {options.map(({ value: v, label, icon: Icon, sample }) => (
        <button
          key={v}
          type="button"
          aria-pressed={value === v}
          onClick={() => onChange(v)}
          className={clsx(
            'flex flex-col items-center gap-1.5 rounded-2xl border px-2 py-3 text-xs font-medium transition-colors',
            value === v ? 'border-primary-600 bg-tint text-accent' : 'border-line bg-card text-muted hover:border-primary-600/40',
          )}
        >
          {Icon ? <Icon className="h-5 w-5" /> : <span className={clsx('font-display leading-none font-semibold', sample)}>Aa</span>}
          {label}
        </button>
      ))}
    </div>
  );
}

function Toggle({ label, hint, checked, onChange }: { label: string; hint: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-4 rounded-2xl border border-line bg-card px-4 py-3.5">
      <span>
        <span className="block text-sm font-semibold">{label}</span>
        <span className="block text-xs text-muted">{hint}</span>
      </span>
      <span className="relative inline-flex shrink-0">
        <input type="checkbox" role="switch" className="peer sr-only" checked={checked} onChange={(e) => onChange(e.target.checked)} />
        <span className="h-6 w-11 rounded-full bg-line transition-colors peer-checked:bg-primary-600 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-primary-600" />
        <span className="absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform peer-checked:translate-x-5" />
      </span>
    </label>
  );
}
