export const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000/api';
export const USE_SAMPLE_FALLBACK = process.env.NEXT_PUBLIC_USE_SAMPLE_DATA_FALLBACK !== 'false';

/** Keep these in sync with FREE_DELIVERY_THRESHOLD / DELIVERY_FEE in apps/api/.env */
export const FREE_DELIVERY_THRESHOLD = 45000;
export const DELIVERY_FEE = 2000;

export const GIFT_BOX_SIZE = 4;
export const PRICE_SLIDER_MAX = 25000;

export const CONTACT = {
  city: 'Kigali, Rwanda',
  email: 'care@lumeaskincare.com',
  phone: '+250 788 000 123',
};

/** Top navigation — labels are translation keys */
export const NAV_LINKS = [
  { href: '/', key: 'nav.home' },
  { href: '/shop', key: 'nav.shop' },
  { href: '/shop?category=skin-care', key: 'nav.skinCare' },
  { href: '/shop?category=makeup', key: 'nav.makeup' },
  { href: '/shop?category=hair-care', key: 'nav.hairCare' },
  { href: '/shop?category=bath-body', key: 'nav.bathBody' },
  { href: '/shop?category=fragrances-mists', key: 'nav.fragrances' },
  { href: '/build-box', key: 'nav.buildBox', highlight: true },
  { href: '/about', key: 'nav.about' },
  { href: '/contact', key: 'nav.contact' },
] as const;

/** sessionStorage key: the order (and its access key) right after checkout */
export const LAST_ORDER_KEY = 'lumea:lastOrder';
