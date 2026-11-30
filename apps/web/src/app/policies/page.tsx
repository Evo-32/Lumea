import type { Metadata } from 'next';
import { PageHeader } from '@/components/ui/PageHeader';
import { getT } from '@/i18n/server';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return { title: t('policies.title') };
}

/** Placeholder until the legal texts are written. */
export default async function PoliciesPage() {
  const t = await getT();
  const sections = [
    { id: 'privacy', title: t('footer.privacy'), text: t('policies.privacy') },
    { id: 'terms', title: t('footer.terms'), text: t('policies.terms') },
    { id: 'charter', title: t('footer.charter'), text: t('policies.charter') },
  ];
  return (
    <>
      <PageHeader title={t('policies.title')} intro={t('policies.intro')} />
      <div className="container-page max-w-3xl space-y-6 py-12 md:py-16">
        {sections.map((s) => (
          <section key={s.id} id={s.id} className="card scroll-mt-28">
            <h2 className="h-display text-xl">{s.title}</h2>
            <p className="mt-3 leading-relaxed text-muted">{s.text}</p>
          </section>
        ))}
      </div>
    </>
  );
}
