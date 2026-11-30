import type { Metadata } from 'next';
import Link from 'next/link';
import { FlaskConical, HandHeart, Leaf, Mountain } from 'lucide-react';
import { HeroVisual } from '@/components/home/HeroVisual';
import { CoffretBanner } from '@/components/shop/CoffretBanner';
import { PageHeader } from '@/components/ui/PageHeader';
import { getT } from '@/i18n/server';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return { title: t('nav.about') };
}

export default async function AboutPage() {
  const t = await getT();
  const values = [
    { icon: Mountain, title: t('about.v1'), text: t('about.v1Text') },
    { icon: Leaf, title: t('about.v2'), text: t('about.v2Text') },
    { icon: FlaskConical, title: t('about.v3'), text: t('about.v3Text') },
    { icon: HandHeart, title: t('about.v4'), text: t('about.v4Text') },
  ];
  return (
    <>
      <PageHeader eyebrow={t('about.eyebrow')} title={t('about.title')} intro={t('about.intro')} />
      <section className="container-page section grid items-center gap-12 md:grid-cols-2 md:gap-16">
        {/* TODO: replace with a real photo of the Musanze fields / atelier */}
        <HeroVisual className="aspect-[4/3] overflow-hidden rounded-[2rem] border border-line/60" />
        <div className="max-w-lg">
          <h2 className="h-display text-[1.75rem] md:text-[2rem]">{t('about.storyTitle')}</h2>
          <p className="mt-5 leading-relaxed text-muted">{t('about.story1')}</p>
          <p className="mt-4 leading-relaxed text-muted">{t('about.story2')}</p>
          <Link href="/shop" className="btn-primary mt-8 px-6 py-3">{t('about.discover')}</Link>
        </div>
      </section>
      <section id="ethics" className="bg-surface">
        <ul className="container-page section grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {values.map(({ icon: Icon, title, text }) => (
            <li key={title} className="rounded-tile border border-line/60 bg-card p-7 shadow-soft">
              <span className="grid h-11 w-11 place-items-center rounded-full bg-tint text-accent">
                <Icon className="h-5 w-5" aria-hidden />
              </span>
              <h3 className="h-display mt-5 text-lg font-semibold">{title}</h3>
              <p className="mt-2 text-13 text-muted">{text}</p>
            </li>
          ))}
        </ul>
      </section>
      <CoffretBanner />
    </>
  );
}
