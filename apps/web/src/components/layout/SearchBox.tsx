'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useId, useRef, useState } from 'react';
import clsx from 'clsx';
import { Search } from 'lucide-react';
import { useI18n } from '@/i18n/I18nProvider';
import { getProducts } from '@/lib/api';
import type { Product } from '@/lib/types';
import { ProductVisual } from '@/components/product/ProductVisual';

/** Header search with live product-name suggestions (combobox pattern). */
export function SearchBox({ initial = '', className, inputClassName }: { initial?: string; className?: string; inputClassName?: string }) {
  const { t, formatPrice } = useI18n();
  const router = useRouter();
  const listId = useId();
  const boxRef = useRef<HTMLFormElement>(null);
  const [q, setQ] = useState(initial);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const [results, setResults] = useState<Product[]>([]);
  const [loadedFor, setLoadedFor] = useState('');

  const term = q.trim();

  // Debounced lookup; ignores answers that arrive after the user kept typing.
  useEffect(() => {
    if (term.length < 2) {
      setResults([]);
      setLoadedFor('');
      return;
    }
    let cancelled = false;
    const timer = setTimeout(async () => {
      try {
        const page = await getProducts({ q: term, limit: 12 });
        if (!cancelled) {
          // Products whose *name* matches come first (the API also matches tagline, base and concern)
          const needle = term.toLowerCase();
          const rank = (p: Product) => {
            const i = p.name.toLowerCase().indexOf(needle);
            return i === 0 ? 0 : i > 0 ? 1 : 2;
          };
          setResults([...page.items].sort((a, b) => rank(a) - rank(b)).slice(0, 6));
          setLoadedFor(term);
          setActive(-1);
        }
      } catch {
        if (!cancelled) setResults([]);
      }
    }, 200);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [term]);

  // Close when clicking outside
  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      if (!boxRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, []);

  const go = (href: string) => {
    setOpen(false);
    router.push(href);
  };
  const goToProduct = (p: Product) => {
    setQ(p.name);
    go(`/products/${p.slug}`);
  };
  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (active >= 0 && results[active]) return goToProduct(results[active]);
    go(term ? `/shop?q=${encodeURIComponent(term)}` : '/shop');
  };
  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setOpen(true);
      setActive((i) => (results.length ? (i + 1) % results.length : -1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActive((i) => (results.length ? (i <= 0 ? results.length - 1 : i - 1) : -1));
    } else if (e.key === 'Escape') {
      setOpen(false);
      setActive(-1);
    }
  };

  const showPanel = open && term.length >= 2 && loadedFor !== '';

  return (
    <form ref={boxRef} onSubmit={onSubmit} role="search" className={clsx('relative', className)}>
      <div className="flex items-center gap-2.5 rounded-full border border-line bg-card px-4 py-2.5">
        <Search className="h-4 w-4 shrink-0 text-subtle" aria-hidden />
        <input
          type="search"
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={onKeyDown}
          placeholder={t('header.search')}
          aria-label={t('header.searchLabel')}
          role="combobox"
          aria-expanded={showPanel}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={active >= 0 ? `${listId}-${active}` : undefined}
          autoComplete="off"
          className={clsx('min-w-0 bg-transparent placeholder:text-subtle focus:outline-none [&::-webkit-search-cancel-button]:hidden', inputClassName)}
        />
      </div>

      {showPanel && (
        <div className="absolute top-full right-0 left-0 z-50 mt-2 overflow-hidden lg:left-auto lg:w-[26rem] rounded-2xl border border-line bg-card shadow-soft">
          {results.length ? (
            <>
              <p className="px-4 pt-3 pb-1 text-2xs font-bold tracking-[0.1em] text-subtle uppercase">{t('header.suggestions')}</p>
              <ul id={listId} role="listbox" aria-label={t('header.suggestions')} className="max-h-80 overflow-y-auto py-1">
                {results.map((p, i) => (
                  <li
                    key={p.id}
                    id={`${listId}-${i}`}
                    role="option"
                    aria-selected={i === active}
                    onMouseEnter={() => setActive(i)}
                    // mousedown so the click lands before the input loses focus
                    onMouseDown={(e) => {
                      e.preventDefault();
                      goToProduct(p);
                    }}
                    className={clsx('flex cursor-pointer items-center gap-3 px-4 py-2', i === active && 'bg-surface')}
                  >
                    <ProductVisual name={p.name} slug={p.slug} vessel={p.vessel} imageUrl={p.imageUrl} className="h-10 w-10 shrink-0 rounded-lg" sizes="40px" />
                    <span className="min-w-0 flex-1">
                      <Highlight text={p.name} term={term} />
                      <span className="block truncate text-xs text-muted">{p.concern} · {p.botanicalBase}</span>
                    </span>
                    <span className="shrink-0 text-xs font-semibold text-accent">{formatPrice(p.price)}</span>
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <p className="px-4 py-4 text-13 text-muted">{t('header.noResults', { q: term })}</p>
          )}
          <button type="submit" className="block w-full border-t border-line px-4 py-3 text-left text-13 font-semibold text-accent hover:bg-surface">
            {t('header.viewAll', { q: term })}
          </button>
        </div>
      )}
    </form>
  );
}

/** Bolds the part of the product name that matches what was typed. */
function Highlight({ text, term }: { text: string; term: string }) {
  const i = text.toLowerCase().indexOf(term.toLowerCase());
  if (i < 0) return <span className="block truncate text-13 font-medium">{text}</span>;
  return (
    <span className="block truncate text-13 font-medium">
      {text.slice(0, i)}
      <mark className="bg-transparent font-bold text-accent">{text.slice(i, i + term.length)}</mark>
      {text.slice(i + term.length)}
    </span>
  );
}
