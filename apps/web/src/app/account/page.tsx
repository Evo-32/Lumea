import type { Metadata } from 'next';
import { Suspense } from 'react';
import { AccountView } from '@/components/AccountView';
import { PageHeader } from '@/components/ui/PageHeader';
import { getT } from '@/i18n/server';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return { title: t('account.title') };
}

export default async function AccountPage() {
  const t = await getT();
  return (
    <>
      <PageHeader eyebrow={t('account.eyebrow')} title={t('account.title')} />
      <div className="container-page py-12 md:py-16">
        <Suspense>
          <AccountView />
        </Suspense>
      </div>
    </>
  );
}
