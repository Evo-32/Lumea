import Link from 'next/link';
import clsx from 'clsx';
import { Sparkles } from 'lucide-react';
import { getT } from '@/i18n/server';
import type { Category } from '@/lib/types';

const PILL_CATEGORIES = ['skin-care', 'fragrances-mists', 'bath-body', 'lip-cheek'];

export async function CategoryPills({ categories, active, hrefs }: { categories: Category[]; active?: string; hrefs: Record<string, string> }) {
  const t = await getT();
  const total = categories.reduce((n, c) => n + c.productCount, 0);
  const shown = categories.filter((c) => PILL_CATEGORIES.includes(c.slug) || c.slug === active);
  const pill = (isActive: boolean) =>
    clsx(
      'shrink-0 rounded-full border px-4 py-2 text-xs font-medium transition-colors',
      isActive ? 'border-primary bg-primary text-white' : 'border-line bg-card text-ink hover:border-primary-600/40 hover:text-accent',
    );

  return (
    <div className="flex items-center justify-between gap-4">
      <div className="-mx-1 flex gap-2 overflow-x-auto px-1 py-1">
        <Link href={hrefs.all} className={pill(!active)} aria-current={!active ? 'true' : undefined}>
          {t('shop.allRituals')} <span className="ml-1 opacity-70">({total})</span>
        </Link>
        {shown.map((c) => (
          <Link key={c.slug} href={hrefs[c.slug]} className={pill(active === c.slug)} aria-current={active === c.slug ? 'true' : undefined}>
            {t(`categories.${c.slug}`)} <span className="ml-1 opacity-70">({c.productCount})</span>
          </Link>
        ))}
      </div>
      <Link href="/build-box" className="btn-soft hidden shrink-0 py-2 text-xs md:inline-flex">
        <Sparkles className="h-3.5 w-3.5" /> {t('nav.buildBox')}
      </Link>
    </div>
  );
}
