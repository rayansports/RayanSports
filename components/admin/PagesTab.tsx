'use client';

import { useState, useEffect, useMemo } from 'react';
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
import {
  Plus,
  Edit2,
  Trash2,
  X,
  Check,
  FileText,
  Search,
  Eye,
  EyeOff,
  ExternalLink,
} from 'lucide-react';
import { format } from 'date-fns';
import TabSkeleton from './TabSkeleton';
import { useAdminData } from './AdminDataProvider';
import { useAdminFeedback } from './AdminFeedback';
import {
  type FirestoreTimestampLike,
  extractFriendlyError,
  slugifyValue,
  toDateSafe,
} from './types';

interface PageRecord {
  id: string;
  title: string;
  slug: string;
  content: string;
  metaDescription: string;
  isActive: boolean;
  createdAt?: FirestoreTimestampLike;
  updatedAt?: FirestoreTimestampLike;
}

const INITIAL_FORM = {
  title: '',
  slug: '',
  content: '',
  metaDescription: '',
  isActive: true,
};

export default function PagesTab() {
  const { intent, setIntent } = useAdminData();
  const { success, error: showError, confirm } = useAdminFeedback();

  const [pages, setPages] = useState<PageRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState(INITIAL_FORM);

  useEffect(() => {
    const q = query(collection(db, 'pages'), orderBy('createdAt', 'desc'), limit(50));
    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        setPages(
          snapshot.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<PageRecord, 'id'>) }))
        );
        setLoading(false);
      },
      (err) => {
        setLoading(false);
        try {
          handleFirestoreError(err, OperationType.LIST, 'pages');
        } catch (wrapped) {
          showError(extractFriendlyError(wrapped, 'Unable to load pages.'));
        }
      }
    );

    return () => unsubscribe();
  }, [showError]);

  useEffect(() => {
    if (intent?.type !== 'new-page') return;
    Promise.resolve().then(() => {
      setEditingId(null);
      setFormData(INITIAL_FORM);
      setIsFormOpen(true);
      setIntent(null);
    });
  }, [intent, setIntent]);

  useEffect(() => {
    if (!isFormOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsFormOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isFormOpen]);

  const openForm = (page?: PageRecord) => {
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
      setFormData(INITIAL_FORM);
    }
    setIsFormOpen(true);
  };

  const savePage = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const id = editingId || `page-${Date.now()}`;
      const slug = slugifyValue(formData.slug || formData.title, 'page');

      if (editingId) {
        await updateDoc(doc(db, 'pages', id), {
          title: formData.title.trim(),
          slug,
          content: formData.content,
          metaDescription: formData.metaDescription.trim(),
          isActive: formData.isActive,
          updatedAt: serverTimestamp(),
        });
        success(`Page "${formData.title.trim()}" updated.`);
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
        success(`Page "${formData.title.trim()}" created.`);
      }
      setIsFormOpen(false);
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.WRITE, 'pages');
      } catch (wrapped) {
        showError(extractFriendlyError(wrapped, 'Failed to save page.'));
      }
    } finally {
      setSaving(false);
    }
  };

  const togglePageActive = async (page: PageRecord) => {
    try {
      await updateDoc(doc(db, 'pages', page.id), {
        isActive: !page.isActive,
        updatedAt: serverTimestamp(),
      });
      success(
        !page.isActive ? `"${page.title}" published.` : `"${page.title}" hidden.`
      );
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.UPDATE, `pages/${page.id}`);
      } catch (wrapped) {
        showError(extractFriendlyError(wrapped, 'Failed to update page status.'));
      }
    }
  };

  const handleDeletePage = async (page: PageRecord) => {
    const ok = await confirm({
      title: 'Delete Page?',
      description: `Permanently delete "/${page.slug}" (${page.title})?`,
      confirmLabel: 'Delete Page',
      destructive: true,
    });
    if (!ok) return;

    try {
      await deleteDoc(doc(db, 'pages', page.id));
      success(`Deleted page "${page.title}".`);
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.DELETE, `pages/${page.id}`);
      } catch (wrapped) {
        showError(extractFriendlyError(wrapped, 'Failed to delete page.'));
      }
    }
  };

  const filteredPages = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return pages;
    return pages.filter(
      (p) =>
        p.title.toLowerCase().includes(q) ||
        p.slug.toLowerCase().includes(q) ||
        (p.metaDescription || '').toLowerCase().includes(q)
    );
  }, [pages, searchQuery]);

  if (loading) {
    return <TabSkeleton variant="table" />;
  }

  return (
    <div className="space-y-5">
      <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
        <div>
          <h2 className="font-display text-lg font-bold text-slate-900">CMS Pages</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Create custom pages like Privacy Policy, Terms, FAQ, or Sizing Guides
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
          <div className="relative flex-1 sm:w-56">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              placeholder="Search pages..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-2 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-brand-blue/30 focus:border-brand-blue outline-none"
            />
          </div>
          <button
            type="button"
            onClick={() => openForm()}
            className="bg-brand-blue text-white px-4 py-2 rounded-lg text-xs font-semibold hover:bg-blue-700 transition-colors inline-flex items-center gap-1.5"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>New Page</span>
          </button>
        </div>
      </div>

      {isFormOpen && (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="bg-slate-50 px-5 py-3.5 flex justify-between items-center border-b border-slate-200">
            <h3 className="font-display text-sm font-bold text-slate-900">
              {editingId ? 'Edit Page' : 'Add New Page'}
            </h3>
            <button
              type="button"
              onClick={() => setIsFormOpen(false)}
              aria-label="Close form"
              className="text-slate-400 hover:text-slate-700 p-1 rounded-lg hover:bg-slate-200/70"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <form onSubmit={savePage} className="p-5 sm:p-6 space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1.5">
                  Page Title *
                </label>
                <input
                  required
                  type="text"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  className="w-full border border-slate-300 rounded-lg p-2.5 text-sm focus:ring-2 focus:ring-brand-blue/30 focus:border-brand-blue outline-none"
                  placeholder="e.g. Privacy Policy"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1.5">
                  URL Slug (auto-generated if blank)
                </label>
                <input
                  type="text"
                  value={formData.slug}
                  onChange={(e) =>
                    setFormData({ ...formData, slug: slugifyValue(e.target.value, '') })
                  }
                  className="w-full border border-slate-300 rounded-lg p-2.5 text-sm font-mono focus:ring-2 focus:ring-brand-blue/30 focus:border-brand-blue outline-none"
                  placeholder="privacy-policy"
                />
              </div>
              <div className="md:col-span-2 bg-slate-50 border border-slate-200 rounded-xl p-4 flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-semibold text-slate-900">Published Status</p>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Hidden pages return 404 to visitors until turned back on.
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={formData.isActive}
                  onClick={() => setFormData({ ...formData, isActive: !formData.isActive })}
                  className={`relative w-11 h-6 rounded-full transition-colors ${
                    formData.isActive ? 'bg-brand-blue' : 'bg-slate-300'
                  }`}
                >
                  <span
                    className={`block w-4 h-4 rounded-full bg-white transition-transform transform ${
                      formData.isActive ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>
              <div className="md:col-span-2">
                <label className="block text-xs font-medium text-slate-600 mb-1.5">
                  Meta Description (for Google &amp; AI Search)
                </label>
                <textarea
                  value={formData.metaDescription}
                  onChange={(e) =>
                    setFormData({ ...formData, metaDescription: e.target.value })
                  }
                  className="w-full border border-slate-300 rounded-lg p-2.5 text-sm focus:ring-2 focus:ring-brand-blue/30 focus:border-brand-blue outline-none"
                  rows={2}
                />
              </div>
              <div className="md:col-span-2">
                <label className="block text-xs font-medium text-slate-600 mb-1.5">
                  Page Content (Markdown) *
                </label>
                <textarea
                  required
                  value={formData.content}
                  onChange={(e) => setFormData({ ...formData, content: e.target.value })}
                  className="w-full border border-slate-300 rounded-lg p-3.5 text-sm font-mono focus:ring-2 focus:ring-brand-blue/30 focus:border-brand-blue outline-none min-h-[260px]"
                  placeholder="# Heading 1&#10;Write markdown content here..."
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setIsFormOpen(false)}
                className="px-4 py-2 rounded-lg text-xs font-semibold text-slate-600 hover:bg-slate-100"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="bg-brand-blue text-white px-5 py-2 rounded-lg text-xs font-semibold hover:bg-blue-700 inline-flex items-center gap-1.5 disabled:opacity-60"
              >
                <Check className="w-3.5 h-3.5" />
                <span>{saving ? 'Saving...' : editingId ? 'Update Page' : 'Create Page'}</span>
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        {filteredPages.length === 0 ? (
          <div className="p-14 text-center flex flex-col items-center">
            <FileText className="w-9 h-9 text-slate-300 mb-3" />
            <h3 className="text-sm font-semibold text-slate-900 mb-1">No Pages Found</h3>
            <p className="text-xs text-slate-500">
              {searchQuery
                ? 'Try clearing your search.'
                : 'Click "New Page" to publish a custom storefront page.'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                  <th className="p-4">Page Title</th>
                  <th className="p-4">URL</th>
                  <th className="p-4">Status</th>
                  <th className="p-4">Last Updated</th>
                  <th className="p-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredPages.map((page) => {
                  const dateObj = toDateSafe(page.updatedAt) || toDateSafe(page.createdAt);
                  return (
                    <tr key={page.id} className="hover:bg-slate-50 transition-colors">
                      <td className="p-4 font-semibold text-slate-900">{page.title}</td>
                      <td className="p-4 text-xs font-mono text-slate-500">/{page.slug}</td>
                      <td className="p-4">
                        <span
                          className={`inline-flex px-2 py-0.5 rounded text-[11px] font-semibold ${
                            page.isActive
                              ? 'bg-emerald-50 text-emerald-700'
                              : 'bg-slate-100 text-slate-600'
                          }`}
                        >
                          {page.isActive ? 'Published' : 'Hidden'}
                        </span>
                      </td>
                      <td className="p-4 text-xs font-mono tabular-nums text-slate-600 whitespace-nowrap">
                        {dateObj ? format(dateObj, 'MMM d, yyyy') : 'Recent'}
                      </td>
                      <td className="p-4 text-right">
                        <div className="inline-flex items-center gap-1">
                          <a
                            href={`/${page.slug}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-lg"
                            title="Open live page"
                          >
                            <ExternalLink className="w-4 h-4" />
                          </a>
                          <button
                            type="button"
                            onClick={() => togglePageActive(page)}
                            className="p-1.5 text-slate-500 hover:text-amber-600 hover:bg-amber-50 rounded-lg"
                            title={page.isActive ? 'Hide page' : 'Publish page'}
                          >
                            {page.isActive ? (
                              <EyeOff className="w-4 h-4" />
                            ) : (
                              <Eye className="w-4 h-4" />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => openForm(page)}
                            className="p-1.5 text-brand-blue hover:bg-blue-50 rounded-lg"
                            title="Edit page"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeletePage(page)}
                            className="p-1.5 text-red-500 hover:bg-red-50 rounded-lg"
                            title="Delete page"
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
        )}
      </div>
    </div>
  );
}
