'use client';

import { useRouter } from 'next/navigation';
import { createContext, useCallback, useContext, useMemo, useTransition } from 'react';
import { LOCALE_COOKIE, NUMBER_LOCALE, type Locale } from './config';
import { makeT, type TFunction } from './translate';

interface I18nValue {
  locale: Locale;
  t: TFunction;
  setLocale: (l: Locale) => void;
  switching: boolean;
  formatPrice: (amount: number) => string;
}

const I18nContext = createContext<I18nValue | null>(null);

export function I18nProvider({ locale, children }: { locale: Locale; children: React.ReactNode }) {
  const router = useRouter();
  const [switching, startTransition] = useTransition();

  const setLocale = useCallback(
    (l: Locale) => {
      document.cookie = `${LOCALE_COOKIE}=${l}; path=/; max-age=31536000; samesite=lax`;
      document.documentElement.lang = l;
      startTransition(() => router.refresh());
    },
    [router],
  );

  const value = useMemo<I18nValue>(
    () => ({
      locale,
      t: makeT(locale),
      setLocale,
      switching,
      formatPrice: (amount) => `${Math.round(amount).toLocaleString(NUMBER_LOCALE[locale])} RWF`,
    }),
    [locale, setLocale, switching],
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n() {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error('useI18n must be used inside <I18nProvider>');
  return ctx;
}
