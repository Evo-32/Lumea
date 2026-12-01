import { API_URL, USE_SAMPLE_FALLBACK } from './config';
import { sample } from './sample-data';
import type {
  Category,
  MobileProvider,
  Order,
  PaymentMethod,
  ProductDetail,
  ProductFilters,
  ProductPage,
  ProductQuery,
  User,
} from './types';

export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
  ) {
    super(message);
  }
}

type FetchOptions = RequestInit & { token?: string | null; revalidate?: number };

/** Thin wrapper around fetch that talks to the NestJS API and turns errors into readable messages. */
export async function apiFetch<T>(path: string, { token, revalidate, headers, ...init }: FetchOptions = {}): Promise<T> {
  const res = await fetch(`${API_URL}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...headers,
    },
    ...(revalidate !== undefined ? { next: { revalidate } } : {}),
  });

  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    try {
      const body = await res.json();
      message = Array.isArray(body.message) ? body.message.join('. ') : (body.message ?? message);
    } catch {
      /* non-JSON error */
    }
    throw new ApiError(message, res.status);
  }
  return res.json() as Promise<T>;
}

function toQuery(q: ProductQuery) {
  const params = new URLSearchParams();
  Object.entries(q).forEach(([k, v]) => {
    if (v !== undefined && v !== '' && v !== null) params.set(k, String(v));
  });
  const s = params.toString();
  return s ? `?${s}` : '';
}

/** Network failure (API not running) → optionally use the sample catalogue so pages still render. */
async function withFallback<T>(load: () => Promise<T>, fallback: () => T): Promise<T> {
  try {
    return await load();
  } catch (err) {
    if (err instanceof ApiError || !USE_SAMPLE_FALLBACK) throw err;
    if (process.env.NODE_ENV !== 'production') {
      console.warn('[lumea] API unreachable, showing sample catalogue:', (err as Error).message);
    }
    return fallback();
  }
}

// ---------- Catalogue (safe to call from Server Components) ----------

export const getCategories = () =>
  withFallback(() => apiFetch<Category[]>('/categories', { revalidate: 300 }), sample.categories);

export const getFilters = () =>
  withFallback(() => apiFetch<ProductFilters>('/products/filters', { revalidate: 300 }), sample.filters);

export const getProducts = (q: ProductQuery = {}) =>
  withFallback(() => apiFetch<ProductPage>(`/products${toQuery(q)}`, { revalidate: 60 }), () => sample.products(q));

export async function getProduct(slug: string): Promise<ProductDetail | null> {
  try {
    return await withFallback(
      () => apiFetch<ProductDetail>(`/products/${encodeURIComponent(slug)}`, { revalidate: 60 }),
      () => {
        const p = sample.product(slug);
        if (!p) throw new ApiError('Not found', 404);
        return p;
      },
    );
  } catch (err) {
    if (err instanceof ApiError && err.status === 404) return null;
    throw err;
  }
}

// ---------- Orders, payments, accounts, forms (called from the browser) ----------

export interface CreateOrderInput {
  customerName: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  notes?: string;
  paymentMethod: PaymentMethod;
  paymentProvider?: MobileProvider;
  paymentPhone?: string;
  buyerTin?: string;
  promoCode?: string;
  items: { productId: string; quantity: number }[];
  giftBoxes: {
    productIds: string[];
    skinTone?: string;
    boxStyle?: string;
    extras?: string[];
    monogram?: string;
    message?: string;
  }[];
}

export const createOrder = (input: CreateOrderInput, token?: string | null) =>
  apiFetch<Order>('/orders', { method: 'POST', body: JSON.stringify(input), token });

/** Guest view of an order, using the access key returned at checkout */
export const getOrder = (number: string, key: string) =>
  apiFetch<Order>(`/orders/${encodeURIComponent(number)}?key=${encodeURIComponent(key)}`, { cache: 'no-store' });

export const getMyOrders = (token: string) => apiFetch<Order[]>('/orders/mine', { token, cache: 'no-store' });

export const getMyOrder = (token: string, number: string) =>
  apiFetch<Order>(`/orders/mine/${encodeURIComponent(number)}`, { token, cache: 'no-store' });

export const validatePromo = (code: string, subtotal: number) =>
  apiFetch<{ code: string; percent: number; discount: number }>('/promo/validate', {
    method: 'POST',
    body: JSON.stringify({ code, subtotal }),
  });

export const getPaymentMode = () => apiFetch<{ mode: 'sandbox' | 'live' }>('/payments/mode', { cache: 'no-store' });

/** Sandbox only — pretend the customer approved/declined on their phone */
export const simulatePayment = (number: string, key: string, outcome: 'approve' | 'decline') =>
  apiFetch<Order>(`/payments/${encodeURIComponent(number)}/simulate`, {
    method: 'POST',
    body: JSON.stringify({ key, outcome }),
  });

export const retryPayment = (number: string, key: string) =>
  apiFetch<Order>(`/payments/${encodeURIComponent(number)}/retry`, { method: 'POST', body: JSON.stringify({ key }) });

/** Downloads a PDF from the API and saves it in the browser. */
async function downloadPdf(path: string, filename: string, init: FetchOptions = {}) {
  const { token, headers } = init;
  const res = await fetch(`${API_URL}${path}`, {
    headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}), ...headers },
    cache: 'no-store',
  });
  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    try {
      const body = await res.json();
      message = body.message ?? message;
    } catch {
      /* not JSON */
    }
    throw new ApiError(message, res.status);
  }
  saveBlob(await res.blob(), filename);
}

export function saveBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = Object.assign(document.createElement('a'), { href: url, download: filename });
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Guest: invoice of a paid order (order number + access key from checkout) */
export const downloadInvoice = (number: string, key: string) =>
  downloadPdf(`/orders/${encodeURIComponent(number)}/invoice/pdf?key=${encodeURIComponent(key)}`, `LUMEA-invoice-${number}.pdf`);

/** Signed-in customer: invoice from their order history */
export const downloadMyInvoice = (token: string, number: string) =>
  downloadPdf(`/orders/mine/${encodeURIComponent(number)}/invoice/pdf`, `LUMEA-invoice-${number}.pdf`, { token });

// ---------- Admin (invoices & tax) ----------

export interface Invoice {
  id: string;
  number: string;
  orderNumber: string;
  issuedAt: string;
  buyer: { name: string; tin: string | null; phone: string | null; email: string | null; address: string };
  totalInclVat: number;
  vatAmount: number;
  totalExclVat: number;
  vatRate: number;
  paymentMethod: string;
  paymentReference: string | null;
  ebmStatus: 'PENDING' | 'RECORDED';
  ebmReceiptNumber: string | null;
}

export interface TaxSummary {
  year: number;
  vatRate: number;
  months: { month: string; invoices: number; totalInclVat: number; vatAmount: number; totalExclVat: number }[];
  total: { invoices: number; totalInclVat: number; vatAmount: number; totalExclVat: number };
}

export interface DashboardKpis {
  revenue: number;
  vat: number;
  revenueExclVat: number;
  orders: number;
  avgOrder: number;
  itemsSold: number;
  customers: number;
  giftBoxes: number;
  discounts: number;
}

export interface Dashboard {
  range: { from: string; to: string; days: number; granularity: 'day' | 'month'; previousFrom: string; previousTo: string };
  kpis: DashboardKpis;
  previous: DashboardKpis;
  series: { date: string; revenue: number; orders: number }[];
  topProducts: { productId: string; name: string; slug: string | null; category: string | null; units: number; revenue: number; share: number }[];
  categories: { slug: string; name: string; units: number; revenue: number }[];
  payments: { method: 'MTN' | 'AIRTEL' | 'CARD' | 'CASH'; orders: number; revenue: number }[];
  awaiting: { orders: number; value: number };
  recentInvoices: Invoice[];
}

/** Admin endpoints. Pass the signed-in admin's login token. */
export function adminApi(token: string) {
  const headers = { Authorization: `Bearer ${token}` };
  const q = (from?: string, to?: string) => new URLSearchParams(Object.entries({ from, to }).filter(([, v]) => v) as [string, string][]).toString();
  return {
    ping: () => apiFetch<{ ok: boolean }>('/admin/ping', { headers, cache: 'no-store' }),
    dashboard: (from?: string, to?: string) => apiFetch<Dashboard>(`/admin/dashboard?${q(from, to)}`, { headers, cache: 'no-store' }),
    invoices: (from?: string, to?: string) => apiFetch<Invoice[]>(`/admin/invoices?${q(from, to)}`, { headers, cache: 'no-store' }),
    summary: (year: number) => apiFetch<TaxSummary>(`/admin/invoices/summary?year=${year}`, { headers, cache: 'no-store' }),
    unpaid: () => apiFetch<Order[]>('/admin/orders/unpaid', { headers, cache: 'no-store' }),
    markPaid: (number: string) => apiFetch<{ order: Order }>(`/admin/orders/${encodeURIComponent(number)}/mark-paid`, { method: 'POST', headers }),
    recordEbm: (number: string, receiptNumber: string) =>
      apiFetch<Invoice>(`/admin/invoices/${encodeURIComponent(number)}/ebm`, { method: 'PATCH', headers, body: JSON.stringify({ receiptNumber }) }),
    pdf: (number: string) => downloadPdf(`/admin/invoices/${encodeURIComponent(number)}/pdf`, `LUMEA-invoice-${number}.pdf`, { headers }),
    csv: async (from?: string, to?: string) => {
      const res = await fetch(`${API_URL}/admin/invoices/export.csv?${q(from, to)}`, { headers, cache: 'no-store' });
      if (!res.ok) throw new ApiError(`Export failed (${res.status})`, res.status);
      saveBlob(await res.blob(), `lumea-invoices-${from ?? 'all'}-to-${to ?? 'today'}.csv`);
    },
  };
}

type Session = { accessToken: string; user: User };

export const register = (input: { name: string; email: string; phone?: string; password: string }) =>
  apiFetch<Session>('/auth/register', { method: 'POST', body: JSON.stringify(input) });

export const login = (input: { email: string; password: string }) =>
  apiFetch<Session>('/auth/login', { method: 'POST', body: JSON.stringify(input) });

export const getMe = (token: string) => apiFetch<User>('/auth/me', { token, cache: 'no-store' });

export const subscribe = (email: string) =>
  apiFetch<{ subscribed: boolean }>('/newsletter/subscribe', { method: 'POST', body: JSON.stringify({ email }) });

export const sendContact = (input: { name: string; email: string; subject: string; message: string }) =>
  apiFetch<{ received: boolean }>('/contact', { method: 'POST', body: JSON.stringify(input) });

/** Turns any thrown value into a sentence for the UI. Pass the translated network message. */
export function errorMessage(err: unknown, networkMessage = 'We could not reach the LUMEA server. Please check your connection and try again.') {
  if (err instanceof ApiError) return err.message;
  return networkMessage;
}
