'use client';

import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import clsx from 'clsx';
import { Heart, LayoutDashboard, Menu, PersonStanding, Search, ShoppingBag, Sparkles, User, X } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { usePreferences } from '@/context/PreferencesContext';
import { useStore } from '@/context/StoreContext';
import { useI18n } from '@/i18n/I18nProvider';
import { NAV_LINKS } from '@/lib/config';
import { Logo } from '@/components/ui/Logo';
import { LanguageMenu } from './LanguageMenu';

export function SiteHeader() {
  const pathname = usePathname();
  const params = useSearchParams();
  const router = useRouter();
  const { t } = useI18n();
  const { cartCount, wishlist } = useStore();
  const { user } = useAuth();
  const { setPanelOpen } = usePreferences();
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState(params.get('q') ?? '');

  useEffect(() => setOpen(false), [pathname, params]);

  const isActive = (href: string) => {
    const [path, query] = href.split('?');
    if (query) return pathname === path && params.toString() === query;
    if (path === '/shop') return pathname === '/shop' && !params.get('category');
    if (path === '/') return pathname === '/';
    return pathname.startsWith(path);
  };

  const onSearch = (e: React.FormEvent) => {
    e.preventDefault();
    router.push(q.trim() ? `/shop?q=${encodeURIComponent(q.trim())}` : '/shop');
  };

  const iconBtn = 'relative grid h-10 w-10 place-items-center rounded-full text-ink transition-colors hover:bg-surface hover:text-accent';

  return (
    <>
      {/* Row 1 — stays at the top while scrolling */}
      <div className="sticky top-0 z-40 border-b border-line/70 bg-bg">
        <div className="container-page flex h-[4.5rem] items-center justify-between gap-3 sm:gap-6">
          <Logo />

          <div className="flex items-center gap-0.5 sm:gap-1.5">
            <form onSubmit={onSearch} role="search" className="mr-2 hidden items-center gap-2.5 rounded-full border border-line bg-card px-4 py-2.5 lg:flex">
              <Search className="h-4 w-4 text-subtle" aria-hidden />
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder={t('header.search')}
                aria-label={t('header.searchLabel')}
                className="w-56 bg-transparent text-13 placeholder:text-subtle focus:outline-none xl:w-64"
              />
            </form>

            <LanguageMenu />
            <button type="button" onClick={() => setPanelOpen(true)} aria-label={t('header.accessibility')} className={clsx(iconBtn, 'hidden sm:grid')}>
              <PersonStanding className="h-[18px] w-[18px]" />
            </button>
            <Link href="/wishlist" aria-label={t('header.wishlistCount', { count: wishlist.length })} className={clsx(iconBtn, 'hidden sm:grid')}>
              <Heart className="h-[18px] w-[18px]" />
              <Badge count={wishlist.length} />
            </Link>
            <Link href="/cart" aria-label={t('header.bagCount', { count: cartCount })} className={clsx(iconBtn, 'bg-tint')}>
              <ShoppingBag className="h-[18px] w-[18px]" />
              <Badge count={cartCount} strong />
            </Link>
            {user?.isAdmin && (
              <Link href="/admin" aria-label="Business dashboard" title="Business dashboard" className={iconBtn}>
                <LayoutDashboard className="h-[18px] w-[18px]" />
              </Link>
            )}
            <Link
              href="/account"
              aria-label={user ? `${t('nav.account')}: ${user.name}` : t('header.signIn')}
              className="ml-1 hidden h-10 w-10 place-items-center rounded-full bg-primary text-sm font-semibold text-white sm:grid"
            >
              {user ? user.name.charAt(0).toUpperCase() : <User className="h-4 w-4" />}
            </Link>
            <button type="button" className={clsx(iconBtn, 'lg:hidden')} onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-label={t('nav.menu')}>
              {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Mobile menu */}
        {open && (
          <nav className="max-h-[calc(100dvh-4.5rem)] overflow-y-auto border-t border-line bg-bg lg:hidden" aria-label={t('nav.menu')}>
            <form onSubmit={onSearch} role="search" className="container-page pt-5">
              <div className="flex items-center gap-2.5 rounded-full border border-line bg-card px-4 py-3">
                <Search className="h-4 w-4 text-subtle" aria-hidden />
                <input
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  placeholder={t('header.search')}
                  aria-label={t('header.searchLabel')}
                  className="w-full bg-transparent text-sm focus:outline-none"
                />
              </div>
            </form>
            <ul className="container-page grid grid-cols-2 gap-1.5 py-5 text-sm font-medium">
              {NAV_LINKS.map((l) => (
                <li key={l.href}>
                  <Link
                    href={l.href}
                    data-nav
                    className={clsx('block rounded-xl px-4 py-3', isActive(l.href) ? 'bg-primary text-white' : 'bg-card hover:bg-surface')}
                  >
                    {t(l.key)}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        )}
      </div>

      {/* Row 2 — category navigation (desktop) */}
      <nav className="hidden border-b border-line/50 bg-bg lg:block" aria-label="Main">
        <ul className="container-page flex h-14 items-center justify-center gap-1 text-[0.8125rem] font-medium">
          {NAV_LINKS.map((l) => {
            const active = isActive(l.href);
            return (
              <li key={l.href}>
                <Link
                  href={l.href}
                  data-nav
                  aria-current={active ? 'page' : undefined}
                  className={clsx(
                    'inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 transition-colors xl:px-4',
                    active ? 'bg-primary text-white' : 'text-ink/85 hover:bg-surface hover:text-accent',
                  )}
                >
                  {'highlight' in l && l.highlight && <Sparkles className="h-3.5 w-3.5" aria-hidden />}
                  {t(l.key)}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </>
  );
}

function Badge({ count, strong }: { count: number; strong?: boolean }) {
  if (!count) return null;
  return (
    <span
      aria-hidden
      className={clsx(
        'absolute -top-0.5 -right-0.5 grid h-[1.125rem] min-w-[1.125rem] place-items-center rounded-full px-1 text-[0.625rem] font-bold ring-2 ring-bg',
        strong ? 'bg-primary text-white' : 'bg-lilac text-ink',
      )}
    >
      {count}
    </span>
  );
}
