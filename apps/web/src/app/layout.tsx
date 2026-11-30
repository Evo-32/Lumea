import type { Metadata, Viewport } from 'next';
import { Suspense } from 'react';
import '@fontsource-variable/playfair-display';
import '@fontsource-variable/plus-jakarta-sans';
import '@fontsource/atkinson-hyperlegible/400.css';
import '@fontsource/atkinson-hyperlegible/700.css';
import './globals.css';
import { AccessibilityPanel } from '@/components/layout/AccessibilityPanel';
import { MobileBottomNav } from '@/components/layout/MobileBottomNav';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { Toaster } from '@/components/layout/Toaster';
import { PREFS_SCRIPT } from '@/context/PreferencesContext';
import { getLocale, getT } from '@/i18n/server';
import { Providers } from './providers';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return {
    title: { default: t('meta.title'), template: '%s · LUMEA Skincare' },
    description: t('meta.description'),
  };
}

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#fbf8fe' },
    { media: '(prefers-color-scheme: dark)', color: '#131016' },
  ],
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const locale = await getLocale();
  const t = await getT();
  return (
    // suppressHydrationWarning: the theme script adds classes to <html> before React loads
    <html lang={locale} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: PREFS_SCRIPT }} />
      </head>
      <body className="flex min-h-dvh flex-col">
        <Providers locale={locale}>
          <a
            href="#main"
            className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[60] focus:rounded-full focus:bg-card focus:px-5 focus:py-3 focus:shadow-soft"
          >
            {t('nav.skip')}
          </a>
          <Suspense fallback={<div className="h-[4.5rem] lg:h-32" />}>
            <SiteHeader />
          </Suspense>
          <main id="main" className="flex-1">
            {children}
          </main>
          <SiteFooter />
          <MobileBottomNav />
          <AccessibilityPanel />
          <Toaster />
        </Providers>
      </body>
    </html>
  );
}
