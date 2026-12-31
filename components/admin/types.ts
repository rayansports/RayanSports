/**
 * Shared TypeScript models for the RayanSports Admin Dashboard.
 * Field shapes strictly mirror the validation blueprints in firestore.rules.
 */

export type AdminTabId =
  | 'dashboard'
  | 'orders'
  | 'products'
  | 'inquiries'
  | 'live-chat'
  | 'slideshow'
  | 'pages'
  | 'users'
  | 'settings';

export type OrderStatus =
  | 'pending'
  | 'processing'
  | 'shipped'
  | 'delivered'
  | 'cancelled';

export type InquiryStatus = 'new' | 'contacted';

export interface FirestoreTimestampLike {
  toDate?: () => Date;
  seconds?: number;
  nanoseconds?: number;
}

export interface ArticleDraft {
  articleNumber: string;
  name: string;
  color: string;
  image: string;
}

export interface CategoryRecord {
  id: string;
  parentId?: string;
  name: string;
  slug: string;
  image: string;
  description: string;
  createdAt?: unknown;
}

export interface ProductRecord {
  id: string;
  categoryId: string;
  name: string;
  slug: string;
  image: string;
  videoUrl?: string;
  mediaUrls?: string[];
  description: string;
  features?: string[];
  price?: string;
  sku?: string;
  isActive?: boolean;
  articles?: ArticleDraft[];
  createdAt?: unknown;
}

export interface InquiryRecord {
  id: string;
  name?: string;
  email?: string;
  phone?: string;
  country?: string;
  productName?: string;
  quantity?: string;
  size?: string;
  fabric?: string;
  printingMethod?: string;
  message?: string;
  logoUrl?: string;
  status?: InquiryStatus;
  createdAt?: FirestoreTimestampLike;
}

export interface OrderItemLine {
  name: string;
  quantity: number;
  price: number;
}

export interface OrderRecord {
  id: string;
  orderNumber: string;
  customerName: string;
  customerEmail: string;
  customerPhone?: string;
  shippingAddress?: string;
  trackingNumber?: string;
  items: OrderItemLine[];
  totalAmount: number;
  status: OrderStatus;
  createdAt?: FirestoreTimestampLike;
  updatedAt?: FirestoreTimestampLike;
}

export interface OrderDraftPrefill {
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  shippingAddress: string;
  itemName: string;
  itemQuantity: number;
  sourceInquiryId?: string;
}

export interface ChatRecord {
  id: string;
  buyerName: string;
  buyerEmail?: string;
  buyerPhone?: string;
  productContext?: string;
  status: 'open' | 'closed';
  lastMessage: string;
  lastSender: 'buyer' | 'admin';
  unreadForAdmin: number;
  unreadForBuyer: number;
  createdAt?: FirestoreTimestampLike;
  updatedAt?: FirestoreTimestampLike;
}

export interface ChatMessageRecord {
  id: string;
  senderRole: 'buyer' | 'admin';
  senderName: string;
  text: string;
  createdAt?: FirestoreTimestampLike;
}

export type QuickActionIntent =
  | { type: 'new-order'; draft?: OrderDraftPrefill }
  | { type: 'new-product' }
  | { type: 'new-category' }
  | { type: 'new-page' }
  | { type: 'focus-order'; id: string }
  | { type: 'focus-inquiry'; id: string }
  | { type: 'focus-chat'; id: string }
  | { type: 'filter-inquiries'; status: 'all' | InquiryStatus }
  | { type: 'filter-orders'; status: 'all' | OrderStatus }
  | null;

/** Safely converts a Firestore timestamp-like field into a Date object. */
export function toDateSafe(value?: FirestoreTimestampLike): Date | null {
  if (!value) return null;
  if (typeof value.toDate === 'function') {
    try {
      return value.toDate();
    } catch {
      return null;
    }
  }
  if (typeof value.seconds === 'number') {
    return new Date(value.seconds * 1000);
  }
  return null;
}

/** Extracts a friendly message from handleFirestoreError JSON errors or plain Errors. */
export function extractFriendlyError(err: unknown, fallback = 'Something went wrong. Please try again.'): string {
  const raw = err instanceof Error ? err.message : String(err ?? '');
  if (!raw) return fallback;
  if (raw.includes('Missing or insufficient permissions')) {
    return 'Permission denied: make sure your Google account is authorized as an Admin.';
  }
  try {
    const parsed = JSON.parse(raw) as { error?: string };
    if (parsed && typeof parsed.error === 'string' && parsed.error) {
      if (parsed.error.includes('Missing or insufficient permissions')) {
        return 'Permission denied: make sure your Google account is authorized as an Admin.';
      }
      return parsed.error;
    }
  } catch {
    // Not JSON-wrapped error text
  }
  return raw;
}

/** Generates a clean URL-safe slug matching firestore.rules ^[a-z0-9-]+$. */
export function slugifyValue(value: string, fallback = 'item'): string {
  return (
    value
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)+/g, '') || fallback
  );
}

/** Copies text to clipboard safely and returns true if succeeded. */
export async function copyTextSafe(text: string): Promise<boolean> {
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fallback below
    }
  }
  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.focus();
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

/** Builds a clean WhatsApp deep link using only digits. */
export function buildWhatsAppUrl(phone: string | undefined, message?: string): string {
  const digits = (phone || '').replace(/[^0-9]/g, '');
  if (!digits) return '';
  if (!message) return `https://wa.me/${digits}`;
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}
