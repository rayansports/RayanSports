'use client';

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  useSyncExternalStore,
} from 'react';
import { COMPANY_INFO } from '@/lib/categories-data';

export interface QuoteBagItem {
  id: string;
  name: string;
  categoryName: string;
  categorySlug: string;
  slug: string;
  sku?: string;
  image?: string;
  quantity: string;
}

interface QuoteListContextValue {
  items: QuoteBagItem[];
  totalCount: number;
  isDrawerOpen: boolean;
  openDrawer: () => void;
  closeDrawer: () => void;
  addItem: (item: Omit<QuoteBagItem, 'quantity'> & { quantity?: string }) => void;
  removeItem: (id: string) => void;
  updateQuantity: (id: string, quantity: string) => void;
  clearItems: () => void;
  isInBag: (id: string) => boolean;
  buildWhatsAppSummaryHref: () => string;
  buildQuoteFormSummary: () => { productName: string; quantity: string; notes: string };
}

const STORAGE_KEY = 'rayansports_quote_bag_v1';
const EMPTY_ITEMS: QuoteBagItem[] = [];

const listeners = new Set<() => void>();
let cachedRaw: string | null = null;
let cachedParsed: QuoteBagItem[] = EMPTY_ITEMS;

function notifyListeners() {
  for (const listener of listeners) {
    listener();
  }
}

function readQuoteListSnapshot(): QuoteBagItem[] {
  if (typeof window === 'undefined') return EMPTY_ITEMS;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw === cachedRaw) return cachedParsed;
    cachedRaw = raw;
    if (!raw) {
      cachedParsed = EMPTY_ITEMS;
      return cachedParsed;
    }
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      cachedParsed = parsed.filter(
        (item): item is QuoteBagItem =>
          Boolean(item && typeof item.id === 'string' && typeof item.name === 'string')
      );
    } else {
      cachedParsed = EMPTY_ITEMS;
    }
  } catch {
    cachedParsed = EMPTY_ITEMS;
  }
  return cachedParsed;
}

function writeQuoteList(next: QuoteBagItem[]) {
  if (typeof window === 'undefined') return;
  try {
    const serialized = JSON.stringify(next);
    window.localStorage.setItem(STORAGE_KEY, serialized);
    cachedRaw = serialized;
    cachedParsed = next;
  } catch {
    cachedParsed = next;
  }
  notifyListeners();
}

function subscribeQuoteList(onStoreChange: () => void): () => void {
  listeners.add(onStoreChange);
  const handleStorage = (event: StorageEvent) => {
    if (event.key === STORAGE_KEY || event.key === null) {
      cachedRaw = null;
      onStoreChange();
    }
  };
  if (typeof window !== 'undefined') {
    window.addEventListener('storage', handleStorage);
  }
  return () => {
    listeners.delete(onStoreChange);
    if (typeof window !== 'undefined') {
      window.removeEventListener('storage', handleStorage);
    }
  };
}

const QuoteListContext = createContext<QuoteListContextValue | null>(null);

export function QuoteListProvider({ children }: { children: React.ReactNode }) {
  const items = useSyncExternalStore(
    subscribeQuoteList,
    readQuoteListSnapshot,
    () => EMPTY_ITEMS
  );
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  const openDrawer = useCallback(() => setIsDrawerOpen(true), []);
  const closeDrawer = useCallback(() => setIsDrawerOpen(false), []);

  const addItem = useCallback(
    (incoming: Omit<QuoteBagItem, 'quantity'> & { quantity?: string }) => {
      const current = readQuoteListSnapshot();
      const exists = current.some((item) => item.id === incoming.id);
      if (!exists) {
        writeQuoteList([
          ...current,
          { ...incoming, quantity: incoming.quantity?.trim() || '50 pcs' },
        ]);
      }
    },
    []
  );

  const removeItem = useCallback((id: string) => {
    writeQuoteList(readQuoteListSnapshot().filter((item) => item.id !== id));
  }, []);

  const updateQuantity = useCallback((id: string, quantity: string) => {
    writeQuoteList(
      readQuoteListSnapshot().map((item) => (item.id === id ? { ...item, quantity } : item))
    );
  }, []);

  const clearItems = useCallback(() => {
    writeQuoteList(EMPTY_ITEMS);
  }, []);

  const isInBag = useCallback(
    (id: string) => items.some((item) => item.id === id),
    [items]
  );

  const buildQuoteFormSummary = useCallback(() => {
    if (items.length === 0) return { productName: '', quantity: '', notes: '' };
    if (items.length === 1) {
      return {
        productName: items[0].name,
        quantity: items[0].quantity,
        notes: `SKU: ${items[0].sku || items[0].id} (${items[0].categoryName})`,
      };
    }
    const productName = `${items.length} Custom Lines (${items
      .slice(0, 2)
      .map((i) => i.name)
      .join(', ')}${items.length > 2 ? '...' : ''})`;
    const quantity = `Multi-item order (${items.length} lines)`;
    const lines = items.map(
      (item, idx) =>
        `${idx + 1}. ${item.name} — Qty: ${item.quantity || 'TBD'}${
          item.sku ? ` [SKU ${item.sku}]` : ''
        }`
    );
    return { productName, quantity, notes: `Quote Bag Items:\n${lines.join('\n')}` };
  }, [items]);

  const buildWhatsAppSummaryHref = useCallback(() => {
    const lines = items.map(
      (item, idx) =>
        `${idx + 1}. ${item.name} (${item.quantity || 'Qty TBD'})${
          item.sku ? ` - ${item.sku}` : ''
        }`
    );
    const text = [
      'Hello RayanSports, please send factory pricing and lead times for my quote bag:',
      '',
      ...lines,
    ].join('\n');
    return `${COMPANY_INFO.whatsappHref}?text=${encodeURIComponent(text)}`;
  }, [items]);

  const value = useMemo<QuoteListContextValue>(
    () => ({
      items,
      totalCount: items.length,
      isDrawerOpen,
      openDrawer,
      closeDrawer,
      addItem,
      removeItem,
      updateQuantity,
      clearItems,
      isInBag,
      buildWhatsAppSummaryHref,
      buildQuoteFormSummary,
    }),
    [
      items,
      isDrawerOpen,
      openDrawer,
      closeDrawer,
      addItem,
      removeItem,
      updateQuantity,
      clearItems,
      isInBag,
      buildWhatsAppSummaryHref,
      buildQuoteFormSummary,
    ]
  );

  return (
    <QuoteListContext.Provider value={value}>{children}</QuoteListContext.Provider>
  );
}

export function useQuoteList(): QuoteListContextValue {
  const ctx = useContext(QuoteListContext);
  if (!ctx) throw new Error('useQuoteList must be used within a QuoteListProvider');
  return ctx;
}
