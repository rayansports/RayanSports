'use client';

import { useMemo, useState } from 'react';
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
  Plus,
  Download,
  ArrowRight,
  CheckCircle2,
} from 'lucide-react';
import { format, subDays, isSameDay } from 'date-fns';
import { exportToCSV } from '@/app/admin/utils';
import { useAdminData } from './AdminDataProvider';
import { useAdminFeedback } from './AdminFeedback';
import TabSkeleton from './TabSkeleton';
import { toDateSafe } from './types';

export default function DashboardTab({
  setActiveTab,
}: {
  setActiveTab: (tab: string) => void;
}) {
  const {
    inquiries,
    orders,
    products,
    categories,
    loadingInquiries,
    loadingOrders,
    loadingCatalog,
    newInquiriesCount,
    pendingOrdersCount,
    activeProductsCount,
    lastSyncedAt,
    setIntent,
  } = useAdminData();
  const { success, info } = useAdminFeedback();

  const [rangeDays, setRangeDays] = useState<7 | 30>(7);

  const loading = loadingInquiries && loadingOrders && loadingCatalog;

  const totalRevenue = useMemo(
    () => orders.reduce((sum, order) => sum + (order.totalAmount || 0), 0),
    [orders]
  );

  const deliveredOrdersCount = useMemo(
    () => orders.filter((o) => o.status === 'delivered').length,
    [orders]
  );

  const chartData = useMemo(() => {
    const today = new Date();
    const days = Array.from({ length: rangeDays }).map((_, i) =>
      subDays(today, rangeDays - 1 - i)
    );

    return days.map((date) => {
      const dayStr = format(date, rangeDays === 7 ? 'MMM d' : 'd MMM');
      const dayInquiries = inquiries.filter((inq) => {
        const d = toDateSafe(inq.createdAt);
        return d ? isSameDay(d, date) : false;
      }).length;

      const dayOrders = orders.filter((ord) => {
        const d = toDateSafe(ord.createdAt);
        return d ? isSameDay(d, date) : false;
      });

      const dayRevenue = dayOrders.reduce((sum, ord) => sum + (ord.totalAmount || 0), 0);

      return {
        date: dayStr,
        Inquiries: dayInquiries,
        Orders: dayOrders.length,
        Revenue: dayRevenue,
      };
    });
  }, [inquiries, orders, rangeDays]);

  const handleExportSummary = () => {
    const rows = [
      { Metric: 'Total Revenue (USD)', Value: totalRevenue.toFixed(2) },
      { Metric: 'Total Orders', Value: orders.length },
      { Metric: 'Pending Orders', Value: pendingOrdersCount },
      { Metric: 'Delivered Orders', Value: deliveredOrdersCount },
      { Metric: 'Total Quote Inquiries', Value: inquiries.length },
      { Metric: 'New Quote Inquiries', Value: newInquiriesCount },
      { Metric: 'Products in Database', Value: products.length },
      { Metric: 'Active Products', Value: activeProductsCount },
      { Metric: 'Categories', Value: categories.length },
      { Metric: 'Exported At', Value: format(new Date(), 'yyyy-MM-dd HH:mm:ss') },
    ];
    exportToCSV(rows, `rayansports-summary-${format(new Date(), 'yyyy-MM-dd')}.csv`);
    success('Summary snapshot exported to CSV.');
  };

  if (loading) {
    return <TabSkeleton variant="dashboard" />;
  }

  return (
    <div className="space-y-6">
      {/* Quick Actions Bar */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-base font-bold text-slate-900">
            Overview &amp; Quick Actions
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            {lastSyncedAt
              ? `Live synced · Updated ${format(lastSyncedAt, 'h:mm:ss a')}`
              : 'Live data ready'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setIntent({ type: 'new-order' });
              setActiveTab('orders');
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-brand-blue hover:bg-blue-700 text-white text-xs font-semibold transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>New Order</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setIntent({ type: 'new-product' });
              setActiveTab('products');
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Product</span>
          </button>

          <button
            type="button"
            onClick={() => {
              if (newInquiriesCount > 0) {
                setIntent({ type: 'filter-inquiries', status: 'new' });
              } else {
                info('No new inquiries waiting — showing all inquiries.');
              }
              setActiveTab('inquiries');
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold transition-colors"
          >
            <MessageSquare className="w-3.5 h-3.5 text-brand-blue" />
            <span>
              {newInquiriesCount > 0
                ? `Review New (${newInquiriesCount})`
                : 'Open Inquiries'}
            </span>
          </button>

          <button
            type="button"
            onClick={handleExportSummary}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <button
          type="button"
          onClick={() => setActiveTab('orders')}
          className="text-left bg-white p-5 rounded-xl border border-slate-200 hover:border-brand-blue/40 transition-colors group"
        >
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 mb-3">
            <span>Total Revenue</span>
            <DollarSign className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="font-mono tabular-nums text-3xl font-bold text-slate-900">
            ${totalRevenue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </div>
          <div className="mt-2 flex items-center gap-1.5 text-xs text-emerald-700 font-medium">
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span className="font-mono tabular-nums">{deliveredOrdersCount}</span>
            <span>delivered</span>
          </div>
        </button>

        <button
          type="button"
          onClick={() => {
            if (pendingOrdersCount > 0) {
              setIntent({ type: 'filter-orders', status: 'pending' });
            }
            setActiveTab('orders');
          }}
          className="text-left bg-white p-5 rounded-xl border border-slate-200 hover:border-brand-blue/40 transition-colors"
        >
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 mb-3">
            <span>Orders</span>
            <ShoppingCart className="w-4 h-4 text-brand-blue" />
          </div>
          <div className="flex items-baseline justify-between gap-2">
            <span className="font-mono tabular-nums text-3xl font-bold text-slate-900">
              {orders.length}
            </span>
            <span className="font-mono tabular-nums text-xs text-amber-700 font-semibold">
              {pendingOrdersCount} pending
            </span>
          </div>
          <div className="mt-2 text-xs text-slate-500">
            Click to manage purchase orders
          </div>
        </button>

        <button
          type="button"
          onClick={() => {
            if (newInquiriesCount > 0) {
              setIntent({ type: 'filter-inquiries', status: 'new' });
            }
            setActiveTab('inquiries');
          }}
          className="text-left bg-white p-5 rounded-xl border border-slate-200 hover:border-brand-blue/40 transition-colors"
        >
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 mb-3">
            <span>Quote Inquiries</span>
            <MessageSquare className="w-4 h-4 text-amber-600" />
          </div>
          <div className="flex items-baseline justify-between gap-2">
            <span className="font-mono tabular-nums text-3xl font-bold text-slate-900">
              {inquiries.length}
            </span>
            <span className="font-mono tabular-nums text-xs text-brand-blue font-semibold">
              {newInquiriesCount} new
            </span>
          </div>
          <div className="mt-2 text-xs text-slate-500">
            Click to reply via WhatsApp or Email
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
          <div className="flex items-baseline justify-between gap-2">
            <span className="font-mono tabular-nums text-3xl font-bold text-slate-900">
              {products.length}
            </span>
            <span className="font-mono tabular-nums text-xs text-slate-500 font-medium">
              {categories.length} categories
            </span>
          </div>
          <div className="mt-2 text-xs text-slate-500">
            <span className="font-mono tabular-nums">{activeProductsCount}</span> active on storefront
          </div>
        </button>
      </div>

      {/* Charts with 7-day / 30-day toggle */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6">
          <div className="flex items-center justify-between gap-3 border-b border-slate-100 pb-3 mb-5">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
              <TrendingUp className="w-4 h-4 text-emerald-600" />
              <span>Revenue (Last {rangeDays} Days)</span>
            </div>
            <div className="flex bg-slate-100 p-0.5 rounded-lg text-[11px] font-semibold">
              {([7, 30] as const).map((days) => (
                <button
                  key={days}
                  type="button"
                  onClick={() => setRangeDays(days)}
                  className={`px-2.5 py-1 rounded-md transition-colors ${
                    rangeDays === days
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {days}d
                </button>
              ))}
            </div>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -12, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#16A34A" stopOpacity={0.22} />
                    <stop offset="95%" stopColor="#16A34A" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                <XAxis
                  dataKey="date"
                  axisLine={false}
                  tickLine={false}
                  interval={rangeDays === 30 ? 4 : 0}
                  tick={{ fontSize: 11, fill: '#64748B' }}
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 11, fill: '#64748B' }}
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

        <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6">
          <div className="flex items-center justify-between gap-3 border-b border-slate-100 pb-3 mb-5">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
              <Activity className="w-4 h-4 text-brand-blue" />
              <span>Orders &amp; Inquiries (Last {rangeDays} Days)</span>
            </div>
            <div className="flex items-center gap-3 text-[11px] font-medium text-slate-600">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-xs bg-[#1f5fa8]" />
                Orders
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-xs bg-[#D97706]" />
                Inquiries
              </span>
            </div>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 10, right: 10, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                <XAxis
                  dataKey="date"
                  axisLine={false}
                  tickLine={false}
                  interval={rangeDays === 30 ? 4 : 0}
                  tick={{ fontSize: 11, fill: '#64748B' }}
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 11, fill: '#64748B' }}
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

      {/* Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-3">
            <h2 className="font-display text-sm font-semibold text-slate-900">Recent Orders</h2>
            <button
              type="button"
              onClick={() => setActiveTab('orders')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-brand-blue hover:underline"
            >
              <span>View All</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {orders.length === 0 ? (
            <div className="py-8 text-center">
              <p className="text-sm text-slate-500 mb-3">No orders recorded yet.</p>
              <button
                type="button"
                onClick={() => {
                  setIntent({ type: 'new-order' });
                  setActiveTab('orders');
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-brand-blue text-white text-xs font-semibold hover:bg-blue-700 transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Create First Order</span>
              </button>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {orders.slice(0, 5).map((order) => {
                const dateObj = toDateSafe(order.createdAt);
                return (
                  <button
                    key={order.id}
                    type="button"
                    onClick={() => {
                      setIntent({ type: 'focus-order', id: order.id });
                      setActiveTab('orders');
                    }}
                    className="w-full text-left py-3 px-2 -mx-2 rounded-lg hover:bg-slate-50 transition-colors flex items-center justify-between gap-4"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-slate-900 truncate">
                        {order.customerName}
                      </p>
                      <p className="text-xs text-slate-500 flex items-center gap-1.5 mt-0.5">
                        <Clock className="w-3 h-3 shrink-0" />
                        <span>{dateObj ? format(dateObj, 'MMM d, h:mm a') : 'Recent'}</span>
                        <span aria-hidden="true">·</span>
                        <span className="capitalize font-medium">{order.status}</span>
                      </p>
                    </div>
                    <span className="font-mono tabular-nums text-sm font-semibold text-slate-900 shrink-0">
                      ${(order.totalAmount || 0).toFixed(2)}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-3">
            <h2 className="font-display text-sm font-semibold text-slate-900">
              Recent Quote Inquiries
            </h2>
            <button
              type="button"
              onClick={() => setActiveTab('inquiries')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-brand-blue hover:underline"
            >
              <span>View All</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {inquiries.length === 0 ? (
            <div className="py-8 text-center">
              <p className="text-sm text-slate-500">
                Quote requests submitted from your website will appear here automatically.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {inquiries.slice(0, 5).map((inquiry) => {
                const isNew = inquiry.status === 'new' || !inquiry.status;
                const dateObj = toDateSafe(inquiry.createdAt);
                return (
                  <button
                    key={inquiry.id}
                    type="button"
                    onClick={() => {
                      setIntent({ type: 'focus-inquiry', id: inquiry.id });
                      setActiveTab('inquiries');
                    }}
                    className="w-full text-left py-3 px-2 -mx-2 rounded-lg hover:bg-slate-50 transition-colors flex items-center justify-between gap-4"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-medium text-slate-900 truncate">
                          {inquiry.name || 'Unnamed Buyer'}
                        </p>
                        {isNew && (
                          <span className="text-[11px] font-semibold text-brand-blue bg-blue-50 px-1.5 py-0.5 rounded">
                            New
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-500 truncate mt-0.5">
                        {inquiry.productName}
                      </p>
                    </div>
                    <span className="text-xs font-mono tabular-nums text-slate-500 shrink-0">
                      {dateObj ? format(dateObj, 'MMM d') : 'Recent'}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}