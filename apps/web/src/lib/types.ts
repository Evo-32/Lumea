// Shapes returned by the NestJS API (apps/api).

export interface Category {
  id: string;
  slug: string;
  name: string;
  sortOrder: number;
  productCount: number;
}

export type Vessel = 'mist' | 'dropper' | 'pump' | 'jar' | 'tube' | 'balm';

export interface Product {
  id: string;
  slug: string;
  name: string;
  tagline: string;
  description: string;
  badge: string | null;
  price: number;
  rating: number;
  reviewCount: number;
  concern: string;
  botanicalBase: string;
  ingredients: string[];
  howToUse: string;
  size: string;
  vessel: Vessel | string;
  imageUrl: string | null;
  featured: boolean;
  giftBoxEligible: boolean;
  stock: number;
  category: { slug: string; name: string };
}

export interface ProductDetail extends Product {
  related: Product[];
}

export interface ProductPage {
  items: Product[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface ProductFilters {
  concerns: string[];
  bases: string[];
  minPrice: number;
  maxPrice: number;
}

export type ProductSort = 'featured' | 'price-asc' | 'price-desc' | 'rating' | 'newest';

export interface ProductQuery {
  category?: string;
  concern?: string;
  base?: string;
  maxPrice?: number;
  q?: string;
  sort?: ProductSort;
  page?: number;
  limit?: number;
  giftBox?: boolean;
  minPrice?: number;
}

export type PaymentMethod = 'MOBILE_MONEY' | 'CARD' | 'CASH_ON_DELIVERY';
export type MobileProvider = 'MTN' | 'AIRTEL';

export interface Order {
  id: string;
  number: string;
  /** Only returned when the order is created — lets a guest follow their order */
  accessKey?: string;
  customerName: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  notes: string | null;
  buyerTin?: string | null;
  paidAt?: string | null;
  paymentMethod: PaymentMethod;
  paymentProvider: MobileProvider | null;
  paymentPhone: string | null;
  paymentStatus: 'UNPAID' | 'PENDING' | 'PAID' | 'FAILED';
  paymentReference: string | null;
  status: 'PENDING' | 'CONFIRMED' | 'SHIPPED' | 'DELIVERED' | 'CANCELLED';
  subtotal: number;
  promoCode: string | null;
  discount: number;
  deliveryFee: number;
  total: number;
  createdAt: string;
  items: { id: string; productId: string; name: string; unitPrice: number; quantity: number }[];
  giftBoxes: {
    id: string;
    monogram: string | null;
    message: string | null;
    price: number;
    productNames: string[];
    skinTone: string | null;
    boxStyle: string | null;
    extras: string[];
  }[];
}

export interface User {
  id: string;
  email: string;
  name: string;
  phone: string | null;
  /** True only for the admin account (ADMIN_EMAIL in apps/api/.env). */
  isAdmin?: boolean;
}
