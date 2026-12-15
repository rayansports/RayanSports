'use client';

import { useState, useEffect, useRef } from 'react';
import {
  collection,
  query,
  onSnapshot,
  doc,
  setDoc,
  updateDoc,
  deleteDoc,
  orderBy,
  serverTimestamp,
  limit,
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
  ChevronDown,
  Download,
  Plus,
} from 'lucide-react';
import { format } from 'date-fns';

interface OrderItemLine {
  name: string;
  quantity: number;
  price: number;
}

interface OrderRecord {
  id: string;
  orderNumber: string;
  customerName: string;
  customerEmail: string;
  customerPhone?: string;
  shippingAddress?: string;
  trackingNumber?: string;
  items: OrderItemLine[];
  totalAmount: number;
  status: 'pending' | 'processing' | 'shipped' | 'delivered' | 'cancelled';
  createdAt?: { toDate?: () => Date };
}

export default function OrdersTab() {
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const [selectedOrder, setSelectedOrder] = useState<OrderRecord | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [trackingDraft, setTrackingDraft] = useState('');

  // Create order modal state
  const [isNewOrderOpen, setIsNewOrderOpen] = useState(false);
  const [newOrderForm, setNewOrderForm] = useState({
    orderNumber: '',
    customerName: '',
    customerEmail: '',
    customerPhone: '',
    shippingAddress: '',
    itemName: '',
    itemQuantity: 10,
    itemPrice: 25,
  });

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setDropdownOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    if (!db) return;
    const q = query(collection(db, 'orders'), orderBy('createdAt', 'desc'), limit(100));
    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        setOrders(
          snapshot.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<OrderRecord, 'id'>),
          }))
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

    return () => unsubscribe();
  }, []);

  const selectOrder = (order: OrderRecord) => {
    setSelectedOrder(order);
    setTrackingDraft(order.trackingNumber || '');
    setConfirmDeleteId(null);
  };

  const createOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const id = `ord-${Date.now()}`;
      const qty = Math.max(1, Number(newOrderForm.itemQuantity) || 1);
      const unitPrice = Math.max(0, Number(newOrderForm.itemPrice) || 0);
      const totalAmount = qty * unitPrice;

      await setDoc(doc(db, 'orders', id), {
        orderNumber: newOrderForm.orderNumber.trim(),
        customerName: newOrderForm.customerName.trim(),
        customerEmail: newOrderForm.customerEmail.trim(),
        customerPhone: newOrderForm.customerPhone.trim(),
        shippingAddress: newOrderForm.shippingAddress.trim(),
        items: [{ name: newOrderForm.itemName.trim(), quantity: qty, price: unitPrice }],
        totalAmount,
        status: 'pending',
        createdAt: serverTimestamp(),
      });

      setIsNewOrderOpen(false);
      setNewOrderForm({
        orderNumber: `RS-${Math.floor(1000 + Math.random() * 9000)}`,
        customerName: '',
        customerEmail: '',
        customerPhone: '',
        shippingAddress: '',
        itemName: '',
        itemQuantity: 10,
        itemPrice: 25,
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'orders');
    }
  };

  const updateOrderFields = async (
    id: string,
    updates: Partial<Pick<OrderRecord, 'status' | 'trackingNumber'>>
  ) => {
    try {
      await updateDoc(doc(db, 'orders', id), {
        ...updates,
        updatedAt: serverTimestamp(),
      });
      if (selectedOrder && selectedOrder.id === id) {
        setSelectedOrder({ ...selectedOrder, ...updates });
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `orders/${id}`);
    }
  };

  const deleteOrder = async (id: string) => {
    try {
      if (selectedOrder && selectedOrder.id === id) setSelectedOrder(null);
      await deleteDoc(doc(db, 'orders', id));
      setConfirmDeleteId(null);
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `orders/${id}`);
    }
  };

  const filteredOrders = orders.filter((order) => {
    if (statusFilter !== 'all' && order.status !== statusFilter) return false;
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      return (
        (order.orderNumber || '').toLowerCase().includes(q) ||
        (order.customerName || '').toLowerCase().includes(q) ||
        (order.customerEmail || '').toLowerCase().includes(q)
      );
    }
    return true;
  });

  const getStatusLabelStyle = (status: string) => {
    switch (status) {
      case 'pending':
        return 'text-amber-700';
      case 'processing':
        return 'text-brand-blue';
      case 'shipped':
        return 'text-indigo-700';
      case 'delivered':
        return 'text-emerald-700';
      case 'cancelled':
        return 'text-red-600';
      default:
        return 'text-slate-600';
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-white p-5 rounded-xl border border-slate-200">
        <div>
          <h2 className="font-display text-lg font-bold text-slate-900">Order Management</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Track manufacturing purchase orders and dispatch milestones
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5 w-full md:w-auto">
          <button
            type="button"
            onClick={() => {
              setNewOrderForm((prev) => ({
                ...prev,
                orderNumber: `RS-${Math.floor(1000 + Math.random() * 9000)}`,
              }));
              setIsNewOrderOpen(true);
            }}
            className="px-4 py-2 bg-brand-blue text-white rounded-lg text-xs font-semibold hover:bg-blue-700 transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>New Order</span>
          </button>

          <button
            type="button"
            onClick={() => {
              const exportData = filteredOrders.map((o) => ({
                OrderID: o.orderNumber || o.id,
                Customer: o.customerName,
                Email: o.customerEmail,
                Phone: o.customerPhone || '',
                Status: o.status,
                Tracking: o.trackingNumber || '',
                Total: o.totalAmount,
                Date: o.createdAt?.toDate
                  ? format(o.createdAt.toDate(), 'yyyy-MM-dd HH:mm:ss')
                  : '',
              }));
              exportToCSV(exportData, `orders-${format(new Date(), 'yyyy-MM-dd')}.csv`);
            }}
            className="px-4 py-2 bg-slate-900 text-white rounded-lg text-xs font-semibold hover:bg-slate-800 transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export CSV</span>
          </button>

          <div className="relative flex-1 sm:w-56">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
            <input
              type="text"
              placeholder="Search orders..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-brand-blue/30 focus:bg-white"
            />
          </div>

          <div className="relative" ref={dropdownRef}>
            <button
              type="button"
              onClick={() => setDropdownOpen(!dropdownOpen)}
              className="min-w-[130px] px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-semibold text-slate-700 capitalize flex items-center justify-between"
            >
              <span>{statusFilter === 'all' ? 'All Orders' : statusFilter}</span>
              <ChevronDown className="w-3.5 h-3.5 text-slate-400 ml-2" />
            </button>
            {dropdownOpen && (
              <div className="absolute right-0 mt-1.5 w-44 bg-white border border-slate-200 rounded-xl shadow-lg z-20 py-1.5">
                {[
                  { value: 'all', label: 'All Orders' },
                  { value: 'pending', label: 'Pending' },
                  { value: 'processing', label: 'Processing' },
                  { value: 'shipped', label: 'Shipped' },
                  { value: 'delivered', label: 'Delivered' },
                  { value: 'cancelled', label: 'Cancelled' },
                ].map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => {
                      setStatusFilter(opt.value);
                      setDropdownOpen(false);
                    }}
                    className={`block w-full text-left px-3.5 py-2 text-xs font-medium ${
                      statusFilter === opt.value
                        ? 'bg-blue-50 text-brand-blue font-semibold'
                        : 'text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {isNewOrderOpen && (
        <form
          onSubmit={createOrder}
          className="bg-white border border-slate-200 rounded-xl p-6 space-y-4"
        >
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h3 className="font-display text-base font-bold text-slate-900">
              Create B2B Production Order
            </h3>
            <button
              type="button"
              onClick={() => setIsNewOrderOpen(false)}
              className="p-1 text-slate-400 hover:text-slate-700"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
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
                className="w-full border border-slate-300 rounded-lg p-2.5 text-sm"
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
                className="w-full border border-slate-300 rounded-lg p-2.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Product Line *
              </label>
              <input
                required
                type="text"
                maxLength={120}
                value={newOrderForm.itemName}
                onChange={(e) =>
                  setNewOrderForm({ ...newOrderForm, itemName: e.target.value })
                }
                placeholder="e.g., Basketball Uniforms"
                className="w-full border border-slate-300 rounded-lg p-2.5 text-sm"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Qty *</label>
                <input
                  required
                  type="number"
                  min={1}
                  value={newOrderForm.itemQuantity}
                  onChange={(e) =>
                    setNewOrderForm({
                      ...newOrderForm,
                      itemQuantity: Number(e.target.value),
                    })
                  }
                  className="w-full border border-slate-300 rounded-lg p-2.5 text-sm font-mono tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Unit ($) *
                </label>
                <input
                  required
                  type="number"
                  min={0}
                  step="0.01"
                  value={newOrderForm.itemPrice}
                  onChange={(e) =>
                    setNewOrderForm({
                      ...newOrderForm,
                      itemPrice: Number(e.target.value),
                    })
                  }
                  className="w-full border border-slate-300 rounded-lg p-2.5 text-sm font-mono tabular-nums"
                />
              </div>
            </div>
            <div className="md:col-span-3">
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
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setIsNewOrderOpen(false)}
              className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 bg-brand-blue text-white text-xs font-semibold rounded-lg hover:bg-blue-700"
            >
              Create Order
            </button>
          </div>
        </form>
      )}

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
            {orders.filter((o) => o.status === 'pending').length}
          </div>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-200">
          <div className="text-xs text-slate-500">Delivered</div>
          <div className="font-mono tabular-nums text-2xl font-bold text-emerald-600 mt-1">
            {orders.filter((o) => o.status === 'delivered').length}
          </div>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-200">
          <div className="text-xs text-slate-500">Total Revenue</div>
          <div className="font-mono tabular-nums text-2xl font-bold text-slate-900 mt-1">
            ${orders.reduce((acc, o) => acc + (o.totalAmount || 0), 0).toFixed(2)}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className={selectedOrder ? 'xl:col-span-2' : 'xl:col-span-3'}>
          {loading ? (
            <div className="bg-white p-12 text-center rounded-xl border border-slate-200 text-sm text-slate-500">
              Loading orders...
            </div>
          ) : filteredOrders.length === 0 ? (
            <div className="bg-white p-12 text-center rounded-xl border border-slate-200 flex flex-col items-center">
              <ShoppingCart className="w-8 h-8 text-slate-300 mb-3" />
              <h3 className="text-sm font-semibold text-slate-900">No Orders Found</h3>
              <p className="text-xs text-slate-500 mt-1">
                Create a B2B order above or adjust your active filters.
              </p>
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
                    {filteredOrders.map((order) => (
                      <tr
                        key={order.id}
                        className={`hover:bg-slate-50 transition-colors cursor-pointer ${
                          selectedOrder?.id === order.id ? 'bg-blue-50/40' : ''
                        }`}
                        onClick={() => selectOrder(order)}
                      >
                        <td className="p-4 font-mono tabular-nums font-semibold text-slate-900">
                          {order.orderNumber || order.id.substring(0, 8).toUpperCase()}
                        </td>
                        <td className="p-4">
                          <div className="font-medium text-slate-900">{order.customerName}</div>
                          <div className="text-xs text-slate-500">{order.customerEmail}</div>
                        </td>
                        <td className="p-4 font-mono tabular-nums text-xs text-slate-600 whitespace-nowrap">
                          {order.createdAt?.toDate?.()?.toLocaleDateString() || 'Recent'}
                        </td>
                        <td className="p-4">
                          <span
                            className={`text-xs font-semibold capitalize ${getStatusLabelStyle(
                              order.status
                            )}`}
                          >
                            {order.status}
                          </span>
                        </td>
                        <td className="p-4 text-right font-mono tabular-nums font-semibold text-slate-900">
                          ${(order.totalAmount || 0).toFixed(2)}
                        </td>
                        <td
                          className="p-4 text-center"
                          onClick={(e) => e.stopPropagation()}
                        >
                          {confirmDeleteId === order.id ? (
                            <div className="flex items-center justify-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => deleteOrder(order.id)}
                                className="px-2 py-1 bg-red-600 text-white rounded text-xs font-semibold"
                              >
                                Delete
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(null)}
                                className="px-2 py-1 bg-slate-100 text-slate-600 rounded text-xs font-semibold"
                              >
                                Cancel
                              </button>
                            </div>
                          ) : (
                            <div className="flex items-center justify-center gap-1.5">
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
                                onClick={() => setConfirmDeleteId(order.id)}
                                className="p-1.5 text-red-500 hover:bg-red-50 rounded-lg"
                                title="Delete Order"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>

        {selectedOrder && (
          <div className="xl:col-span-1 bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col print-target print:border-none">
            <div className="p-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between print:hidden">
              <h3 className="font-display font-semibold text-sm text-slate-900 flex items-center gap-2">
                <FileText className="w-4 h-4 text-brand-blue" />
                <span>Order Details</span>
              </h3>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="px-3 py-1.5 bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 rounded-lg text-xs font-semibold"
                >
                  Print
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedOrder(null)}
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
                  <p className="font-mono tabular-nums font-bold text-slate-900">
                    {selectedOrder.orderNumber}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-xs text-slate-500">Date</p>
                  <p className="font-mono tabular-nums text-xs text-slate-700">
                    {selectedOrder.createdAt?.toDate?.()?.toLocaleDateString() || 'Recent'}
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
                        onClick={() => updateOrderFields(selectedOrder.id, { status: s })}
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
                      updateOrderFields(selectedOrder.id, {
                        status: selectedOrder.status,
                        trackingNumber: trackingDraft.trim(),
                      })
                    }
                    className="px-3 py-1.5 bg-slate-900 text-white text-xs font-semibold rounded-lg hover:bg-brand-blue"
                  >
                    Save
                  </button>
                </div>
              </div>

              <div className="bg-slate-50 p-4 rounded-lg border border-slate-200 text-sm space-y-2">
                <div className="font-semibold text-slate-900">{selectedOrder.customerName}</div>
                <div className="text-xs text-brand-blue">{selectedOrder.customerEmail}</div>
                {selectedOrder.shippingAddress && (
                  <p className="text-xs text-slate-600">{selectedOrder.shippingAddress}</p>
                )}
              </div>

              <div className="space-y-2">
                <p className="text-xs font-medium text-slate-600">Line Items</p>
                {(selectedOrder.items || []).map((item, idx) => (
                  <div
                    key={idx}
                    className="flex justify-between items-center text-sm p-3 border border-slate-100 rounded-lg"
                  >
                    <span>
                      <span className="font-mono tabular-nums text-xs text-slate-500 mr-2">
                        {item.quantity}x
                      </span>
                      {item.name}
                    </span>
                    <span className="font-mono tabular-nums font-semibold">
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
