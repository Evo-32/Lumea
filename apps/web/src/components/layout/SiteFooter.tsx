import Link from 'next/link';
import { getT } from '@/i18n/server';
import { NewsletterForm } from './NewsletterForm';

/** Compact footer from the Figma checkout / build-box screens. */
export async function SiteFooter() {
  const t = await getT();
  const columns = [
    {
      title: t('footer.atelier'),
      links: [
        ['footer.cultivation', '/about'],
        ['footer.distillation', '/about'],
        ['footer.estate', '/about'],
        ['footer.cooperatives', '/about'],
        ['footer.terroir', '/about'],
      ],
    },
    {
      title: t('footer.ethics'),
      links: [
        ['footer.soil', '/policies#charter'],
        ['footer.crueltyFree', '/policies#charter'],
        ['footer.fairHarvest', '/policies#charter'],
        ['footer.glass', '/policies#charter'],
        ['footer.zeroSynthetic', '/policies#charter'],
      ],
    },
    {
      title: t('footer.concierge'),
      links: [
        ['footer.consultation', '/contact'],
        ['footer.coffret', '/build-box'],
        ['footer.shipping', '/policies#terms'],
        ['footer.track', '/account'],
        ['footer.returns', '/contact'],
      ],
    },
  ];

  return (
    <footer className="mt-auto bg-surface pb-16 lg:pb-0">
      <div className="container-page grid gap-10 pt-14 pb-10 md:grid-cols-[1.3fr_2fr] md:gap-16">
        <div>
          <p className="font-display text-2xl tracking-wide text-accent">LUMEA SKINCARE</p>
          <p className="mt-3 max-w-sm text-sm leading-relaxed text-muted">{t('footer.text')}</p>
          <div className="mt-6">
            <NewsletterForm />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-8 sm:grid-cols-3">
          {columns.map((col) => (
            <div key={col.title}>
              <h2 className="eyebrow text-accent">{col.title}</h2>
              <ul className="mt-4 space-y-2.5 text-13 text-muted">
                {col.links.map(([key, href]) => (
                  <li key={key}>
                    <Link href={href} className="transition-colors hover:text-accent">
                      {t(key)}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
      <div className="container-page flex flex-col gap-3 border-t border-line/70 py-6 text-xs text-muted md:flex-row md:items-center md:justify-between">
        <p>{t('footer.rights', { year: new Date().getFullYear() })}</p>
        <ul className="flex gap-6">
          <li><Link href="/policies#privacy" className="hover:text-accent">{t('footer.privacy')}</Link></li>
          <li><Link href="/policies#terms" className="hover:text-accent">{t('footer.terms')}</Link></li>
          <li><Link href="/policies#charter" className="hover:text-accent">{t('footer.charter')}</Link></li>
        </ul>
      </div>
    </footer>
  );
}
