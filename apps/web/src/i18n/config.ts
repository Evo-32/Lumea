export const LOCALES = ['en', 'fr', 'rw'] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = 'en';
export const LOCALE_COOKIE = 'lumea_locale';

export const LOCALE_LABELS: Record<Locale, { label: string; short: string }> = {
  en: { label: 'English', short: 'EN' },
  fr: { label: 'Français', short: 'FR' },
  rw: { label: 'Kinyarwanda', short: 'RW' },
};

/** Used for number formatting (prices). Kinyarwanda falls back to English grouping. */
export const NUMBER_LOCALE: Record<Locale, string> = { en: 'en-US', fr: 'fr-FR', rw: 'en-US' };

export const isLocale = (v: unknown): v is Locale => LOCALES.includes(v as Locale);
