'use client';

import { useState, useEffect } from 'react';
import {
  collection,
  query,
  orderBy,
  onSnapshot,
  doc,
  updateDoc,
  deleteDoc,
  limit,
} from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { handleFirestoreError, OperationType, exportToCSV } from '@/app/admin/utils';
import { Search, Download, MessageCircle, Mail, Check, Trash2 } from 'lucide-react';
import { format } from 'date-fns';

interface InquiryItem {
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
  status?: 'new' | 'contacted';
  createdAt?: { toDate?: () => Date };
}

export default function InquiriesTab() {
  const [inquiries, setInquiries] = useState<InquiryItem[]>([]);
  const [loadingData, setLoadingData] = useState(true);
  const [dataError, setDataError] = useState<string | null>(null);
  const [filter, setFilter] = useState<'all' | 'new' | 'contacted'>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  useEffect(() => {
    if (!db) return;
    const q = query(collection(db, 'inquiries'), orderBy('createdAt', 'desc'), limit(100));
    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const data = snapshot.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<InquiryItem, 'id'>),
        }));
        setInquiries(data);
        setLoadingData(false);
      },
      (error) => {
        try {
          handleFirestoreError(error, OperationType.LIST, 'inquiries');
        } catch (err: unknown) {
          const msg = err instanceof Error ? err.message : String(err);
          if (msg.includes('Missing or insufficient permissions')) {
            setDataError('Permission Denied: Your account is not authorized as an Admin.');
          } else {
            setDataError(msg);
          }
        }
        setLoadingData(false);
      }
    );
    return () => unsubscribe();
  }, []);

  const markAsContacted = async (id: string) => {
    try {
      const ref = doc(db, 'inquiries', id);
      await updateDoc(ref, { status: 'contacted' });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `inquiries/${id}`);
    }
  };

  const deleteInquiry = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'inquiries', id));
      setConfirmDeleteId(null);
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `inquiries/${id}`);
    }
  };

  const filteredInquiries = inquiries.filter((inquiry) => {
    const matchesFilter =
      filter === 'all' ||
      inquiry.status === filter ||
      (!inquiry.status && filter === 'new');
    const q = searchTerm.trim().toLowerCase();
    const matchesSearch =
      !q ||
      (inquiry.name || '').toLowerCase().includes(q) ||
      (inquiry.email || '').toLowerCase().includes(q) ||
      (inquiry.productName || '').toLowerCase().includes(q);
    return matchesFilter && matchesSearch;
  });

  if (loadingData) {
    return (
      <div className="p-12 text-center text-slate-500 text-sm">Loading quote inquiries...</div>
    );
  }

  if (dataError) {
    return (
      <div className="p-4 text-sm text-red-700 bg-red-50 border border-red-200 rounded-xl">
        <strong className="font-semibold block mb-1">Unable to Load Inquiries</strong>
        {dataError}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row gap-4 justify-between items-start sm:items-center bg-white p-4 rounded-xl border border-slate-200">
        <div className="relative w-full sm:w-72">
          <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            placeholder="Search name, email or product..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-brand-blue/30 focus:border-brand-blue"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
          <div className="flex bg-slate-100 p-1 rounded-lg">
            {(['all', 'new', 'contacted'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setFilter(tab)}
                className={`px-3.5 py-1.5 text-xs font-semibold rounded-md capitalize transition-colors whitespace-nowrap ${
                  filter === tab
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => {
              const exportData = filteredInquiries.map((i) => ({
                ID: i.id,
                Name: i.name || '',
                Email: i.email || '',
                Phone: i.phone || '',
                Country: i.country || '',
                ProductName: i.productName || '',
                Quantity: i.quantity || '',
                Size: i.size || '',
                Status: i.status || 'new',
                Date: i.createdAt?.toDate
                  ? format(i.createdAt.toDate(), 'yyyy-MM-dd HH:mm:ss')
                  : '',
              }));
              exportToCSV(exportData, `inquiries-${Date.now()}.csv`);
            }}
            className="px-4 py-2 bg-slate-900 text-white rounded-lg text-xs font-semibold hover:bg-brand-blue transition-colors inline-flex items-center gap-2 whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      <div className="bg-white rounded-xl overflow-hidden border border-slate-200">
        {filteredInquiries.length === 0 ? (
          <div className="p-12 text-center">
            <h3 className="text-sm font-semibold text-slate-900">No inquiries found</h3>
            <p className="mt-1 text-sm text-slate-500">
              Quote requests submitted from the storefront will appear here.
            </p>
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
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-slate-100">
                {filteredInquiries.map((inquiry) => {
                  const isNew = inquiry.status === 'new' || !inquiry.status;
                  return (
                    <tr key={inquiry.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="px-5 py-4 whitespace-nowrap align-top">
                        <div className="font-mono tabular-nums text-xs text-slate-700 font-medium">
                          {inquiry.createdAt?.toDate?.()?.toLocaleDateString() || 'Recent'}
                        </div>
                        <div className="mt-1 text-xs font-semibold">
                          <span className={isNew ? 'text-brand-blue' : 'text-emerald-700'}>
                            {isNew ? 'New Inquiry' : 'Contacted'}
                          </span>
                        </div>
                      </td>
                      <td className="px-5 py-4 align-top">
                        <div className="font-semibold text-slate-900">{inquiry.name}</div>
                        <div className="text-xs text-slate-600 mt-0.5">{inquiry.email}</div>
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
                          Qty: <span className="font-mono tabular-nums">{inquiry.quantity}</span>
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
                          <p className="mt-2 text-xs text-slate-600 bg-slate-50 border border-slate-200 p-2.5 rounded-lg max-w-md">
                            {inquiry.message}
                          </p>
                        )}
                      </td>
                      <td className="px-5 py-4 whitespace-nowrap text-right align-top">
                        <div className="flex flex-col gap-2 items-end">
                          {isNew && (
                            <button
                              type="button"
                              onClick={() => markAsContacted(inquiry.id)}
                              className="inline-flex items-center gap-1.5 text-brand-blue bg-blue-50 hover:bg-brand-blue hover:text-white px-3 py-1.5 rounded-lg transition-colors text-xs font-semibold"
                            >
                              <Check className="w-3.5 h-3.5" />
                              <span>Mark Contacted</span>
                            </button>
                          )}
                          <a
                            href={`https://wa.me/${(inquiry.phone || '').replace(/[^0-9]/g, '')}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 text-emerald-700 bg-emerald-50 hover:bg-emerald-600 hover:text-white px-3 py-1.5 rounded-lg transition-colors text-xs font-semibold"
                          >
                            <MessageCircle className="w-3.5 h-3.5" />
                            <span>WhatsApp</span>
                          </a>
                          {inquiry.email && (
                            <a
                              href={`mailto:${inquiry.email}?subject=${encodeURIComponent(
                                `Re: Quote Request for ${inquiry.productName || 'RayanSports'}`
                              )}`}
                              className="inline-flex items-center gap-1.5 text-slate-700 bg-slate-100 hover:bg-slate-200 px-3 py-1.5 rounded-lg transition-colors text-xs font-semibold"
                            >
                              <Mail className="w-3.5 h-3.5" />
                              <span>Email</span>
                            </a>
                          )}

                          {confirmDeleteId === inquiry.id ? (
                            <div className="flex items-center gap-1.5 mt-1">
                              <button
                                type="button"
                                onClick={() => deleteInquiry(inquiry.id)}
                                className="px-2.5 py-1 bg-red-600 text-white rounded text-xs font-semibold hover:bg-red-700"
                              >
                                Confirm
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(null)}
                                className="px-2.5 py-1 bg-slate-100 text-slate-600 rounded text-xs font-semibold hover:bg-slate-200"
                              >
                                Cancel
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(inquiry.id)}
                              className="inline-flex items-center gap-1 text-red-600 hover:bg-red-50 px-2.5 py-1 rounded-lg text-xs font-medium mt-1"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              <span>Delete</span>
                            </button>
                          )}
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