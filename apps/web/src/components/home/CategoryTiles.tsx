import Link from 'next/link';
import { Droplet, Gift, Paintbrush, ShowerHead, Sparkle, Wind } from 'lucide-react';
import { getT } from '@/i18n/server';
import type { Category } from '@/lib/types';
import { SectionHeading } from '@/components/ui/SectionHeading';

const TILES = [
  { slug: 'skin-care', icon: Droplet },
  { slug: 'makeup', icon: Paintbrush },
  { slug: 'hair-care', icon: Wind },
  { slug: 'bath-body', icon: ShowerHead },
  { slug: 'fragrances-mists', icon: Sparkle },
];

export async function CategoryTiles({ categories }: { categories: Category[] }) {
  const t = await getT();
  const count = (slug: string) => categories.find((c) => c.slug === slug)?.productCount ?? 0;

  return (
    <section className="container-page section">
      <SectionHeading eyebrow={t('home.categoriesEyebrow')} title={t('home.categoriesTitle')} text={t('home.categoriesText')} />
      <ul className="mt-10 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
        {TILES.map(({ slug, icon: Icon }) => (
          <li key={slug}>
            <Link
              href={`/shop?category=${slug}`}
              className="group flex h-full flex-col items-center rounded-tile border border-line/60 bg-card px-4 py-7 text-center shadow-soft transition-colors hover:border-primary-600/40"
            >
              <span className="grid h-12 w-12 place-items-center rounded-full bg-tint text-accent transition-colors group-hover:bg-primary group-hover:text-white">
                <Icon className="h-5 w-5" aria-hidden />
              </span>
              <span className="mt-4 text-sm font-semibold">{t(`categories.${slug}`)}</span>
              <span className="mt-0.5 text-xs text-muted">{t(count(slug) === 1 ? 'home.ritual' : 'home.rituals', { count: count(slug) })}</span>
            </Link>
          </li>
        ))}
        <li>
          <Link
            href="/build-box"
            className="group flex h-full flex-col items-center rounded-tile border border-line/60 bg-card px-4 py-7 text-center shadow-soft transition-colors hover:border-primary-600/40"
          >
            <span className="grid h-12 w-12 place-items-center rounded-full bg-tint text-accent transition-colors group-hover:bg-primary group-hover:text-white">
              <Gift className="h-5 w-5" aria-hidden />
            </span>
            <span className="mt-4 text-sm font-semibold">{t('categories.gift-sets')}</span>
            <span className="mt-0.5 text-xs text-muted">{t('home.curatedBoxes')}</span>
          </Link>
        </li>
      </ul>
    </section>
  );
}
