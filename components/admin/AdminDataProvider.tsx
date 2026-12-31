'use client';

import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useMemo,
  type ReactNode,
} from 'react';
import {
  collection,
  query,
  orderBy,
  limit,
  onSnapshot,
  getDocs,
} from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { handleFirestoreError, OperationType } from '@/app/admin/utils';
import {
  type InquiryRecord,
  type OrderRecord,
  type ProductRecord,
  type CategoryRecord,
  type ChatRecord,
  type QuickActionIntent,
  extractFriendlyError,
} from './types';

interface AdminDataContextValue {
  inquiries: InquiryRecord[];
  orders: OrderRecord[];
  products: ProductRecord[];
  categories: CategoryRecord[];
  chats: ChatRecord[];
  loadingInquiries: boolean;
  loadingOrders: boolean;
  loadingCatalog: boolean;
  loadingChats: boolean;
  inquiriesError: string | null;
  ordersError: string | null;
  catalogError: string | null;
  chatsError: string | null;
  newInquiriesCount: number;
  pendingOrdersCount: number;
  activeProductsCount: number;
  unreadChatsCount: number;
  lastSyncedAt: Date | null;
  refreshing: boolean;
  refreshCoreData: () => Promise<void>;
  /** Cross-tab action handoff (e.g. Convert Inquiry -> New Order, or Dashboard Quick Action) */
  intent: QuickActionIntent;
  setIntent: (intent: QuickActionIntent) => void;
}

const AdminDataContext = createContext<AdminDataContextValue | null>(null);

/**
 * Single shared Firestore listener hub for the authenticated admin workspace.
 * Eliminates duplicate onSnapshot subscriptions when switching tabs, keeps sidebar
 * counts live everywhere, and enables instant 0ms tab switches.
 */
export function AdminDataProvider({ children }: { children: ReactNode }) {
  const [inquiries, setInquiries] = useState<InquiryRecord[]>([]);
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [products, setProducts] = useState<ProductRecord[]>([]);
  const [categories, setCategories] = useState<CategoryRecord[]>([]);
  const [chats, setChats] = useState<ChatRecord[]>([]);

  const [loadingInquiries, setLoadingInquiries] = useState(true);
  const [loadingOrders, setLoadingOrders] = useState(true);
  const [loadingProducts, setLoadingProducts] = useState(true);
  const [loadingCategories, setLoadingCategories] = useState(true);
  const [loadingChats, setLoadingChats] = useState(true);

  const [inquiriesError, setInquiriesError] = useState<string | null>(null);
  const [ordersError, setOrdersError] = useState<string | null>(null);
  const [catalogError, setCatalogError] = useState<string | null>(null);
  const [chatsError, setChatsError] = useState<string | null>(null);

  const [lastSyncedAt, setLastSyncedAt] = useState<Date | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [intent, setIntent] = useState<QuickActionIntent>(null);

  useEffect(() => {
    if (!db) {
      Promise.resolve().then(() => {
        setLoadingInquiries(false);
        setLoadingOrders(false);
        setLoadingProducts(false);
        setLoadingCategories(false);
        setLoadingChats(false);
      });
      return;
    }

    const qInquiries = query(
      collection(db, 'inquiries'),
      orderBy('createdAt', 'desc'),
      limit(100)
    );
    const unSubInquiries = onSnapshot(
      qInquiries,
      (snapshot) => {
        setInquiries(
          snapshot.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<InquiryRecord, 'id'>),
          }))
        );
        setInquiriesError(null);
        setLoadingInquiries(false);
        setLastSyncedAt(new Date());
      },
      (err) => {
        try {
          handleFirestoreError(err, OperationType.LIST, 'inquiries');
        } catch (wrapped) {
          setInquiriesError(extractFriendlyError(wrapped, 'Unable to load inquiries.'));
        }
        setLoadingInquiries(false);
      }
    );

    const qOrders = query(
      collection(db, 'orders'),
      orderBy('createdAt', 'desc'),
      limit(100)
    );
    const unSubOrders = onSnapshot(
      qOrders,
      (snapshot) => {
        setOrders(
          snapshot.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<OrderRecord, 'id'>),
          }))
        );
        setOrdersError(null);
        setLoadingOrders(false);
        setLastSyncedAt(new Date());
      },
      (err) => {
        try {
          handleFirestoreError(err, OperationType.LIST, 'orders');
        } catch (wrapped) {
          setOrdersError(extractFriendlyError(wrapped, 'Unable to load orders.'));
        }
        setLoadingOrders(false);
      }
    );

    const qCategories = query(
      collection(db, 'categories'),
      orderBy('name', 'asc'),
      limit(50)
    );
    const unSubCategories = onSnapshot(
      qCategories,
      (snapshot) => {
        setCategories(
          snapshot.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<CategoryRecord, 'id'>),
          }))
        );
        setCatalogError(null);
        setLoadingCategories(false);
        setLastSyncedAt(new Date());
      },
      (err) => {
        try {
          handleFirestoreError(err, OperationType.LIST, 'categories');
        } catch (wrapped) {
          setCatalogError(extractFriendlyError(wrapped, 'Unable to load categories.'));
        }
        setLoadingCategories(false);
      }
    );

    const qProducts = query(
      collection(db, 'products'),
      orderBy('createdAt', 'desc'),
      limit(200)
    );
    const unSubProducts = onSnapshot(
      qProducts,
      (snapshot) => {
        setProducts(
          snapshot.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<ProductRecord, 'id'>),
          }))
        );
        setCatalogError(null);
        setLoadingProducts(false);
        setLastSyncedAt(new Date());
      },
      (err) => {
        try {
          handleFirestoreError(err, OperationType.LIST, 'products');
        } catch (wrapped) {
          setCatalogError(extractFriendlyError(wrapped, 'Unable to load products.'));
        }
        setLoadingProducts(false);
      }
    );

    const qChats = query(
      collection(db, 'chats'),
      orderBy('updatedAt', 'desc'),
      limit(50)
    );
    const unSubChats = onSnapshot(
      qChats,
      (snapshot) => {
        setChats(
          snapshot.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<ChatRecord, 'id'>),
          }))
        );
        setChatsError(null);
        setLoadingChats(false);
        setLastSyncedAt(new Date());
      },
      (err) => {
        try {
          handleFirestoreError(err, OperationType.LIST, 'chats');
        } catch (wrapped) {
          setChatsError(extractFriendlyError(wrapped, 'Unable to load live chats.'));
        }
        setLoadingChats(false);
      }
    );

    return () => {
      unSubInquiries();
      unSubOrders();
      unSubCategories();
      unSubProducts();
      unSubChats();
    };
  }, []);

  /** Optional manual sync trigger for admins who want an immediate re-read confirmation. */
  const refreshCoreData = useCallback(async () => {
    if (!db) return;
    setRefreshing(true);
    try {
      const [inqSnap, ordSnap, catSnap, prodSnap, chatSnap] = await Promise.all([
        getDocs(query(collection(db, 'inquiries'), orderBy('createdAt', 'desc'), limit(100))),
        getDocs(query(collection(db, 'orders'), orderBy('createdAt', 'desc'), limit(100))),
        getDocs(query(collection(db, 'categories'), orderBy('name', 'asc'), limit(50))),
        getDocs(query(collection(db, 'products'), orderBy('createdAt', 'desc'), limit(200))),
        getDocs(query(collection(db, 'chats'), orderBy('updatedAt', 'desc'), limit(50))),
      ]);
      setInquiries(inqSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<InquiryRecord, 'id'>) })));
      setOrders(ordSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<OrderRecord, 'id'>) })));
      setCategories(catSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<CategoryRecord, 'id'>) })));
      setProducts(prodSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ProductRecord, 'id'>) })));
      setChats(chatSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ChatRecord, 'id'>) })));
      setInquiriesError(null);
      setOrdersError(null);
      setCatalogError(null);
      setChatsError(null);
      setLastSyncedAt(new Date());
    } finally {
      setRefreshing(false);
    }
  }, []);

  const newInquiriesCount = useMemo(
    () => inquiries.filter((i) => i.status === 'new' || !i.status).length,
    [inquiries]
  );

  const pendingOrdersCount = useMemo(
    () => orders.filter((o) => o.status === 'pending').length,
    [orders]
  );

  const activeProductsCount = useMemo(
    () => products.filter((p) => p.isActive !== false).length,
    [products]
  );

  const unreadChatsCount = useMemo(
    () => chats.filter((c) => c.status === 'open' && (c.unreadForAdmin ?? 0) > 0).length,
    [chats]
  );

  const value = useMemo<AdminDataContextValue>(
    () => ({
      inquiries,
      orders,
      products,
      categories,
      chats,
      loadingInquiries,
      loadingOrders,
      loadingCatalog: loadingProducts || loadingCategories,
      loadingChats,
      inquiriesError,
      ordersError,
      catalogError,
      chatsError,
      newInquiriesCount,
      pendingOrdersCount,
      activeProductsCount,
      unreadChatsCount,
      lastSyncedAt,
      refreshing,
      refreshCoreData,
      intent,
      setIntent,
    }),
    [
      inquiries,
      orders,
      products,
      categories,
      chats,
      loadingInquiries,
      loadingOrders,
      loadingProducts,
      loadingCategories,
      loadingChats,
      inquiriesError,
      ordersError,
      catalogError,
      chatsError,
      newInquiriesCount,
      pendingOrdersCount,
      activeProductsCount,
      unreadChatsCount,
      lastSyncedAt,
      refreshing,
      refreshCoreData,
      intent,
    ]
  );

  return <AdminDataContext.Provider value={value}>{children}</AdminDataContext.Provider>;
}

export function useAdminData(): AdminDataContextValue {
  const ctx = useContext(AdminDataContext);
  if (!ctx) {
    throw new Error('useAdminData must be used within AdminDataProvider');
  }
  return ctx;
}
