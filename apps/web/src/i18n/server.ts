import 'server-only';
import { cookies } from 'next/headers';
import { formatRWF } from '@/lib/format';
import { DEFAULT_LOCALE, isLocale, LOCALE_COOKIE, NUMBER_LOCALE, type Locale } from './config';
import { makeT } from './translate';

export async function getLocale(): Promise<Locale> {
  const value = (await cookies()).get(LOCALE_COOKIE)?.value;
  return isLocale(value) ? value : DEFAULT_LOCALE;
}

/** For Server Components: `const t = await getT();` */
export async function getT() {
  const locale = await getLocale();
  return Object.assign(makeT(locale), { locale, price: (amount: number) => formatRWF(amount, NUMBER_LOCALE[locale]) });
}
