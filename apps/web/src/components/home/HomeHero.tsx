import Link from 'next/link';
import { ArrowRight, Leaf, Palette, Rabbit, Sparkles } from 'lucide-react';
import { getT } from '@/i18n/server';
import { LotusIcon } from '@/components/ui/LotusIcon';
import Image from 'next/image';

export async function HomeHero() {
  const t = await getT();
  const chips = [
    { icon: Leaf, label: t('home.chipClean') },
    { icon: Rabbit, label: t('home.chipCruelty') },
    { icon: Palette, label: t('home.chipTones') },
  ];
  return (
    <section className="container-page grid items-center gap-12 py-14 md:py-20 lg:grid-cols-[1fr_1.05fr] lg:gap-16">
      <div className="max-w-xl">
        <span className="eyebrow inline-flex items-center gap-1.5 rounded-full bg-tint px-3.5 py-1.5 text-accent">
          <LotusIcon className="h-3.5 w-3.5" /> {t('home.heroEyebrow')}
        </span>
        <h1 className="h-display mt-5 text-[2.5rem] leading-[1.1] md:text-[3.25rem]">
          {t('home.heroTitle1')}
          <br />
          <em className="text-accent">{t('home.heroTitle2')}</em>
        </h1>
        <p className="mt-5 max-w-lg leading-relaxed text-muted">{t('home.heroText')}</p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link href="/shop" className="btn-primary px-6 py-3">
            {t('home.shopNow')} <ArrowRight className="h-4 w-4" />
          </Link>
          <Link href="/build-box" className="btn-soft px-6 py-3">
            <Sparkles className="h-4 w-4" /> {t('home.createBox')}
          </Link>
        </div>
        <ul className="mt-8 flex flex-wrap gap-2.5">
          {chips.map(({ icon: Icon, label }) => (
            <li key={label} className="chip">
              <Icon className="h-3.5 w-3.5 text-accent" aria-hidden /> {label}
            </li>
          ))}
        </ul>
      </div>
      <div className="relative aspect-[4/3] overflow-hidden rounded-[2rem] border border-line/60 shadow-soft">
        <Image
          src="/images/products/3.png"
          alt="LUMEA botanical collection"
          fill
          priority
          sizes="(min-width: 1024px) 50vw, 100vw"
          className="object-cover"
        />
      </div>
    </section>
  );
}
