'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { DELIVERY_FEE, FREE_DELIVERY_THRESHOLD, GIFT_BOX_SIZE } from '@/lib/config';
import { deliveryFor } from '@/lib/format';
import { useI18n } from '@/i18n/I18nProvider';
import type { Product } from '@/lib/types';

/** The few product fields we keep in the browser (cart, wishlist, gift box). */
export type ProductSnapshot = Pick<Product, 'id' | 'slug' | 'name' | 'price' | 'vessel' | 'imageUrl' | 'badge'>;

export type ProductLine = { type: 'product'; product: ProductSnapshot; quantity: number };
export type BoxLine = {
  type: 'box';
  id: string;
  products: ProductSnapshot[];
  skinTone?: string;
  boxStyle?: string;
  extras: string[];
  monogram?: string;
  message?: string;
  price: number;
};
export type CartLine = ProductLine | BoxLine;

export interface GiftBoxDraft {
  products: ProductSnapshot[];
  /** Keys from the build-box page, e.g. "melaninRich", "imperialViolet", "sprig" */
  skinTone: string;
  boxStyle: string;
  extras: string[];
  monogram: string;
  message: string;
}

interface StoreState {
  cart: CartLine[];
  wishlist: ProductSnapshot[];
  giftBox: GiftBoxDraft;
}

const EMPTY_BOX: GiftBoxDraft = { products: [], skinTone: '', boxStyle: 'imperialViolet', extras: ['sprig', 'ribbon', 'seal'], monogram: '', message: '' };
const EMPTY: StoreState = { cart: [], wishlist: [], giftBox: EMPTY_BOX };
const STORAGE_KEY = 'lumea:store:v2';

export const snapshot = (p: Product | ProductSnapshot): ProductSnapshot => ({
  id: p.id,
  slug: p.slug,
  name: p.name,
  price: p.price,
  vessel: p.vessel,
  imageUrl: p.imageUrl,
  badge: p.badge,
});

interface StoreContextValue extends StoreState {
  ready: boolean;
  // cart
  addToCart: (p: Product | ProductSnapshot, qty?: number) => void;
  setQuantity: (productId: string, qty: number) => void;
  removeLine: (key: string) => void;
  clearCart: () => void;
  cartCount: number;
  subtotal: number;
  deliveryFee: number;
  total: number;
  // wishlist
  toggleWishlist: (p: Product | ProductSnapshot) => void;
  isWishlisted: (productId: string) => boolean;
  // gift box builder
  toggleGiftBoxItem: (p: Product | ProductSnapshot) => void;
  setGiftBoxDetails: (d: Partial<Omit<GiftBoxDraft, 'products'>>) => void;
  addGiftBoxToCart: () => boolean;
  inGiftBox: (productId: string) => boolean;
  // toasts
  toast: string | null;
  notify: (msg: string) => void;
}

const StoreContext = createContext<StoreContextValue | null>(null);

export const lineKey = (l: CartLine) => (l.type === 'product' ? l.product.id : l.id);
export const linePrice = (l: CartLine) => (l.type === 'product' ? l.product.price * l.quantity : l.price);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const { t } = useI18n();
  const [state, setState] = useState<StoreState>(EMPTY);
  const [ready, setReady] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout>>(undefined);

  // Load once on the client (localStorage doesn't exist on the server).
  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        setState({ ...EMPTY, ...parsed, giftBox: { ...EMPTY_BOX, ...parsed.giftBox } });
      }
    } catch {
      /* ignore corrupt storage */
    }
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      /* storage full or blocked */
    }
  }, [state, ready]);

  const notify = useCallback((msg: string) => {
    setToast(msg);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 2600);
  }, []);

  const addToCart = useCallback(
    (p: Product | ProductSnapshot, qty = 1) => {
      setState((s) => {
        const existing = s.cart.find((l) => l.type === 'product' && l.product.id === p.id) as ProductLine | undefined;
        const cart: CartLine[] = existing
          ? s.cart.map((l) => (l === existing ? { ...existing, quantity: Math.min(20, existing.quantity + qty) } : l))
          : [...s.cart, { type: 'product', product: snapshot(p), quantity: qty }];
        return { ...s, cart };
      });
      notify(t('toast.addedToBag', { name: p.name }));
    },
    [notify, t],
  );

  const setQuantity = useCallback((productId: string, qty: number) => {
    setState((s) => ({
      ...s,
      cart: s.cart
        .map((l) => (l.type === 'product' && l.product.id === productId ? { ...l, quantity: Math.min(20, qty) } : l))
        .filter((l) => l.type === 'box' || l.quantity > 0),
    }));
  }, []);

  const removeLine = useCallback((key: string) => {
    setState((s) => ({ ...s, cart: s.cart.filter((l) => lineKey(l) !== key) }));
  }, []);

  const clearCart = useCallback(() => setState((s) => ({ ...s, cart: [] })), []);

  const toggleWishlist = useCallback(
    (p: Product | ProductSnapshot) => {
      const has = state.wishlist.some((w) => w.id === p.id);
      notify(t(has ? 'toast.removedWishlist' : 'toast.savedWishlist', { name: p.name }));
      setState((s) => ({
        ...s,
        wishlist: has ? s.wishlist.filter((w) => w.id !== p.id) : [...s.wishlist, snapshot(p)],
      }));
    },
    [state.wishlist, notify, t],
  );

  const toggleGiftBoxItem = useCallback(
    (p: Product | ProductSnapshot) => {
      const has = state.giftBox.products.some((x) => x.id === p.id);
      if (!has && state.giftBox.products.length >= GIFT_BOX_SIZE) {
        notify(t('toast.boxFull', { count: GIFT_BOX_SIZE }));
        return;
      }
      notify(t(has ? 'toast.removedFromBox' : 'toast.addedToBox', { name: p.name }));
      setState((s) => {
        const products = has ? s.giftBox.products.filter((x) => x.id !== p.id) : [...s.giftBox.products, snapshot(p)];
        return { ...s, giftBox: { ...s.giftBox, products } };
      });
    },
    [state.giftBox.products, notify, t],
  );

  const setGiftBoxDetails = useCallback((d: Partial<Omit<GiftBoxDraft, 'products'>>) => {
    setState((s) => ({ ...s, giftBox: { ...s.giftBox, ...d } }));
  }, []);

  const addGiftBoxToCart = useCallback(() => {
    if (state.giftBox.products.length !== GIFT_BOX_SIZE) return false;
    const box: BoxLine = {
      type: 'box',
      id: `box_${Date.now().toString(36)}`,
      products: state.giftBox.products,
      skinTone: state.giftBox.skinTone || undefined,
      boxStyle: state.giftBox.boxStyle || undefined,
      extras: state.giftBox.extras,
      monogram: state.giftBox.monogram.trim().toUpperCase() || undefined,
      message: state.giftBox.message.trim() || undefined,
      price: state.giftBox.products.reduce((sum, p) => sum + p.price, 0),
    };
    setState((s) => ({ ...s, cart: [...s.cart, box], giftBox: EMPTY_BOX }));
    notify(t('toast.boxAdded'));
    return true;
  }, [state.giftBox, notify, t]);

  const value = useMemo<StoreContextValue>(() => {
    const subtotal = state.cart.reduce((sum, l) => sum + linePrice(l), 0);
    const deliveryFee = deliveryFor(subtotal, FREE_DELIVERY_THRESHOLD, DELIVERY_FEE);
    return {
      ...state,
      ready,
      addToCart,
      setQuantity,
      removeLine,
      clearCart,
      cartCount: state.cart.reduce((n, l) => n + (l.type === 'product' ? l.quantity : 1), 0),
      subtotal,
      deliveryFee,
      total: subtotal + deliveryFee,
      toggleWishlist,
      isWishlisted: (id) => state.wishlist.some((w) => w.id === id),
      toggleGiftBoxItem,
      setGiftBoxDetails,
      addGiftBoxToCart,
      inGiftBox: (id) => state.giftBox.products.some((p) => p.id === id),
      toast,
      notify,
    };
  }, [state, ready, toast, addToCart, setQuantity, removeLine, clearCart, toggleWishlist, toggleGiftBoxItem, setGiftBoxDetails, addGiftBoxToCart, notify]);

  // What every component sees while React is hydrating server HTML: an empty store,
  // so the first client render always matches the server (no hydration mismatch).
  const hydrationValue = useMemo<StoreContextValue>(
    () => ({
      ...value,
      ...EMPTY,
      ready: false,
      cartCount: 0,
      subtotal: 0,
      deliveryFee: 0,
      total: 0,
      isWishlisted: () => false,
      inGiftBox: () => false,
    }),
    [value],
  );

  return (
    <StoreContext.Provider value={value}>
      <HydrationContext.Provider value={hydrationValue}>{children}</HydrationContext.Provider>
    </StoreContext.Provider>
  );
}

const HydrationContext = createContext<StoreContextValue | null>(null);
const noopSubscribe = () => () => {};

/** false on the server and during hydration, true afterwards. */
function useHydrated() {
  return useSyncExternalStore(noopSubscribe, () => true, () => false);
}

export function useStore() {
  const ctx = useContext(StoreContext);
  const hydrationCtx = useContext(HydrationContext);
  const hydrated = useHydrated();
  if (!ctx || !hydrationCtx) throw new Error('useStore must be used inside <StoreProvider>');
  return hydrated ? ctx : hydrationCtx;
}
