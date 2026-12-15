'use client';

import { useState, useEffect } from 'react';
import { collection, query, onSnapshot, orderBy, limit } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { handleFirestoreError, OperationType } from '@/app/admin/utils';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
} from 'recharts';
import {
  Activity,
  MessageSquare,
  Package,
  ShoppingCart,
  DollarSign,
  TrendingUp,
  Clock,
} from 'lucide-react';
import { format, subDays, isSameDay } from 'date-fns';

interface InquiryRecord {
  id: string;
  name?: string;
  productName?: string;
  status?: string;
  createdAt?: { toDate?: () => Date };
}

interface OrderRecord {
  id: string;
  customerName?: string;
  totalAmount?: number;
  status?: string;
  createdAt?: { toDate?: () => Date };
}

export default function DashboardTab({
  setActiveTab,
}: {
  setActiveTab: (tab: string) => void;
}) {
  const [inquiries, setInquiries] = useState<InquiryRecord[]>([]);
  const [productsCount, setProductsCount] = useState(0);
  const [categoriesCount, setCategoriesCount] = useState(0);
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!db) return;

    const qInq = query(
      collection(db, 'inquiries'),
      orderBy('createdAt', 'desc'),
      limit(100)
    );
    const unSubInq = onSnapshot(
      qInq,
      (snapshot) => {
        setInquiries(
          snapshot.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<InquiryRecord, 'id'>) }))
        );
      },
      (error) => {
        try {
          handleFirestoreError(error, OperationType.LIST, 'inquiries');
        } catch {
          // Logged via handleFirestoreError
        }
      }
    );

    const qProducts = query(collection(db, 'products'), limit(200));
    const unSubProd = onSnapshot(
      qProducts,
      (snapshot) => {
        setProductsCount(snapshot.size);
      },
      (error) => {
        try {
          handleFirestoreError(error, OperationType.LIST, 'products');
        } catch {
          // Logged via handleFirestoreError
        }
      }
    );

    const qCategories = query(collection(db, 'categories'), limit(50));
    const unSubCat = onSnapshot(
      qCategories,
      (snapshot) => {
        setCategoriesCount(snapshot.size);
      },
      (error) => {
        try {
          handleFirestoreError(error, OperationType.LIST, 'categories');
        } catch {
          // Logged via handleFirestoreError
        }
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
          snapshot.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<OrderRecord, 'id'>) }))
        );
        setLoading(false);
      },
      (error) => {
        try {
          handleFirestoreError(error, OperationType.LIST, 'orders');
        } catch {
          // Logged via handleFirestoreError
        }
        setLoading(false);
      }
    );

    return () => {
      unSubInq();
      unSubProd();
      unSubCat();
      unSubOrders();
    };
  }, []);

  const newInquiries = inquiries.filter((i) => i.status === 'new' || !i.status).length;
  const pendingOrders = orders.filter((o) => o.status === 'pending').length;
  const totalRevenue = orders.reduce((sum, order) => sum + (order.totalAmount || 0), 0);

  const last7Days = Array.from({ length: 7 }).map((_, i) => subDays(new Date(), 6 - i));

  const chartData = last7Days.map((date) => {
    const dayStr = format(date, 'MMM d');
    const dayInquiries = inquiries.filter((inq) => {
      if (!inq.createdAt?.toDate) return false;
      return isSameDay(inq.createdAt.toDate(), date);
    }).length;

    const dayOrders = orders.filter((ord) => {
      if (!ord.createdAt?.toDate) return false;
      return isSameDay(ord.createdAt.toDate(), date);
    });

    const dayRevenue = dayOrders.reduce((sum, ord) => sum + (ord.totalAmount || 0), 0);

    return {
      date: dayStr,
      Inquiries: dayInquiries,
      Orders: dayOrders.length,
      Revenue: dayRevenue,
    };
  });

  if (loading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-5">
        {[1, 2, 3, 4].map((item) => (
          <div
            key={item}
            className="h-28 bg-white border border-slate-200 rounded-xl animate-pulse p-5"
          />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-5">
        <button
          type="button"
          onClick={() => setActiveTab('orders')}
          className="text-left bg-white p-5 rounded-xl border border-slate-200 hover:border-brand-blue/40 transition-colors"
        >
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 mb-3">
            <span>Total Revenue</span>
            <DollarSign className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="font-mono tabular-nums text-3xl font-bold text-slate-900">
            ${totalRevenue.toFixed(2)}
          </div>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('orders')}
          className="text-left bg-white p-5 rounded-xl border border-slate-200 hover:border-brand-blue/40 transition-colors"
        >
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 mb-3">
            <span>Orders</span>
            <ShoppingCart className="w-4 h-4 text-brand-blue" />
          </div>
          <div className="flex items-baseline justify-between">
            <span className="font-mono tabular-nums text-3xl font-bold text-slate-900">
              {orders.length}
            </span>
            <span className="font-mono tabular-nums text-xs text-amber-700 font-medium">
              {pendingOrders} pending
            </span>
          </div>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('inquiries')}
          className="text-left bg-white p-5 rounded-xl border border-slate-200 hover:border-brand-blue/40 transition-colors"
        >
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 mb-3">
            <span>Quote Inquiries</span>
            <MessageSquare className="w-4 h-4 text-amber-600" />
          </div>
          <div className="flex items-baseline justify-between">
            <span className="font-mono tabular-nums text-3xl font-bold text-slate-900">
              {inquiries.length}
            </span>
            <span className="font-mono tabular-nums text-xs text-brand-blue font-medium">
              {newInquiries} new
            </span>
          </div>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('products')}
          className="text-left bg-white p-5 rounded-xl border border-slate-200 hover:border-brand-blue/40 transition-colors"
        >
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 mb-3">
            <span>Catalog in Database</span>
            <Package className="w-4 h-4 text-slate-600" />
          </div>
          <div className="flex items-baseline justify-between">
            <span className="font-mono tabular-nums text-3xl font-bold text-slate-900">
              {productsCount}
            </span>
            <span className="font-mono tabular-nums text-xs text-slate-500 font-medium">
              {categoriesCount} categories
            </span>
          </div>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-slate-200 rounded-xl p-6">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 border-b border-slate-100 pb-3 mb-5">
            <TrendingUp className="w-4 h-4 text-emerald-600" />
            <span>Revenue (Last 7 Days)</span>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -16, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#16A34A" stopOpacity={0.25} />
                    <stop offset="95%" stopColor="#16A34A" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                <XAxis
                  dataKey="date"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 12, fill: '#64748B' }}
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 12, fill: '#64748B' }}
                  tickFormatter={(val) => `$${val}`}
                />
                <Tooltip />
                <Area
                  type="monotone"
                  dataKey="Revenue"
                  stroke="#16A34A"
                  strokeWidth={2.5}
                  fillOpacity={1}
                  fill="url(#colorRevenue)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-6">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 border-b border-slate-100 pb-3 mb-5">
            <Activity className="w-4 h-4 text-brand-blue" />
            <span>Orders &amp; Inquiries (Last 7 Days)</span>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 10, right: 10, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                <XAxis
                  dataKey="date"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 12, fill: '#64748B' }}
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 12, fill: '#64748B' }}
                  allowDecimals={false}
                />
                <Tooltip />
                <Bar dataKey="Orders" fill="#1f5fa8" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Inquiries" fill="#D97706" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-slate-200 rounded-xl p-6">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-4">
            <h2 className="font-display text-sm font-semibold text-slate-900">Recent Orders</h2>
            <button
              type="button"
              onClick={() => setActiveTab('orders')}
              className="text-xs font-medium text-brand-blue hover:underline"
            >
              View All
            </button>
          </div>

          {orders.length === 0 ? (
            <p className="py-8 text-center text-sm text-slate-500">No orders recorded yet.</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {orders.slice(0, 5).map((order) => (
                <div key={order.id} className="py-3 flex items-center justify-between gap-4">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-900 truncate">
                      {order.customerName}
                    </p>
                    <p className="text-xs text-slate-500 flex items-center gap-2 mt-0.5">
                      <Clock className="w-3 h-3" />
                      <span>
                        {order.createdAt?.toDate
                          ? format(order.createdAt.toDate(), 'MMM d, h:mm a')
                          : 'Recent'}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="capitalize">{order.status}</span>
                    </p>
                  </div>
                  <span className="font-mono tabular-nums text-sm font-semibold text-slate-900 shrink-0">
                    ${(order.totalAmount || 0).toFixed(2)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-6">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-4">
            <h2 className="font-display text-sm font-semibold text-slate-900">
              Recent Quote Inquiries
            </h2>
            <button
              type="button"
              onClick={() => setActiveTab('inquiries')}
              className="text-xs font-medium text-brand-blue hover:underline"
            >
              View All
            </button>
          </div>

          {inquiries.length === 0 ? (
            <p className="py-8 text-center text-sm text-slate-500">No inquiries yet.</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {inquiries.slice(0, 5).map((inquiry) => (
                <div key={inquiry.id} className="py-3 flex items-center justify-between gap-4">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-900 truncate">{inquiry.name}</p>
                    <p className="text-xs text-brand-blue truncate mt-0.5">
                      {inquiry.productName}
                    </p>
                  </div>
                  <span className="text-xs font-mono tabular-nums text-slate-500 shrink-0">
                    {inquiry.createdAt?.toDate
                      ? format(inquiry.createdAt.toDate(), 'MMM d')
                      : 'Recent'}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}