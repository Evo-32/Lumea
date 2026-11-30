import type { Locale } from './config';
import en, { type Messages } from './messages/en';
import fr from './messages/fr';
import rw from './messages/rw';

export const MESSAGES: Record<Locale, Messages> = { en, fr, rw };

export type TFunction = (key: string, vars?: Record<string, string | number>) => string;

/** t('home.heroTitle1') or t('order.waitingText', { amount: '12,000 RWF' }) */
export function makeT(locale: Locale): TFunction {
  const messages = MESSAGES[locale];
  return (key, vars) => {
    const value = lookup(messages, key) ?? lookup(en, key);
    if (typeof value !== 'string') {
      if (process.env.NODE_ENV !== 'production') console.warn(`[i18n] missing key: ${key}`);
      return key;
    }
    return vars ? value.replace(/\{(\w+)\}/g, (_, k) => String(vars[k] ?? `{${k}}`)) : value;
  };
}

function lookup(obj: unknown, key: string): unknown {
  return key.split('.').reduce<unknown>((o, k) => (o && typeof o === 'object' ? (o as Record<string, unknown>)[k] : undefined), obj);
}
