'use client';

import { useState, useMemo, useEffect } from 'react';
import { doc, updateDoc, deleteDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { handleFirestoreError, OperationType, exportToCSV } from '@/app/admin/utils';
import {
  Search,
  Download,
  MessageCircle,
  Mail,
  Check,
  RotateCcw,
  Trash2,
  Copy,
  ShoppingCart,
  ArrowUpDown,
  X,
} from 'lucide-react';
import { format } from 'date-fns';
import { useAdminData } from './AdminDataProvider';
import { useAdminFeedback } from './AdminFeedback';
import TabSkeleton from './TabSkeleton';
import {
  type InquiryRecord,
  type InquiryStatus,
  buildWhatsAppUrl,
  copyTextSafe,
  extractFriendlyError,
  toDateSafe,
} from './types';

interface InquiriesTabProps {
  setActiveTab?: (tab: string) => void;
}

export default function InquiriesTab({ setActiveTab }: InquiriesTabProps) {
  const {
    inquiries,
    loadingInquiries,
    inquiriesError,
    intent,
    setIntent,
  } = useAdminData();
  const { success, error: showError, confirm } = useAdminFeedback();

  const [filter, setFilter] = useState<'all' | InquiryStatus>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [sortOrder, setSortOrder] = useState<'newest' | 'oldest'>('newest');
  const [focusedId, setFocusedId] = useState<string | null>(null);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  // Consume cross-tab intents safely on microtask (React 19 lint compliant)
  useEffect(() => {
    if (!intent) return;
    if (intent.type === 'filter-inquiries') {
      const nextStatus = intent.status;
      Promise.resolve().then(() => {
        setFilter(nextStatus);
        setIntent(null);
      });
    } else if (intent.type === 'focus-inquiry') {
      const targetId = intent.id;
      Promise.resolve().then(() => {
        setFocusedId(targetId);
        setFilter('all');
        setIntent(null);
      });
    }
  }, [intent, setIntent]);

  const counts = useMemo(() => {
    const newCount = inquiries.filter((i) => !i.status || i.status === 'new').length;
    const contactedCount = inquiries.filter((i) => i.status === 'contacted').length;
    return { all: inquiries.length, new: newCount, contacted: contactedCount };
  }, [inquiries]);

  const filteredInquiries = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    const list = inquiries.filter((inquiry) => {
      const status = inquiry.status || 'new';
      if (filter !== 'all' && status !== filter) return false;
      if (!q) return true;
      return (
        (inquiry.name || '').toLowerCase().includes(q) ||
        (inquiry.email || '').toLowerCase().includes(q) ||
        (inquiry.phone || '').toLowerCase().includes(q) ||
        (inquiry.country || '').toLowerCase().includes(q) ||
        (inquiry.productName || '').toLowerCase().includes(q) ||
        (inquiry.message || '').toLowerCase().includes(q)
      );
    });

    if (sortOrder === 'oldest') {
      return [...list].reverse();
    }
    return list;
  }, [inquiries, filter, searchTerm, sortOrder]);

  const toggleStatus = async (inquiry: InquiryRecord) => {
    const nextStatus: InquiryStatus =
      !inquiry.status || inquiry.status === 'new' ? 'contacted' : 'new';
    setUpdatingId(inquiry.id);
    try {
      await updateDoc(doc(db, 'inquiries', inquiry.id), { status: nextStatus });
      success(
        nextStatus === 'contacted'
          ? `Marked ${inquiry.name || 'inquiry'} as contacted.`
          : `Reopened ${inquiry.name || 'inquiry'} as new.`
      );
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.UPDATE, `inquiries/${inquiry.id}`);
      } catch (wrapped) {
        showError(extractFriendlyError(wrapped, 'Unable to update inquiry status.'));
      }
    } finally {
      setUpdatingId(null);
    }
  };

  const handleDelete = async (inquiry: InquiryRecord) => {
    const ok = await confirm({
      title: 'Delete Quote Inquiry?',
      description: `Permanently remove the quote request from "${inquiry.name || 'this buyer'}" for "${inquiry.productName || 'product'}"? This cannot be undone.`,
      confirmLabel: 'Delete Inquiry',
      destructive: true,
    });
    if (!ok) return;

    try {
      await deleteDoc(doc(db, 'inquiries', inquiry.id));
      if (focusedId === inquiry.id) setFocusedId(null);
      success('Quote inquiry deleted.');
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.DELETE, `inquiries/${inquiry.id}`);
      } catch (wrapped) {
        showError(extractFriendlyError(wrapped, 'Unable to delete inquiry.'));
      }
    }
  };

  const handleCopy = async (text: string, label: string) => {
    const ok = await copyTextSafe(text);
    if (ok) success(`${label} copied to clipboard.`);
    else showError('Clipboard access blocked. Please copy manually.');
  };

  const handleConvertToOrder = (inquiry: InquiryRecord) => {
    const parsedQty = parseInt((inquiry.quantity || '').replace(/[^0-9]/g, ''), 10);
    setIntent({
      type: 'new-order',
      draft: {
        customerName: inquiry.name || '',
        customerEmail: inquiry.email || '',
        customerPhone: inquiry.phone || '',
        shippingAddress: inquiry.country || '',
        itemName: inquiry.productName || '',
        itemQuantity: Number.isFinite(parsedQty) && parsedQty > 0 ? parsedQty : 10,
        sourceInquiryId: inquiry.id,
      },
    });
    if (setActiveTab) setActiveTab('orders');
  };

  const handleExport = () => {
    if (!filteredInquiries.length) {
      showError('No inquiries match your current filter to export.');
      return;
    }
    const exportData = filteredInquiries.map((i) => {
      const dateObj = toDateSafe(i.createdAt);
      return {
        ID: i.id,
        Name: i.name || '',
        Email: i.email || '',
        Phone: i.phone || '',
        Country: i.country || '',
        ProductName: i.productName || '',
        Quantity: i.quantity || '',
        Size: i.size || '',
        Fabric: i.fabric || '',
        PrintingMethod: i.printingMethod || '',
        Status: i.status || 'new',
        Date: dateObj ? format(dateObj, 'yyyy-MM-dd HH:mm:ss') : '',
      };
    });
    exportToCSV(exportData, `rayansports-inquiries-${format(new Date(), 'yyyy-MM-dd')}.csv`);
    success(`Exported ${exportData.length} inquiries to CSV.`);
  };

  if (loadingInquiries) {
    return <TabSkeleton variant="table" />;
  }

  if (inquiriesError) {
    return (
      <div className="p-4 text-sm text-red-700 bg-red-50 border border-red-200 rounded-xl">
        <strong className="font-semibold block mb-1">Unable to Load Inquiries</strong>
        {inquiriesError}
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 flex flex-col lg:flex-row gap-3 justify-between lg:items-center">
        <div className="relative w-full lg:w-80">
          <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            placeholder="Search name, email, phone, country, product..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-8 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-brand-blue/30 focus:border-brand-blue"
          />
          {searchTerm && (
            <button
              type="button"
              onClick={() => setSearchTerm('')}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex bg-slate-100 p-1 rounded-lg">
            {(
              [
                { id: 'all', label: 'All', count: counts.all },
                { id: 'new', label: 'New', count: counts.new },
                { id: 'contacted', label: 'Contacted', count: counts.contacted },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap inline-flex items-center gap-1.5 ${
                  filter === tab.id
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <span>{tab.label}</span>
                <span className="font-mono tabular-nums text-[11px] text-slate-500">
                  {tab.count}
                </span>
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setSortOrder((prev) => (prev === 'newest' ? 'oldest' : 'newest'))}
            className="px-3 py-2 border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
          >
            <ArrowUpDown className="w-3.5 h-3.5" />
            <span>{sortOrder === 'newest' ? 'Newest' : 'Oldest'}</span>
          </button>

          <button
            type="button"
            onClick={handleExport}
            className="px-3.5 py-2 bg-slate-900 text-white rounded-lg text-xs font-semibold hover:bg-brand-blue transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl overflow-hidden border border-slate-200">
        {filteredInquiries.length === 0 ? (
          <div className="p-12 text-center">
            <h3 className="text-sm font-semibold text-slate-900">No inquiries found</h3>
            <p className="mt-1 text-sm text-slate-500">
              {searchTerm || filter !== 'all'
                ? 'Try clearing your search or switching status filter.'
                : 'Quote requests submitted from the storefront will appear here.'}
            </p>
            {(searchTerm || filter !== 'all') && (
              <button
                type="button"
                onClick={() => {
                  setSearchTerm('');
                  setFilter('all');
                }}
                className="mt-4 px-4 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-slate-700"
              >
                Reset Filters
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead className="bg-slate-50">
                <tr>
                  <th className="px-5 py-3.5 text-left text-xs font-semibold text-slate-600">
                    Date &amp; Status
                  </th>
                  <th className="px-5 py-3.5 text-left text-xs font-semibold text-slate-600">
                    Buyer Details
                  </th>
                  <th className="px-5 py-3.5 text-left text-xs font-semibold text-slate-600">
                    Specifications
                  </th>
                  <th className="px-5 py-3.5 text-right text-xs font-semibold text-slate-600">
                    Quick Actions
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-slate-100">
                {filteredInquiries.map((inquiry) => {
                  const isNew = inquiry.status === 'new' || !inquiry.status;
                  const dateObj = toDateSafe(inquiry.createdAt);
                  const waMessage = `Hello ${inquiry.name || ''}, thank you for contacting RayanSports regarding "${inquiry.productName || 'custom sportswear'}"${inquiry.quantity ? ` (Qty: ${inquiry.quantity})` : ''}. We are preparing your factory quote and lead time details.`;
                  const waUrl = buildWhatsAppUrl(inquiry.phone, waMessage);
                  const summaryText = [
                    `Buyer: ${inquiry.name || '-'}`,
                    `Email: ${inquiry.email || '-'}`,
                    `Phone: ${inquiry.phone || '-'}`,
                    `Country: ${inquiry.country || '-'}`,
                    `Product: ${inquiry.productName || '-'}`,
                    `Qty: ${inquiry.quantity || '-'} | Size: ${inquiry.size || '-'}`,
                    inquiry.fabric ? `Fabric: ${inquiry.fabric}` : '',
                    inquiry.printingMethod ? `Printing: ${inquiry.printingMethod}` : '',
                    inquiry.message ? `Notes: ${inquiry.message}` : '',
                  ]
                    .filter(Boolean)
                    .join('\n');

                  return (
                    <tr
                      key={inquiry.id}
                      onClick={() => setFocusedId(inquiry.id === focusedId ? null : inquiry.id)}
                      className={`transition-colors ${
                        focusedId === inquiry.id ? 'bg-blue-50/50' : 'hover:bg-slate-50/70'
                      }`}
                    >
                      <td className="px-5 py-4 whitespace-nowrap align-top">
                        <div className="font-mono tabular-nums text-xs text-slate-700 font-medium">
                          {dateObj ? format(dateObj, 'MMM d, yyyy') : 'Recent'}
                        </div>
                        {dateObj && (
                          <div className="font-mono tabular-nums text-[11px] text-slate-400">
                            {format(dateObj, 'h:mm a')}
                          </div>
                        )}
                        <div className="mt-2">
                          <span
                            className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold ${
                              isNew
                                ? 'bg-blue-50 text-brand-blue'
                                : 'bg-emerald-50 text-emerald-700'
                            }`}
                          >
                            {isNew ? 'New Inquiry' : 'Contacted'}
                          </span>
                        </div>
                      </td>

                      <td className="px-5 py-4 align-top">
                        <div className="font-semibold text-slate-900">{inquiry.name}</div>
                        <div className="flex items-center gap-1.5 mt-0.5">
                          <span className="text-xs text-slate-600">{inquiry.email}</span>
                          {inquiry.email && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleCopy(inquiry.email || '', 'Email');
                              }}
                              title="Copy email"
                              className="p-0.5 text-slate-400 hover:text-brand-blue rounded"
                            >
                              <Copy className="w-3 h-3" />
                            </button>
                          )}
                        </div>
                        <div className="font-mono tabular-nums text-xs text-slate-700 mt-0.5">
                          {inquiry.phone}
                        </div>
                        <div className="text-xs text-slate-500 mt-1">{inquiry.country}</div>
                      </td>

                      <td className="px-5 py-4 align-top">
                        <div className="font-semibold text-slate-900 mb-1">
                          {inquiry.productName}
                        </div>
                        <div className="text-xs text-slate-600">
                          Qty:{' '}
                          <span className="font-mono tabular-nums font-medium">
                            {inquiry.quantity}
                          </span>
                          {' · '}
                          Sizes: {inquiry.size}
                        </div>
                        {(inquiry.fabric || inquiry.printingMethod) && (
                          <div className="text-xs text-slate-500 mt-0.5">
                            {inquiry.fabric}
                            {inquiry.fabric && inquiry.printingMethod ? ' · ' : ''}
                            {inquiry.printingMethod}
                          </div>
                        )}
                        {inquiry.message && (
                          <p className="mt-2 text-xs text-slate-600 bg-slate-50 border border-slate-200 p-2.5 rounded-lg max-w-md whitespace-pre-wrap">
                            {inquiry.message}
                          </p>
                        )}
                      </td>

                      <td
                        className="px-5 py-4 whitespace-nowrap text-right align-top"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="flex flex-wrap gap-1.5 justify-end max-w-[260px] ml-auto">
                          <button
                            type="button"
                            disabled={updatingId === inquiry.id}
                            onClick={() => toggleStatus(inquiry)}
                            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors disabled:opacity-60 ${
                              isNew
                                ? 'text-brand-blue bg-blue-50 hover:bg-brand-blue hover:text-white'
                                : 'text-slate-700 bg-slate-100 hover:bg-slate-200'
                            }`}
                          >
                            {isNew ? (
                              <>
                                <Check className="w-3.5 h-3.5" />
                                <span>Mark Contacted</span>
                              </>
                            ) : (
                              <>
                                <RotateCcw className="w-3.5 h-3.5" />
                                <span>Reopen</span>
                              </>
                            )}
                          </button>

                          <button
                            type="button"
                            onClick={() => handleConvertToOrder(inquiry)}
                            className="inline-flex items-center gap-1 text-white bg-slate-900 hover:bg-brand-blue px-2.5 py-1.5 rounded-lg transition-colors text-xs font-semibold"
                            title="Create a production order from this quote"
                          >
                            <ShoppingCart className="w-3.5 h-3.5" />
                            <span>To Order</span>
                          </button>

                          {waUrl && (
                            <a
                              href={waUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-emerald-700 bg-emerald-50 hover:bg-emerald-600 hover:text-white px-2.5 py-1.5 rounded-lg transition-colors text-xs font-semibold"
                            >
                              <MessageCircle className="w-3.5 h-3.5" />
                              <span>WhatsApp</span>
                            </a>
                          )}

                          {inquiry.email && (
                            <a
                              href={`mailto:${inquiry.email}?subject=${encodeURIComponent(
                                `Re: Quote Request for ${inquiry.productName || 'RayanSports'}`
                              )}&body=${encodeURIComponent(waMessage)}`}
                              className="inline-flex items-center gap-1 text-slate-700 bg-slate-100 hover:bg-slate-200 px-2.5 py-1.5 rounded-lg transition-colors text-xs font-semibold"
                            >
                              <Mail className="w-3.5 h-3.5" />
                              <span>Email</span>
                            </a>
                          )}

                          <button
                            type="button"
                            onClick={() => handleCopy(summaryText, 'Quote summary')}
                            title="Copy full quote summary"
                            className="inline-flex items-center gap-1 text-slate-600 hover:bg-slate-100 px-2 py-1.5 rounded-lg text-xs font-medium"
                          >
                            <Copy className="w-3.5 h-3.5" />
                            <span>Copy</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => handleDelete(inquiry)}
                            title="Delete inquiry"
                            className="inline-flex items-center gap-1 text-red-600 hover:bg-red-50 px-2 py-1.5 rounded-lg text-xs font-medium"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Delete</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}