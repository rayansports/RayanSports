'use client';

import { useState, useEffect, useMemo } from 'react';
import {
  doc,
  setDoc,
  updateDoc,
  deleteDoc,
  serverTimestamp,
} from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { handleFirestoreError, OperationType, exportToCSV } from '@/app/admin/utils';
import {
  ShoppingCart,
  Eye,
  Trash2,
  Search,
  X,
  FileText,
  Download,
  Plus,
  MessageCircle,
  Copy,
  Printer,
  Check,
} from 'lucide-react';
import { format } from 'date-fns';
import { useAdminData } from './AdminDataProvider';
import { useAdminFeedback } from './AdminFeedback';
import TabSkeleton from './TabSkeleton';
import {
  type OrderItemLine,
  type OrderRecord,
  type OrderStatus,
  buildWhatsAppUrl,
  copyTextSafe,
  extractFriendlyError,
  toDateSafe,
} from './types';

const STATUS_OPTIONS: { value: 'all' | OrderStatus; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'pending', label: 'Pending' },
  { value: 'processing', label: 'Processing' },
  { value: 'shipped', label: 'Shipped' },
  { value: 'delivered', label: 'Delivered' },
  { value: 'cancelled', label: 'Cancelled' },
];

const EMPTY_LINE: OrderItemLine = { name: '', quantity: 10, price: 25 };

function generateOrderNumber(): string {
  return `RS-${Math.floor(1000 + Math.random() * 9000)}`;
}

export default function OrdersTab() {
  const {
    orders,
    loadingOrders,
    ordersError,
    intent,
    setIntent,
  } = useAdminData();
  const { success, error: showError, confirm } = useAdminFeedback();

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | OrderStatus>('all');
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);
  const [trackingDraft, setTrackingDraft] = useState('');
  const [savingOrder, setSavingOrder] = useState(false);

  // Create order modal state (supports multiple line items + inquiry prefill)
  const [isNewOrderOpen, setIsNewOrderOpen] = useState(false);
  const [sourceInquiryId, setSourceInquiryId] = useState<string | null>(null);
  const [newOrderForm, setNewOrderForm] = useState({
    orderNumber: '',
    customerName: '',
    customerEmail: '',
    customerPhone: '',
    shippingAddress: '',
  });
  const [lineItems, setLineItems] = useState<OrderItemLine[]>([{ ...EMPTY_LINE }]);

  const selectedOrder = useMemo(
    () => orders.find((o) => o.id === selectedOrderId) || null,
    [orders, selectedOrderId]
  );

  // Consume cross-tab intents (from Dashboard, Command Palette, or Inquiries Convert button)
  useEffect(() => {
    if (!intent) return;
    if (intent.type === 'new-order') {
      const draft = intent.draft;
      Promise.resolve().then(() => {
        setNewOrderForm({
          orderNumber: generateOrderNumber(),
          customerName: draft?.customerName || '',
          customerEmail: draft?.customerEmail || '',
          customerPhone: draft?.customerPhone || '',
          shippingAddress: draft?.shippingAddress || '',
        });
        setLineItems([
          {
            name: draft?.itemName || '',
            quantity: draft?.itemQuantity || 10,
            price: 25,
          },
        ]);
        setSourceInquiryId(draft?.sourceInquiryId || null);
        setIsNewOrderOpen(true);
        setIntent(null);
      });
    } else if (intent.type === 'focus-order') {
      const targetId = intent.id;
      const targetOrder = orders.find((o) => o.id === targetId);
      Promise.resolve().then(() => {
        setSelectedOrderId(targetId);
        setTrackingDraft(targetOrder?.trackingNumber || '');
        setStatusFilter('all');
        setIntent(null);
      });
    } else if (intent.type === 'filter-orders') {
      const nextStatus = intent.status;
      Promise.resolve().then(() => {
        setStatusFilter(nextStatus);
        setIntent(null);
      });
    }
  }, [intent, orders, setIntent]);

  // Escape closes create modal or detail panel
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (isNewOrderOpen) setIsNewOrderOpen(false);
        else if (selectedOrderId) setSelectedOrderId(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isNewOrderOpen, selectedOrderId]);

  const openNewOrderForm = () => {
    setNewOrderForm({
      orderNumber: generateOrderNumber(),
      customerName: '',
      customerEmail: '',
      customerPhone: '',
      shippingAddress: '',
    });
    setLineItems([{ ...EMPTY_LINE }]);
    setSourceInquiryId(null);
    setIsNewOrderOpen(true);
  };

  const selectOrder = (order: OrderRecord) => {
    setSelectedOrderId(order.id);
    setTrackingDraft(order.trackingNumber || '');
  };

  const orderTotalPreview = useMemo(
    () =>
      lineItems.reduce(
        (sum, line) => sum + Math.max(0, Number(line.quantity) || 0) * Math.max(0, Number(line.price) || 0),
        0
      ),
    [lineItems]
  );

  const createOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanItems = lineItems
      .map((line) => ({
        name: line.name.trim(),
        quantity: Math.max(1, Number(line.quantity) || 1),
        price: Math.max(0, Number(line.price) || 0),
      }))
      .filter((line) => line.name.length > 0);

    if (!cleanItems.length) {
      showError('Add at least one product line item with a name.');
      return;
    }

    setSavingOrder(true);
    try {
      const id = `ord-${Date.now()}`;
      const totalAmount = cleanItems.reduce((sum, i) => sum + i.quantity * i.price, 0);

      await setDoc(doc(db, 'orders', id), {
        orderNumber: newOrderForm.orderNumber.trim() || generateOrderNumber(),
        customerName: newOrderForm.customerName.trim(),
        customerEmail: newOrderForm.customerEmail.trim(),
        customerPhone: newOrderForm.customerPhone.trim(),
        shippingAddress: newOrderForm.shippingAddress.trim(),
        items: cleanItems,
        totalAmount,
        status: 'pending',
        createdAt: serverTimestamp(),
      });

      // Automatically mark linked inquiry as contacted when converting to an order
      if (sourceInquiryId) {
        try {
          await updateDoc(doc(db, 'inquiries', sourceInquiryId), { status: 'contacted' });
        } catch {
          // Non-fatal: order already saved
        }
      }

      setIsNewOrderOpen(false);
      setSourceInquiryId(null);
      setSelectedOrderId(id);
      setTrackingDraft('');
      success(`Order ${newOrderForm.orderNumber.trim()} created ($${totalAmount.toFixed(2)}).`);
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.CREATE, 'orders');
      } catch (wrapped) {
        showError(extractFriendlyError(wrapped, 'Could not create order.'));
      }
    } finally {
      setSavingOrder(false);
    }
  };

  const updateOrderFields = async (
    id: string,
    updates: Partial<Pick<OrderRecord, 'status' | 'trackingNumber'>>,
    message: string
  ) => {
    try {
      await updateDoc(doc(db, 'orders', id), {
        ...updates,
        updatedAt: serverTimestamp(),
      });
      success(message);
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.UPDATE, `orders/${id}`);
      } catch (wrapped) {
        showError(extractFriendlyError(wrapped, 'Unable to update order.'));
      }
    }
  };

  const handleDeleteOrder = async (order: OrderRecord) => {
    const ok = await confirm({
      title: 'Delete Order?',
      description: `Permanently delete order ${order.orderNumber || order.id} for "${order.customerName}"? This cannot be undone.`,
      confirmLabel: 'Delete Order',
      destructive: true,
    });
    if (!ok) return;

    try {
      if (selectedOrderId === order.id) setSelectedOrderId(null);
      await deleteDoc(doc(db, 'orders', order.id));
      success(`Order ${order.orderNumber} deleted.`);
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.DELETE, `orders/${order.id}`);
      } catch (wrapped) {
        showError(extractFriendlyError(wrapped, 'Unable to delete order.'));
      }
    }
  };

  const statusCounts = useMemo(() => {
    const map: Record<string, number> = {
      all: orders.length,
      pending: 0,
      processing: 0,
      shipped: 0,
      delivered: 0,
      cancelled: 0,
    };
    orders.forEach((o) => {
      if (map[o.status] !== undefined) map[o.status] += 1;
    });
    return map;
  }, [orders]);

  const filteredOrders = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return orders.filter((order) => {
      if (statusFilter !== 'all' && order.status !== statusFilter) return false;
      if (!q) return true;
      return (
        (order.orderNumber || '').toLowerCase().includes(q) ||
        (order.customerName || '').toLowerCase().includes(q) ||
        (order.customerEmail || '').toLowerCase().includes(q) ||
        (order.customerPhone || '').toLowerCase().includes(q) ||
        (order.trackingNumber || '').toLowerCase().includes(q) ||
        (order.items || []).some((item) => (item.name || '').toLowerCase().includes(q))
      );
    });
  }, [orders, statusFilter, searchQuery]);

  const getStatusBadgeStyle = (status: string) => {
    switch (status) {
      case 'pending':
        return 'bg-amber-50 text-amber-700';
      case 'processing':
        return 'bg-blue-50 text-brand-blue';
      case 'shipped':
        return 'bg-indigo-50 text-indigo-700';
      case 'delivered':
        return 'bg-emerald-50 text-emerald-700';
      case 'cancelled':
        return 'bg-red-50 text-red-700';
      default:
        return 'bg-slate-100 text-slate-600';
    }
  };

  const handleExport = () => {
    if (!filteredOrders.length) {
      showError('No orders match your current filter to export.');
      return;
    }
    const exportData = filteredOrders.map((o) => {
      const dateObj = toDateSafe(o.createdAt);
      return {
        OrderID: o.orderNumber || o.id,
        Customer: o.customerName,
        Email: o.customerEmail,
        Phone: o.customerPhone || '',
        Status: o.status,
        Tracking: o.trackingNumber || '',
        Items: (o.items || []).map((i) => `${i.quantity}x ${i.name}`).join('; '),
        Total: o.totalAmount,
        Date: dateObj ? format(dateObj, 'yyyy-MM-dd HH:mm:ss') : '',
      };
    });
    exportToCSV(exportData, `rayansports-orders-${format(new Date(), 'yyyy-MM-dd')}.csv`);
    success(`Exported ${exportData.length} orders to CSV.`);
  };

  if (loadingOrders) {
    return <TabSkeleton variant="table" />;
  }

  if (ordersError) {
    return (
      <div className="p-4 text-sm text-red-700 bg-red-50 border border-red-200 rounded-xl">
        <strong className="font-semibold block mb-1">Unable to Load Orders</strong>
        {ordersError}
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Header & Controls */}
      <div className="bg-white p-4 sm:p-5 rounded-xl border border-slate-200 space-y-4">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-3">
          <div>
            <h2 className="font-display text-lg font-bold text-slate-900">Order Management</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Track manufacturing purchase orders, tracking numbers, and delivery milestones
            </p>
          </div>

          <div className="flex flex-wrap gap-2 w-full md:w-auto">
            <button
              type="button"
              onClick={openNewOrderForm}
              className="px-4 py-2 bg-brand-blue text-white rounded-lg text-xs font-semibold hover:bg-blue-700 transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>New Order</span>
            </button>

            <button
              type="button"
              onClick={handleExport}
              className="px-3.5 py-2 bg-slate-900 text-white rounded-lg text-xs font-semibold hover:bg-slate-800 transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export CSV</span>
            </button>

            <div className="relative flex-1 sm:w-60">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
              <input
                type="text"
                placeholder="Search order #, buyer, tracking..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-7 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-brand-blue/30 focus:bg-white"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        </div>

        {/* One-click status filter pills */}
        <div className="flex flex-wrap gap-1.5 pt-1 border-t border-slate-100">
          {STATUS_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => setStatusFilter(opt.value)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors inline-flex items-center gap-1.5 ${
                statusFilter === opt.value
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              <span>{opt.label}</span>
              <span
                className={`font-mono tabular-nums text-[11px] ${
                  statusFilter === opt.value ? 'text-slate-300' : 'text-slate-500'
                }`}
              >
                {statusCounts[opt.value] ?? 0}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Create Order Form */}
      {isNewOrderOpen && (
        <form
          onSubmit={createOrder}
          className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-5"
        >
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <h3 className="font-display text-base font-bold text-slate-900">
                Create B2B Production Order
              </h3>
              {sourceInquiryId && (
                <p className="text-xs text-brand-blue mt-0.5">
                  Pre-filled from quote inquiry — saving will automatically mark the inquiry contacted.
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={() => setIsNewOrderOpen(false)}
              aria-label="Close form"
              className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-100"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Order Number *
              </label>
              <input
                required
                type="text"
                maxLength={100}
                value={newOrderForm.orderNumber}
                onChange={(e) =>
                  setNewOrderForm({ ...newOrderForm, orderNumber: e.target.value })
                }
                className="w-full border border-slate-300 rounded-lg p-2.5 text-sm font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Customer Name *
              </label>
              <input
                required
                type="text"
                maxLength={120}
                value={newOrderForm.customerName}
                onChange={(e) =>
                  setNewOrderForm({ ...newOrderForm, customerName: e.target.value })
                }
                className="w-full border border-slate-300 rounded-lg p-2.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Customer Email *
              </label>
              <input
                required
                type="email"
                maxLength={150}
                value={newOrderForm.customerEmail}
                onChange={(e) =>
                  setNewOrderForm({ ...newOrderForm, customerEmail: e.target.value })
                }
                className="w-full border border-slate-300 rounded-lg p-2.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Phone / WhatsApp
              </label>
              <input
                type="text"
                maxLength={50}
                value={newOrderForm.customerPhone}
                onChange={(e) =>
                  setNewOrderForm({ ...newOrderForm, customerPhone: e.target.value })
                }
                className="w-full border border-slate-300 rounded-lg p-2.5 text-sm font-mono"
              />
            </div>
            <div className="md:col-span-2 lg:col-span-4">
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Shipping Destination
              </label>
              <input
                type="text"
                maxLength={500}
                value={newOrderForm.shippingAddress}
                onChange={(e) =>
                  setNewOrderForm({ ...newOrderForm, shippingAddress: e.target.value })
                }
                placeholder="Street, City, Country"
                className="w-full border border-slate-300 rounded-lg p-2.5 text-sm"
              />
            </div>
          </div>

          {/* Multi-item line items */}
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-700">Order Line Items</span>
              <button
                type="button"
                onClick={() => setLineItems((prev) => [...prev, { ...EMPTY_LINE }])}
                className="inline-flex items-center gap-1 text-xs font-semibold text-brand-blue hover:underline"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Item</span>
              </button>
            </div>

            {lineItems.map((line, idx) => (
              <div key={idx} className="grid grid-cols-12 gap-2.5 items-end">
                <div className="col-span-12 sm:col-span-6">
                  {idx === 0 && (
                    <label className="block text-[11px] font-medium text-slate-500 mb-1">
                      Product Name *
                    </label>
                  )}
                  <input
                    required
                    type="text"
                    maxLength={120}
                    value={line.name}
                    placeholder="e.g., Custom Sublimated Soccer Kits"
                    onChange={(e) =>
                      setLineItems((prev) =>
                        prev.map((item, i) => (i === idx ? { ...item, name: e.target.value } : item))
                      )
                    }
                    className="w-full bg-white border border-slate-300 rounded-lg p-2 text-sm"
                  />
                </div>
                <div className="col-span-5 sm:col-span-2">
                  {idx === 0 && (
                    <label className="block text-[11px] font-medium text-slate-500 mb-1">
                      Qty *
                    </label>
                  )}
                  <input
                    required
                    type="number"
                    min={1}
                    value={line.quantity}
                    onChange={(e) =>
                      setLineItems((prev) =>
                        prev.map((item, i) =>
                          i === idx ? { ...item, quantity: Number(e.target.value) } : item
                        )
                      )
                    }
                    className="w-full bg-white border border-slate-300 rounded-lg p-2 text-sm font-mono tabular-nums"
                  />
                </div>
                <div className="col-span-5 sm:col-span-3">
                  {idx === 0 && (
                    <label className="block text-[11px] font-medium text-slate-500 mb-1">
                      Unit Price ($) *
                    </label>
                  )}
                  <input
                    required
                    type="number"
                    min={0}
                    step="0.01"
                    value={line.price}
                    onChange={(e) =>
                      setLineItems((prev) =>
                        prev.map((item, i) =>
                          i === idx ? { ...item, price: Number(e.target.value) } : item
                        )
                      )
                    }
                    className="w-full bg-white border border-slate-300 rounded-lg p-2 text-sm font-mono tabular-nums"
                  />
                </div>
                <div className="col-span-2 sm:col-span-1 flex justify-end">
                  {lineItems.length > 1 && (
                    <button
                      type="button"
                      onClick={() => setLineItems((prev) => prev.filter((_, i) => i !== idx))}
                      aria-label="Remove item"
                      className="p-2 text-red-500 hover:bg-red-50 rounded-lg"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            ))}

            <div className="pt-2 border-t border-slate-200 flex items-center justify-between text-sm">
              <span className="text-slate-600 font-medium">Estimated Total</span>
              <span className="font-mono tabular-nums font-bold text-slate-900">
                ${orderTotalPreview.toFixed(2)}
              </span>
            </div>
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setIsNewOrderOpen(false)}
              className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={savingOrder}
              className="px-5 py-2 bg-brand-blue text-white text-xs font-semibold rounded-lg hover:bg-blue-700 disabled:opacity-60 inline-flex items-center gap-1.5"
            >
              <Check className="w-3.5 h-3.5" />
              <span>{savingOrder ? 'Saving...' : 'Create Order'}</span>
            </button>
          </div>
        </form>
      )}

      {/* KPI Strip */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-xl border border-slate-200">
          <div className="text-xs text-slate-500">Total Orders</div>
          <div className="font-mono tabular-nums text-2xl font-bold text-slate-900 mt-1">
            {orders.length}
          </div>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-200">
          <div className="text-xs text-slate-500">Pending</div>
          <div className="font-mono tabular-nums text-2xl font-bold text-amber-600 mt-1">
            {statusCounts.pending}
          </div>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-200">
          <div className="text-xs text-slate-500">Delivered</div>
          <div className="font-mono tabular-nums text-2xl font-bold text-emerald-600 mt-1">
            {statusCounts.delivered}
          </div>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-200">
          <div className="text-xs text-slate-500">Total Revenue</div>
          <div className="font-mono tabular-nums text-2xl font-bold text-slate-900 mt-1">
            ${orders.reduce((acc, o) => acc + (o.totalAmount || 0), 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </div>
        </div>
      </div>

      {/* Main Split View */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className={selectedOrder ? 'xl:col-span-2' : 'xl:col-span-3'}>
          {filteredOrders.length === 0 ? (
            <div className="bg-white p-12 text-center rounded-xl border border-slate-200 flex flex-col items-center">
              <ShoppingCart className="w-8 h-8 text-slate-300 mb-3" />
              <h3 className="text-sm font-semibold text-slate-900">No Orders Found</h3>
              <p className="text-xs text-slate-500 mt-1">
                {searchQuery || statusFilter !== 'all'
                  ? 'Try clearing your search or status filter.'
                  : 'Create a B2B order above or convert any quote inquiry directly.'}
              </p>
              {!(searchQuery || statusFilter !== 'all') && (
                <button
                  type="button"
                  onClick={openNewOrderForm}
                  className="mt-4 px-4 py-2 bg-brand-blue text-white rounded-lg text-xs font-semibold hover:bg-blue-700 inline-flex items-center gap-1.5"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Create First Order</span>
                </button>
              )}
            </div>
          ) : (
            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                      <th className="p-4">Order ID</th>
                      <th className="p-4">Customer</th>
                      <th className="p-4">Date</th>
                      <th className="p-4">Status</th>
                      <th className="p-4 text-right">Total</th>
                      <th className="p-4 text-center">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredOrders.map((order) => {
                      const dateObj = toDateSafe(order.createdAt);
                      return (
                        <tr
                          key={order.id}
                          className={`hover:bg-slate-50 transition-colors cursor-pointer ${
                            selectedOrder?.id === order.id ? 'bg-blue-50/50' : ''
                          }`}
                          onClick={() => selectOrder(order)}
                        >
                          <td className="p-4 font-mono tabular-nums font-semibold text-slate-900 whitespace-nowrap">
                            {order.orderNumber || order.id.substring(0, 8).toUpperCase()}
                          </td>
                          <td className="p-4">
                            <div className="font-medium text-slate-900">{order.customerName}</div>
                            <div className="text-xs text-slate-500">{order.customerEmail}</div>
                          </td>
                          <td className="p-4 font-mono tabular-nums text-xs text-slate-600 whitespace-nowrap">
                            {dateObj ? format(dateObj, 'MMM d, yyyy') : 'Recent'}
                          </td>
                          <td className="p-4 whitespace-nowrap">
                            <span
                              className={`inline-flex px-2 py-0.5 rounded text-[11px] font-semibold capitalize ${getStatusBadgeStyle(
                                order.status
                              )}`}
                            >
                              {order.status}
                            </span>
                          </td>
                          <td className="p-4 text-right font-mono tabular-nums font-semibold text-slate-900 whitespace-nowrap">
                            ${(order.totalAmount || 0).toFixed(2)}
                          </td>
                          <td
                            className="p-4 text-center"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <div className="flex items-center justify-center gap-1">
                              <button
                                type="button"
                                onClick={() => selectOrder(order)}
                                className="p-1.5 text-brand-blue hover:bg-blue-50 rounded-lg"
                                title="View Details"
                              >
                                <Eye className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteOrder(order)}
                                className="p-1.5 text-red-500 hover:bg-red-50 rounded-lg"
                                title="Delete Order"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>

        {/* Detail Drawer / Panel */}
        {selectedOrder && (
          <div className="xl:col-span-1 bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col print-target print:border-none">
            <div className="p-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between print:hidden">
              <h3 className="font-display font-semibold text-sm text-slate-900 flex items-center gap-2">
                <FileText className="w-4 h-4 text-brand-blue" />
                <span>Order Details</span>
              </h3>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="px-2.5 py-1.5 bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 rounded-lg text-xs font-semibold inline-flex items-center gap-1"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Print</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedOrderId(null)}
                  aria-label="Close details"
                  className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="p-5 space-y-5 overflow-y-auto">
              <div className="hidden print:block pb-4 border-b border-slate-200 text-center">
                <h1 className="text-xl font-bold text-slate-900">RayanSports</h1>
                <p className="text-xs text-slate-500">B2B Production Order Receipt</p>
              </div>

              <div className="flex justify-between items-start text-sm">
                <div>
                  <p className="text-xs text-slate-500">Order Number</p>
                  <div className="flex items-center gap-1.5">
                    <p className="font-mono tabular-nums font-bold text-slate-900">
                      {selectedOrder.orderNumber}
                    </p>
                    <button
                      type="button"
                      onClick={async () => {
                        const ok = await copyTextSafe(selectedOrder.orderNumber);
                        if (ok) success('Order number copied.');
                      }}
                      className="print:hidden text-slate-400 hover:text-brand-blue"
                      title="Copy order number"
                    >
                      <Copy className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-xs text-slate-500">Date</p>
                  <p className="font-mono tabular-nums text-xs text-slate-700">
                    {toDateSafe(selectedOrder.createdAt)
                      ? format(toDateSafe(selectedOrder.createdAt)!, 'MMM d, yyyy')
                      : 'Recent'}
                  </p>
                </div>
              </div>

              <div className="print:hidden">
                <p className="text-xs font-medium text-slate-600 mb-2">Update Status</p>
                <div className="grid grid-cols-3 gap-1.5">
                  {(['pending', 'processing', 'shipped', 'delivered', 'cancelled'] as const).map(
                    (s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() =>
                          updateOrderFields(
                            selectedOrder.id,
                            { status: s },
                            `Order ${selectedOrder.orderNumber} marked ${s}.`
                          )
                        }
                        className={`py-1.5 px-2 rounded-lg text-xs font-medium capitalize border transition-colors ${
                          selectedOrder.status === s
                            ? 'border-brand-blue bg-brand-blue text-white'
                            : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
                        }`}
                      >
                        {s}
                      </button>
                    )
                  )}
                </div>
              </div>

              <div className="print:hidden">
                <label className="block text-xs font-medium text-slate-600 mb-1.5">
                  Courier / Tracking Number
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={trackingDraft}
                    onChange={(e) => setTrackingDraft(e.target.value)}
                    placeholder="DHL / FedEx AWB..."
                    className="flex-1 border border-slate-300 rounded-lg px-3 py-1.5 text-xs font-mono"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      updateOrderFields(
                        selectedOrder.id,
                        {
                          status: selectedOrder.status,
                          trackingNumber: trackingDraft.trim(),
                        },
                        'Tracking number saved.'
                      )
                    }
                    className="px-3 py-1.5 bg-slate-900 text-white text-xs font-semibold rounded-lg hover:bg-brand-blue transition-colors"
                  >
                    Save
                  </button>
                </div>
              </div>

              <div className="bg-slate-50 p-4 rounded-lg border border-slate-200 text-sm space-y-1.5">
                <div className="font-semibold text-slate-900">{selectedOrder.customerName}</div>
                <div className="text-xs text-brand-blue">{selectedOrder.customerEmail}</div>
                {selectedOrder.customerPhone && (
                  <div className="font-mono tabular-nums text-xs text-slate-600">
                    {selectedOrder.customerPhone}
                  </div>
                )}
                {selectedOrder.shippingAddress && (
                  <p className="text-xs text-slate-600 pt-1">{selectedOrder.shippingAddress}</p>
                )}

                {selectedOrder.customerPhone && (
                  <a
                    href={buildWhatsAppUrl(
                      selectedOrder.customerPhone,
                      `Hello ${selectedOrder.customerName}, update on your RayanSports order ${selectedOrder.orderNumber}: Status is now "${selectedOrder.status}".${
                        selectedOrder.trackingNumber
                          ? ` Tracking #: ${selectedOrder.trackingNumber}`
                          : ''
                      }`
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="print:hidden mt-2 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-600 hover:text-white text-xs font-semibold transition-colors"
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    <span>Send Status on WhatsApp</span>
                  </a>
                )}
              </div>

              <div className="space-y-2">
                <p className="text-xs font-medium text-slate-600">Line Items</p>
                {(selectedOrder.items || []).map((item, idx) => (
                  <div
                    key={idx}
                    className="flex justify-between items-center text-sm p-3 border border-slate-100 rounded-lg"
                  >
                    <span className="min-w-0 pr-2">
                      <span className="font-mono tabular-nums text-xs text-slate-500 mr-2">
                        {item.quantity}x
                      </span>
                      {item.name}
                    </span>
                    <span className="font-mono tabular-nums font-semibold shrink-0">
                      ${((item.price || 0) * (item.quantity || 1)).toFixed(2)}
                    </span>
                  </div>
                ))}
                <div className="pt-3 border-t border-slate-200 flex justify-between items-center font-semibold">
                  <span className="text-sm text-slate-700">Total Amount</span>
                  <span className="font-mono tabular-nums text-lg text-brand-blue">
                    ${(selectedOrder.totalAmount || 0).toFixed(2)}
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
