'use client';

import Link from 'next/link';
import { useI18n } from '@/i18n/I18nProvider';
import { LotusIcon } from './LotusIcon';

/** Bigger two-line logo from the Figma checkout header. Swap LotusIcon for the final SVG mark. */
export function Logo() {
  const { t } = useI18n();
  return (
    <Link href="/" data-nav className="group flex shrink-0 items-center gap-2.5 text-accent" aria-label="LUMEA Skincare — Home">
      <LotusIcon className="h-7 w-7 sm:h-9 sm:w-9" />
      <span className="flex flex-col leading-none">
        <span className="font-display text-[1.25rem] font-semibold tracking-[0.04em] whitespace-nowrap sm:text-[1.65rem]">
          LUMEA <span className="hidden sm:inline">SKINCARE</span>
        </span>
        <span className="mt-1 text-[0.5rem] font-semibold tracking-[0.28em] text-secondary uppercase sm:text-[0.625rem] sm:tracking-[0.32em]">
          {t('brand.tagline')}
        </span>
      </span>
    </Link>
  );
}
