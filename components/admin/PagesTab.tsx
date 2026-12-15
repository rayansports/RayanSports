'use client';

import { useState, useEffect } from 'react';
import {
  collection,
  query,
  onSnapshot,
  doc,
  setDoc,
  updateDoc,
  deleteDoc,
  serverTimestamp,
  orderBy,
  limit,
} from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { handleFirestoreError, OperationType } from '@/app/admin/utils';
import { Plus, Edit2, Trash2, X, Check, FileText, AlertCircle } from 'lucide-react';

interface PageRecord {
  id: string;
  title: string;
  slug: string;
  content: string;
  metaDescription: string;
  isActive: boolean;
  createdAt?: { toDate?: () => Date };
  updatedAt?: { toDate?: () => Date };
}

export default function PagesTab() {
  const [pages, setPages] = useState<PageRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const initialFormState = {
    title: '',
    slug: '',
    content: '',
    metaDescription: '',
    isActive: true,
  };
  const [formData, setFormData] = useState(initialFormState);

  useEffect(() => {
    const q = query(
      collection(db, 'pages'),
      orderBy('createdAt', 'desc'),
      limit(50)
    );
    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        setPages(
          snapshot.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<PageRecord, 'id'>) }))
        );
        setLoading(false);
      },
      (error) => {
        setLoading(false);
        try {
          handleFirestoreError(error, OperationType.LIST, 'pages');
        } catch (err) {
          setNotice({
            type: 'error',
            message: err instanceof Error ? err.message : 'Unable to load pages.',
          });
        }
      }
    );

    return () => unsubscribe();
  }, []);

  const showNotice = (type: 'success' | 'error', message: string) => {
    setNotice({ type, message });
    setTimeout(() => {
      setNotice((curr) => (curr?.message === message ? null : curr));
    }, 4000);
  };

  const openForm = (page?: PageRecord) => {
    setNotice(null);
    if (page) {
      setEditingId(page.id);
      setFormData({
        title: page.title,
        slug: page.slug,
        content: page.content || '',
        metaDescription: page.metaDescription || '',
        isActive: page.isActive !== undefined ? page.isActive : true,
      });
    } else {
      setEditingId(null);
      setFormData(initialFormState);
    }
    setIsFormOpen(true);
  };

  const generateSlug = (name: string) => {
    return (
      name
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)+/g, '') || 'page'
    );
  };

  const savePage = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const id = editingId || `page-${Date.now()}`;
      const slug = generateSlug(formData.slug || formData.title);

      if (editingId) {
        await updateDoc(doc(db, 'pages', id), {
          title: formData.title.trim(),
          slug,
          content: formData.content,
          metaDescription: formData.metaDescription.trim(),
          isActive: formData.isActive,
          updatedAt: serverTimestamp(),
        });
        showNotice('success', `Page "${formData.title.trim()}" updated.`);
      } else {
        await setDoc(doc(db, 'pages', id), {
          title: formData.title.trim(),
          slug,
          content: formData.content,
          metaDescription: formData.metaDescription.trim(),
          isActive: formData.isActive,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        showNotice('success', `Page "${formData.title.trim()}" created.`);
      }
      setIsFormOpen(false);
    } catch (error) {
      try {
        handleFirestoreError(error, OperationType.WRITE, 'pages');
      } catch (err) {
        showNotice(
          'error',
          err instanceof Error ? err.message : 'Failed to save page.'
        );
      }
    } finally {
      setSaving(false);
    }
  };

  const deletePage = async (id: string, title: string) => {
    try {
      await deleteDoc(doc(db, 'pages', id));
      setConfirmDeleteId(null);
      showNotice('success', `Deleted page "${title}".`);
    } catch (error) {
      try {
        handleFirestoreError(error, OperationType.DELETE, `pages/${id}`);
      } catch (err) {
        showNotice(
          'error',
          err instanceof Error ? err.message : 'Failed to delete page.'
        );
      }
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-2 gap-4">
        <div>
          <h2 className="text-xl font-black uppercase tracking-widest text-slate-900 leading-none">
            Pages Management
          </h2>
          <p className="text-xs font-bold text-slate-500 mt-1 uppercase tracking-widest">
            Manage custom pages (e.g. Terms, Privacy, FAQ, Sizing Guide)
          </p>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => openForm()}
            className="bg-brand-blue border-2 border-brand-blue text-white px-4 py-2.5 rounded-lg text-xs font-black uppercase tracking-widest hover:bg-blue-700 hover:border-blue-700 transition shadow-sm flex items-center gap-2"
          >
            <Plus className="w-3.5 h-3.5" /> New Page
          </button>
        </div>
      </div>

      {notice && (
        <div
          className={`flex items-center justify-between gap-3 px-4 py-3 rounded-xl border text-xs font-bold ${
            notice.type === 'error'
              ? 'bg-red-50 border-red-200 text-red-700'
              : 'bg-emerald-50 border-emerald-200 text-emerald-700'
          }`}
        >
          <div className="flex items-center gap-2">
            {notice.type === 'error' ? (
              <AlertCircle className="w-4 h-4 shrink-0" />
            ) : (
              <Check className="w-4 h-4 shrink-0" />
            )}
            <span>{notice.message}</span>
          </div>
          <button
            type="button"
            onClick={() => setNotice(null)}
            className="p-1 rounded hover:bg-black/5"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {isFormOpen ? (
        <div className="bg-white border border-slate-200 rounded-2xl shadow-xl overflow-hidden mb-8 border-b-4 border-b-brand-blue">
          <div className="bg-slate-50 px-6 py-4 flex justify-between items-center border-b border-slate-200">
            <h3 className="text-sm font-black uppercase tracking-widest text-slate-800">
              {editingId ? 'Edit Page' : 'Add New Page'}
            </h3>
            <button
              type="button"
              onClick={() => setIsFormOpen(false)}
              className="text-slate-400 hover:text-red-500 transition-colors p-1 rounded-full hover:bg-red-50"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="p-6">
            <form onSubmit={savePage} className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-[10px] font-black uppercase tracking-widest text-slate-500 mb-2">
                    Page Title
                  </label>
                  <input
                    required
                    type="text"
                    value={formData.title}
                    onChange={(e) =>
                      setFormData({ ...formData, title: e.target.value })
                    }
                    className="w-full border border-slate-300 rounded-lg p-3 text-sm focus:ring-2 focus:ring-brand-blue focus:border-brand-blue outline-none transition-all"
                    placeholder="e.g. Privacy Policy"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-black uppercase tracking-widest text-slate-500 mb-2">
                    URL Slug
                  </label>
                  <input
                    type="text"
                    value={formData.slug}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        slug: generateSlug(e.target.value),
                      })
                    }
                    className="w-full border border-slate-300 rounded-lg p-3 text-sm focus:ring-2 focus:ring-brand-blue outline-none transition-all placeholder:text-slate-300"
                    placeholder="privacy-policy"
                  />
                </div>
                <div className="md:col-span-2 bg-slate-50 border border-slate-200 rounded-xl p-4 flex items-center justify-between">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">Page Status</h3>
                    <p className="text-xs text-slate-500 mt-1">
                      If turned off, this page will return a 404 error.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setFormData({ ...formData, isActive: !formData.isActive })
                    }
                    className={`flex items-center justify-center p-1 rounded-full transition-colors w-12 h-6 ${
                      formData.isActive ? 'bg-brand-blue' : 'bg-slate-300'
                    }`}
                  >
                    <div
                      className={`w-4 h-4 rounded-full bg-white transition-transform ${
                        formData.isActive ? 'translate-x-3' : '-translate-x-3'
                      }`}
                    />
                  </button>
                </div>
                <div className="md:col-span-2">
                  <label className="block text-[10px] font-black uppercase tracking-widest text-slate-500 mb-2">
                    Meta Description (SEO)
                  </label>
                  <textarea
                    value={formData.metaDescription}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        metaDescription: e.target.value,
                      })
                    }
                    className="w-full border border-slate-300 rounded-lg p-3 text-sm focus:ring-2 focus:ring-brand-blue outline-none transition-all"
                    rows={2}
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-[10px] font-black uppercase tracking-widest text-slate-500 mb-2">
                    Page Content (Markdown)
                  </label>
                  <textarea
                    required
                    value={formData.content}
                    onChange={(e) =>
                      setFormData({ ...formData, content: e.target.value })
                    }
                    className="w-full border border-slate-300 rounded-lg p-4 text-sm font-mono focus:ring-2 focus:ring-brand-blue outline-none transition-all min-h-[300px]"
                    placeholder="# Heading 1&#10;Write markdown content here..."
                  />
                </div>
              </div>
              <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsFormOpen(false)}
                  className="px-6 py-2.5 rounded-lg text-xs font-black uppercase tracking-widest text-slate-500 hover:bg-slate-100 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="bg-brand-blue text-white px-8 py-2.5 rounded-lg text-xs font-black uppercase tracking-widest hover:bg-blue-700 transition shadow-sm flex items-center gap-2 disabled:opacity-60"
                >
                  <Check className="w-4 h-4" />
                  {saving ? 'Saving...' : `${editingId ? 'Update' : 'Create'} Page`}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}

      <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-12 text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-brand-blue mx-auto mb-4" />
            <p className="text-slate-500 text-sm font-bold uppercase tracking-widest">
              Loading Pages...
            </p>
          </div>
        ) : pages.length === 0 ? (
          <div className="p-16 text-center flex flex-col items-center justify-center">
            <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center mb-4">
              <FileText className="w-8 h-8 text-slate-300" />
            </div>
            <h3 className="text-sm font-black uppercase tracking-widest text-slate-800 mb-2">
              No Pages Found
            </h3>
            <p className="text-slate-500 text-xs">
              There are no custom pages. Click New Page to create one.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200">
                  <th className="p-4 text-[10px] font-black uppercase tracking-widest text-slate-500">
                    Page Title
                  </th>
                  <th className="p-4 text-[10px] font-black uppercase tracking-widest text-slate-500">
                    Slug
                  </th>
                  <th className="p-4 text-[10px] font-black uppercase tracking-widest text-slate-500">
                    Status
                  </th>
                  <th className="p-4 text-[10px] font-black uppercase tracking-widest text-slate-500">
                    Last Updated
                  </th>
                  <th className="p-4 text-[10px] font-black uppercase tracking-widest text-slate-500 text-right">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {pages.map((page) => (
                  <tr key={page.id} className="hover:bg-slate-50 transition-colors">
                    <td className="p-4">
                      <div className="font-bold text-slate-900 text-sm">
                        {page.title}
                      </div>
                    </td>
                    <td className="p-4 text-xs font-mono text-slate-500">
                      /{page.slug}
                    </td>
                    <td className="p-4">
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-widest ${
                          page.isActive
                            ? 'bg-emerald-100 text-emerald-700'
                            : 'bg-slate-100 text-slate-500'
                        }`}
                      >
                        {page.isActive ? 'Active' : 'Hidden'}
                      </span>
                    </td>
                    <td className="p-4 text-xs text-slate-600 font-medium whitespace-nowrap">
                      {page.updatedAt?.toDate?.()?.toLocaleDateString() ||
                        page.createdAt?.toDate?.()?.toLocaleDateString() ||
                        'Recent'}
                    </td>
                    <td className="p-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <a
                          href={`/${page.slug}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-2.5 py-1.5 text-xs font-bold text-slate-500 hover:bg-slate-100 rounded-lg transition-colors border border-transparent hover:border-slate-200"
                          title="View Page"
                        >
                          View
                        </a>
                        <button
                          type="button"
                          onClick={() => openForm(page)}
                          className="p-1.5 text-brand-blue hover:bg-blue-100 rounded-lg transition-colors border border-transparent hover:border-blue-200"
                          title="Edit Page"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        {confirmDeleteId === page.id ? (
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => deletePage(page.id, page.title)}
                              className="px-2 py-1 bg-red-600 text-white rounded text-[10px] font-black uppercase"
                            >
                              Confirm
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="px-2 py-1 bg-slate-100 text-slate-600 rounded text-[10px] font-black uppercase"
                            >
                              No
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(page.id)}
                            className="p-1.5 text-red-500 hover:bg-red-50 rounded-lg transition-colors border border-transparent hover:border-red-200"
                            title="Delete Page"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
