'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import clsx from 'clsx';
import { Gift, Heart, Home, ShoppingBag, Store } from 'lucide-react';
import { useStore } from '@/context/StoreContext';
import { useI18n } from '@/i18n/I18nProvider';

/** Thumb-friendly navigation on phones (from the Figma mobile view). */
export function MobileBottomNav() {
  const pathname = usePathname();
  const { t } = useI18n();
  const { cartCount } = useStore();
  const items = [
    { href: '/', label: t('nav.home'), icon: Home },
    { href: '/shop', label: t('nav.shop'), icon: Store },
    { href: '/build-box', label: t('nav.box'), icon: Gift },
    { href: '/wishlist', label: t('nav.wishlist'), icon: Heart },
    { href: '/cart', label: t('nav.bag'), icon: ShoppingBag, count: cartCount },
  ];

  return (
    <nav
      aria-label="Mobile"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-bg pb-[env(safe-area-inset-bottom)] lg:hidden"
    >
      <ul className="mx-auto grid h-16 max-w-md grid-cols-5">
        {items.map(({ href, label, icon: Icon, count }) => {
          const active = href === '/' ? pathname === '/' : pathname.startsWith(href);
          return (
            <li key={href}>
              <Link
                href={href}
                data-nav
                aria-current={active ? 'page' : undefined}
                className={clsx('flex h-full flex-col items-center justify-center gap-1 text-[0.6875rem] font-medium', active ? 'text-accent' : 'text-muted')}
              >
                <span className={clsx('relative grid h-7 w-12 place-items-center rounded-full transition-colors', active && 'bg-tint')}>
                  <Icon className="h-[18px] w-[18px]" aria-hidden />
                  {!!count && (
                    <span className="absolute -top-1 right-1.5 grid h-4 min-w-4 place-items-center rounded-full bg-primary px-1 text-[0.625rem] font-bold text-white">
                      {count}
                    </span>
                  )}
                </span>
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
