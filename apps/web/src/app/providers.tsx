'use client';

import { AuthProvider } from '@/context/AuthContext';
import { PreferencesProvider } from '@/context/PreferencesContext';
import { StoreProvider } from '@/context/StoreContext';
import type { Locale } from '@/i18n/config';
import { I18nProvider } from '@/i18n/I18nProvider';

export function Providers({ locale, children }: { locale: Locale; children: React.ReactNode }) {
  return (
    <PreferencesProvider>
      <I18nProvider locale={locale}>
        <AuthProvider>
          <StoreProvider>{children}</StoreProvider>
        </AuthProvider>
      </I18nProvider>
    </PreferencesProvider>
  );
}
