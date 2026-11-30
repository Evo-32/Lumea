import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { getT } from '@/i18n/server';
import { CoffretVisual } from './CoffretVisual';

export async function CoffretBanner({ fromPrice = 52000 }: { fromPrice?: number }) {
  const t = await getT();
  return (
    <section className="container-page section">
      <div className="relative grid items-center gap-10 overflow-hidden rounded-[2rem] bg-[linear-gradient(135deg,#4a2468,#6c428e)] p-8 md:grid-cols-[1.3fr_1fr] md:p-14">
        <div aria-hidden className="absolute -top-24 -right-24 h-96 w-96 rounded-full bg-[#eac4fe]/15 blur-3xl" />
        <div className="relative max-w-xl">
          <p className="eyebrow text-[#f4d9ff]">{t('coffret.eyebrow')}</p>
          <h2 className="h-display mt-3 text-[2rem] leading-tight text-white md:text-[2.5rem]">{t('coffret.title')}</h2>
          <p className="mt-4 text-sm leading-relaxed text-white/80 md:text-[0.9375rem]">{t('coffret.text')}</p>
          <div className="mt-7 flex flex-wrap items-center gap-4">
            <Link href="/build-box" className="btn-light px-6 py-3">
              {t('coffret.cta')} <ArrowRight className="h-4 w-4" />
            </Link>
            <span className="text-sm text-white/70">{t('coffret.from', { price: t.price(fromPrice) })}</span>
          </div>
        </div>
        <CoffretVisual className="relative mx-auto aspect-[13/9] w-full max-w-[22rem] overflow-hidden rounded-[1.5rem] border-4 border-white/15" />
      </div>
    </section>
  );
}
