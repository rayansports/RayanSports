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
import { OFFICIAL_CATEGORIES, OFFICIAL_PRODUCTS } from '@/lib/categories-data';
import { handleFirestoreError, OperationType, exportToCSV } from '@/app/admin/utils';
import {
  Plus,
  Edit2,
  Trash2,
  X,
  Check,
  Image as ImageIcon,
  Search,
  Download,
  GripVertical,
  Copy,
  Database,
  Eye,
  EyeOff,
  ExternalLink,
} from 'lucide-react';
import MediaUploader from './MediaUploader';
import Dropdown from './Dropdown';
import TabSkeleton from './TabSkeleton';
import { useAdminData } from './AdminDataProvider';
import { useAdminFeedback } from './AdminFeedback';
import {
  type ArticleDraft,
  type CategoryRecord,
  type ProductRecord,
  extractFriendlyError,
  slugifyValue,
} from './types';

interface ProductFormState {
  categoryId: string;
  name: string;
  slug: string;
  image: string;
  videoUrl: string;
  mediaUrls: string[];
  description: string;
  features: string[];
  price: string;
  sku: string;
  isActive: boolean;
  articles: ArticleDraft[];
}

const INITIAL_CATEGORY_FORM = {
  parentId: '',
  name: '',
  slug: '',
  image: '',
  description: '',
};

const INITIAL_PRODUCT_FORM: ProductFormState = {
  categoryId: '',
  name: '',
  slug: '',
  image: '',
  videoUrl: '',
  mediaUrls: [''],
  description: '',
  features: [''],
  price: '',
  sku: '',
  isActive: true,
  articles: [],
};

export default function ProductsTab() {
  const {
    categories,
    products,
    loadingCatalog,
    catalogError,
    intent,
    setIntent,
  } = useAdminData();
  const { success, error: showError, confirm } = useAdminFeedback();

  const [seeding, setSeeding] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'hidden'>('all');
  const [sortBy, setSortBy] = useState<'newest' | 'name' | 'sku'>('newest');
  const [searchQuery, setSearchQuery] = useState('');
  const [togglingId, setTogglingId] = useState<string | null>(null);

  // Forms
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [viewMode, setViewMode] = useState<'products' | 'categories'>('products');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [categoryForm, setCategoryForm] = useState(INITIAL_CATEGORY_FORM);
  const [productForm, setProductForm] = useState<ProductFormState>(INITIAL_PRODUCT_FORM);

  // Drag & drop state
  const [draggedMediaIndex, setDraggedMediaIndex] = useState<number | null>(null);
  const [dragOverMediaIndex, setDragOverMediaIndex] = useState<number | null>(null);
  const [draggedArticleIndex, setDraggedArticleIndex] = useState<number | null>(null);
  const [dragOverArticleIndex, setDragOverArticleIndex] = useState<number | null>(null);

  // Consume cross-tab quick action intents
  useEffect(() => {
    if (!intent) return;
    if (intent.type === 'new-product') {
      const defaultCatId =
        selectedCategory !== 'all' ? selectedCategory : categories[0]?.id || '';
      Promise.resolve().then(() => {
        setEditingId(null);
        setProductForm({ ...INITIAL_PRODUCT_FORM, categoryId: defaultCatId });
        setViewMode('products');
        setIsFormOpen(true);
        setIntent(null);
      });
    } else if (intent.type === 'new-category') {
      Promise.resolve().then(() => {
        setEditingId(null);
        setCategoryForm(INITIAL_CATEGORY_FORM);
        setViewMode('categories');
        setIsFormOpen(true);
        setIntent(null);
      });
    }
  }, [intent, categories, selectedCategory, setIntent]);

  // Escape closes the open form
  useEffect(() => {
    if (!isFormOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsFormOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isFormOpen]);

  const openCategoryForm = (category?: CategoryRecord) => {
    if (category) {
      setEditingId(category.id);
      setCategoryForm({
        parentId: category.parentId || '',
        name: category.name,
        slug: category.slug,
        image: category.image || '',
        description: category.description || '',
      });
    } else {
      setEditingId(null);
      setCategoryForm(INITIAL_CATEGORY_FORM);
    }
    setViewMode('categories');
    setIsFormOpen(true);
  };

  const openProductForm = (product?: ProductRecord) => {
    if (product) {
      setEditingId(product.id);
      setProductForm({
        categoryId: product.categoryId,
        name: product.name,
        slug: product.slug,
        image: product.image || '',
        videoUrl: product.videoUrl || '',
        mediaUrls: product.mediaUrls?.length ? product.mediaUrls : [''],
        description: product.description || '',
        features: product.features?.length ? product.features : [''],
        price: product.price || '',
        sku: product.sku || '',
        isActive: product.isActive !== undefined ? product.isActive : true,
        articles: product.articles?.length ? product.articles : [],
      });
    } else {
      setEditingId(null);
      setProductForm({
        ...INITIAL_PRODUCT_FORM,
        categoryId:
          selectedCategory !== 'all' ? selectedCategory : categories[0]?.id || '',
      });
    }
    setViewMode('products');
    setIsFormOpen(true);
  };

  const saveCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const id = editingId || `cat-${Date.now()}`;
      const slug = slugifyValue(categoryForm.slug || categoryForm.name, 'category');
      const baseFields: Record<string, unknown> = {
        name: categoryForm.name.trim(),
        slug,
        image: categoryForm.image.trim(),
        description: categoryForm.description.trim(),
      };
      if (categoryForm.parentId.trim()) {
        baseFields.parentId = categoryForm.parentId.trim();
      }

      if (editingId) {
        const existingCat = categories.find((c) => c.id === id);
        if (existingCat?.createdAt) {
          await setDoc(doc(db, 'categories', id), {
            ...baseFields,
            createdAt: existingCat.createdAt,
          });
        } else {
          await updateDoc(doc(db, 'categories', id), baseFields);
        }
        success(`Category "${categoryForm.name.trim()}" updated.`);
      } else {
        await setDoc(doc(db, 'categories', id), {
          ...baseFields,
          createdAt: serverTimestamp(),
        });
        success(`Category "${categoryForm.name.trim()}" created.`);
      }
      setIsFormOpen(false);
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.WRITE, 'categories');
      } catch (wrapped) {
        showError(extractFriendlyError(wrapped, 'Failed to save category.'));
      }
    } finally {
      setSaving(false);
    }
  };

  const saveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!productForm.categoryId) {
      showError('Please select a category before saving this product.');
      return;
    }

    setSaving(true);
    try {
      const id = editingId || `prod-${Date.now()}`;
      const slug = slugifyValue(productForm.slug || productForm.name, 'product');
      const filteredFeatures = productForm.features
        .map((f) => f.trim())
        .filter((f) => f !== '')
        .slice(0, 20);

      const payload: Record<string, unknown> = {
        categoryId: productForm.categoryId,
        name: productForm.name.trim(),
        slug,
        image: productForm.image.trim(),
        description: productForm.description.trim(),
        features: filteredFeatures,
        isActive: productForm.isActive,
      };

      const trimmedVideo = productForm.videoUrl.trim();
      if (trimmedVideo) payload.videoUrl = trimmedVideo;

      const filteredMedia = productForm.mediaUrls
        .map((m) => m.trim())
        .filter((m) => m !== '')
        .slice(0, 10);
      if (filteredMedia.length > 0) payload.mediaUrls = filteredMedia;

      const trimmedPrice = String(productForm.price || '').trim();
      if (trimmedPrice) payload.price = trimmedPrice;

      const trimmedSku = String(productForm.sku || '').trim();
      if (trimmedSku) payload.sku = trimmedSku;

      const filteredArticles = productForm.articles
        .filter((a) => a.name.trim() !== '')
        .slice(0, 100);
      if (filteredArticles.length > 0) payload.articles = filteredArticles;

      if (editingId) {
        const existingProd = products.find((p) => p.id === id);
        await setDoc(doc(db, 'products', id), {
          ...payload,
          createdAt: existingProd?.createdAt || serverTimestamp(),
        });
        success(`Product "${productForm.name.trim()}" updated.`);
      } else {
        await setDoc(doc(db, 'products', id), {
          ...payload,
          createdAt: serverTimestamp(),
        });
        success(`Product "${productForm.name.trim()}" created.`);
      }
      setIsFormOpen(false);
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.WRITE, 'products');
      } catch (wrapped) {
        showError(extractFriendlyError(wrapped, 'Failed to save product.'));
      }
    } finally {
      setSaving(false);
    }
  };

  /** One-click Active / Hidden toggle obeying firestore.rules isValidProduct schema. */
  const toggleProductVisibility = async (product: ProductRecord) => {
    const nextActive = product.isActive === false;
    setTogglingId(product.id);
    try {
      await updateDoc(doc(db, 'products', product.id), {
        isActive: nextActive,
      });
      success(
        nextActive
          ? `"${product.name}" is now visible on the storefront.`
          : `"${product.name}" is now hidden from the storefront.`
      );
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.UPDATE, `products/${product.id}`);
      } catch (wrapped) {
        showError(extractFriendlyError(wrapped, 'Could not update product status.'));
      }
    } finally {
      setTogglingId(null);
    }
  };

  const handleDeleteCategory = async (cat: CategoryRecord) => {
    if (
      products.some((p) => p.categoryId === cat.id) ||
      categories.some((c) => c.parentId === cat.id)
    ) {
      showError(
        `Cannot delete "${cat.name}" while products or sub-categories still belong to it.`
      );
      return;
    }

    const ok = await confirm({
      title: 'Delete Category?',
      description: `Permanently delete "${cat.name}" from the catalog?`,
      confirmLabel: 'Delete Category',
      destructive: true,
    });
    if (!ok) return;

    try {
      await deleteDoc(doc(db, 'categories', cat.id));
      if (selectedCategory === cat.id) setSelectedCategory('all');
      success(`Deleted category "${cat.name}".`);
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.DELETE, `categories/${cat.id}`);
      } catch (wrapped) {
        showError(extractFriendlyError(wrapped, 'Failed to delete category.'));
      }
    }
  };

  const handleDeleteProduct = async (product: ProductRecord) => {
    const ok = await confirm({
      title: 'Delete Product?',
      description: `Permanently remove "${product.name}" from your catalog? This cannot be undone.`,
      confirmLabel: 'Delete Product',
      destructive: true,
    });
    if (!ok) return;

    try {
      await deleteDoc(doc(db, 'products', product.id));
      success(`Deleted product "${product.name}".`);
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.DELETE, `products/${product.id}`);
      } catch (wrapped) {
        showError(extractFriendlyError(wrapped, 'Failed to delete product.'));
      }
    }
  };

  const seedOfficialCatalog = async () => {
    const ok = await confirm({
      title: 'Seed Official Catalog?',
      description: `This will write ${OFFICIAL_CATEGORIES.length} official categories and ${OFFICIAL_PRODUCTS.length} RayanSports products into your database. Existing matching items will be updated.`,
      confirmLabel: 'Seed Catalog',
    });
    if (!ok) return;

    setSeeding(true);
    try {
      for (const cat of OFFICIAL_CATEGORIES) {
        const existingCat = categories.find((c) => c.id === cat.id);
        await setDoc(doc(db, 'categories', cat.id), {
          name: cat.name,
          slug: cat.slug,
          image: cat.image,
          description: cat.description,
          createdAt: existingCat?.createdAt || serverTimestamp(),
        });
      }

      for (const prod of OFFICIAL_PRODUCTS) {
        const existingProd = products.find((p) => p.id === prod.id);
        const payload: Record<string, unknown> = {
          categoryId: prod.categoryId,
          name: prod.name,
          slug: prod.slug,
          image: prod.image,
          description: prod.description,
          features: prod.features,
          isActive: prod.isActive,
          createdAt: existingProd?.createdAt || serverTimestamp(),
        };
        if (prod.sku) payload.sku = prod.sku;
        if (prod.price) payload.price = prod.price;

        await setDoc(doc(db, 'products', prod.id), payload);
      }

      success(
        `Seeded ${OFFICIAL_CATEGORIES.length} categories and ${OFFICIAL_PRODUCTS.length} products.`
      );
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.WRITE, 'products');
      } catch (wrapped) {
        showError(extractFriendlyError(wrapped, 'Failed to seed official catalog.'));
      }
    } finally {
      setSeeding(false);
    }
  };

  const duplicateProduct = (product: ProductRecord) => {
    setViewMode('products');
    setIsFormOpen(true);
    setEditingId(null);
    setProductForm({
      categoryId: product.categoryId,
      name: `${product.name} (Copy)`,
      slug: slugifyValue(`${product.name} copy`, 'product'),
      image: product.image || '',
      videoUrl: product.videoUrl || '',
      mediaUrls: product.mediaUrls?.length ? product.mediaUrls : [''],
      description: product.description || '',
      features: product.features?.length ? product.features : [''],
      price: product.price || '',
      sku: product.sku ? `${product.sku}-COPY` : '',
      isActive: false,
      articles: product.articles ? [...product.articles] : [],
    });
  };

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = products.filter((p) => {
      if (selectedCategory !== 'all' && p.categoryId !== selectedCategory) return false;
      if (statusFilter === 'active' && p.isActive === false) return false;
      if (statusFilter === 'hidden' && p.isActive !== false) return false;
      if (q) {
        return (
          p.name.toLowerCase().includes(q) ||
          (p.sku || '').toLowerCase().includes(q) ||
          p.slug.toLowerCase().includes(q)
        );
      }
      return true;
    });

    if (sortBy === 'name') {
      return [...list].sort((a, b) => a.name.localeCompare(b.name));
    }
    if (sortBy === 'sku') {
      return [...list].sort((a, b) => (a.sku || '').localeCompare(b.sku || ''));
    }
    return list;
  }, [products, selectedCategory, statusFilter, searchQuery, sortBy]);

  const categoryCounts = useMemo(() => {
    const map = new Map<string, number>();
    products.forEach((p) => {
      map.set(p.categoryId, (map.get(p.categoryId) || 0) + 1);
    });
    return map;
  }, [products]);

  const categoryMap = useMemo(() => {
    const map = new Map<string, CategoryRecord>();
    categories.forEach((c) => map.set(c.id, c));
    return map;
  }, [categories]);

  // Drag & drop helpers
  const handleMediaDrop = (e: React.DragEvent, index: number) => {
    e.preventDefault();
    if (draggedMediaIndex === null || draggedMediaIndex === index) {
      setDragOverMediaIndex(null);
      setDraggedMediaIndex(null);
      return;
    }
    const next = [...productForm.mediaUrls];
    const [item] = next.splice(draggedMediaIndex, 1);
    next.splice(index, 0, item);
    setProductForm({ ...productForm, mediaUrls: next });
    setDraggedMediaIndex(null);
    setDragOverMediaIndex(null);
  };

  const handleArticleDrop = (e: React.DragEvent, index: number) => {
    e.preventDefault();
    if (draggedArticleIndex === null || draggedArticleIndex === index) {
      setDragOverArticleIndex(null);
      setDraggedArticleIndex(null);
      return;
    }
    const next = [...productForm.articles];
    const [item] = next.splice(draggedArticleIndex, 1);
    next.splice(index, 0, item);
    setProductForm({ ...productForm, articles: next });
    setDraggedArticleIndex(null);
    setDragOverArticleIndex(null);
  };

  if (loadingCatalog) {
    return <TabSkeleton variant="grid" />;
  }

  return (
    <div className="space-y-5">
      {/* Header Bar */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="font-display text-lg font-bold text-slate-900">
            Catalog Management
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Add, duplicate, hide, or organize RayanSports categories and products
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={seeding}
            onClick={seedOfficialCatalog}
            className="bg-slate-900 text-white px-3.5 py-2 rounded-lg text-xs font-semibold hover:bg-slate-800 transition-colors inline-flex items-center gap-1.5 disabled:opacity-60"
          >
            <Database className="w-3.5 h-3.5" />
            <span>{seeding ? 'Seeding...' : 'Seed Catalog (33)'}</span>
          </button>
          <button
            type="button"
            onClick={() => openCategoryForm()}
            className="bg-white border border-slate-200 text-slate-700 px-3.5 py-2 rounded-lg text-xs font-semibold hover:bg-slate-50 transition-colors inline-flex items-center gap-1.5"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Category</span>
          </button>
          <button
            type="button"
            onClick={() => openProductForm()}
            className="bg-brand-blue text-white px-3.5 py-2 rounded-lg text-xs font-semibold hover:bg-blue-700 transition-colors inline-flex items-center gap-1.5"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Product</span>
          </button>
        </div>
      </div>

      {catalogError && (
        <div className="p-4 text-sm text-red-700 bg-red-50 border border-red-200 rounded-xl">
          {catalogError}
        </div>
      )}

      {/* Editor Drawer / Card */}
      {isFormOpen && (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="bg-slate-50 px-5 py-3.5 flex justify-between items-center border-b border-slate-200">
            <h3 className="font-display text-sm font-bold text-slate-900">
              {editingId
                ? `Edit ${viewMode === 'categories' ? 'Category' : 'Product'}`
                : `Add New ${viewMode === 'categories' ? 'Category' : 'Product'}`}
            </h3>
            <button
              type="button"
              onClick={() => setIsFormOpen(false)}
              aria-label="Close editor"
              className="text-slate-400 hover:text-slate-700 p-1 rounded-lg hover:bg-slate-200/70"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="p-5 sm:p-6">
            {viewMode === 'categories' ? (
              <form onSubmit={saveCategory} className="space-y-5">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1.5">
                      Parent Category (Optional)
                    </label>
                    <Dropdown
                      value={categoryForm.parentId}
                      onChange={(value) =>
                        setCategoryForm({ ...categoryForm, parentId: value })
                      }
                      options={[
                        { label: 'None (Main Category)', value: '' },
                        ...categories
                          .filter((c) => !editingId || c.id !== editingId)
                          .map((c) => ({ label: c.name, value: c.id })),
                      ]}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1.5">
                      Category Name *
                    </label>
                    <input
                      required
                      type="text"
                      value={categoryForm.name}
                      onChange={(e) =>
                        setCategoryForm({ ...categoryForm, name: e.target.value })
                      }
                      className="w-full border border-slate-300 rounded-lg p-2.5 text-sm focus:ring-2 focus:ring-brand-blue/30 focus:border-brand-blue outline-none"
                      placeholder="e.g. Team Sports Uniforms"
                    />
                  </div>
                  <div className="md:col-span-2">
                    <label className="block text-xs font-medium text-slate-600 mb-1.5">
                      URL Slug (auto-generated if blank)
                    </label>
                    <input
                      type="text"
                      value={categoryForm.slug}
                      onChange={(e) =>
                        setCategoryForm({
                          ...categoryForm,
                          slug: slugifyValue(e.target.value, ''),
                        })
                      }
                      className="w-full border border-slate-300 rounded-lg p-2.5 text-sm font-mono focus:ring-2 focus:ring-brand-blue/30 focus:border-brand-blue outline-none"
                      placeholder="team-sports-uniforms"
                    />
                  </div>
                  <div className="md:col-span-2">
                    <label className="block text-xs font-medium text-slate-600 mb-1.5">
                      Image Path or URL *
                    </label>
                    <div className="flex flex-col sm:flex-row gap-4">
                      <div className="flex-1 space-y-2.5">
                        <input
                          required
                          type="text"
                          value={categoryForm.image}
                          onChange={(e) =>
                            setCategoryForm({ ...categoryForm, image: e.target.value })
                          }
                          className="w-full border border-slate-300 rounded-lg p-2.5 text-sm focus:ring-2 focus:ring-brand-blue/30 focus:border-brand-blue outline-none"
                          placeholder="/images/cat-team-uniforms.jpg or https://..."
                        />
                        <MediaUploader
                          accept="image/*"
                          label="Upload Image"
                          onUploadSuccess={(url) =>
                            setCategoryForm({ ...categoryForm, image: url })
                          }
                        />
                      </div>
                      {categoryForm.image && (
                        <div className="w-28 h-28 rounded-lg border border-slate-200 overflow-hidden shrink-0 bg-slate-50">
                          <img
                            src={categoryForm.image}
                            alt="Category preview"
                            className="w-full h-full object-cover"
                            referrerPolicy="no-referrer"
                          />
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="md:col-span-2">
                    <label className="block text-xs font-medium text-slate-600 mb-1.5">
                      Description *
                    </label>
                    <textarea
                      required
                      value={categoryForm.description}
                      onChange={(e) =>
                        setCategoryForm({ ...categoryForm, description: e.target.value })
                      }
                      className="w-full border border-slate-300 rounded-lg p-2.5 text-sm focus:ring-2 focus:ring-brand-blue/30 focus:border-brand-blue outline-none"
                      rows={3}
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
                    <span>{saving ? 'Saving...' : editingId ? 'Update Category' : 'Create Category'}</span>
                  </button>
                </div>
              </form>
            ) : (
              <form onSubmit={saveProduct} className="space-y-5">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1.5">
                      Category *
                    </label>
                    <Dropdown
                      value={productForm.categoryId}
                      onChange={(value) =>
                        setProductForm({ ...productForm, categoryId: value })
                      }
                      options={[
                        { label: 'Select a category', value: '' },
                        ...categories.map((c) => ({ label: c.name, value: c.id })),
                      ]}
                      className="w-full"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1.5">
                      Product Name *
                    </label>
                    <input
                      required
                      type="text"
                      value={productForm.name}
                      onChange={(e) =>
                        setProductForm({ ...productForm, name: e.target.value })
                      }
                      className="w-full border border-slate-300 rounded-lg p-2.5 text-sm focus:ring-2 focus:ring-brand-blue/30 focus:border-brand-blue outline-none"
                      placeholder="e.g. American Football Uniforms"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1.5">
                      URL Slug (auto-generated if blank)
                    </label>
                    <input
                      type="text"
                      value={productForm.slug}
                      onChange={(e) =>
                        setProductForm({
                          ...productForm,
                          slug: slugifyValue(e.target.value, ''),
                        })
                      }
                      className="w-full border border-slate-300 rounded-lg p-2.5 text-sm font-mono focus:ring-2 focus:ring-brand-blue/30 focus:border-brand-blue outline-none"
                      placeholder="american-football-uniforms"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1.5">
                        SKU Code
                      </label>
                      <input
                        type="text"
                        value={productForm.sku}
                        onChange={(e) =>
                          setProductForm({ ...productForm, sku: e.target.value })
                        }
                        className="w-full border border-slate-300 rounded-lg p-2.5 text-sm font-mono focus:ring-2 focus:ring-brand-blue/30 focus:border-brand-blue outline-none"
                        placeholder="RS-AFU-01"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1.5">
                        Price (Optional)
                      </label>
                      <input
                        type="text"
                        value={productForm.price}
                        onChange={(e) =>
                          setProductForm({ ...productForm, price: e.target.value })
                        }
                        className="w-full border border-slate-300 rounded-lg p-2.5 text-sm focus:ring-2 focus:ring-brand-blue/30 focus:border-brand-blue outline-none"
                        placeholder="MOQ / $45.00"
                      />
                    </div>
                  </div>

                  <div className="md:col-span-2 bg-slate-50 border border-slate-200 rounded-xl p-4 flex items-center justify-between gap-4">
                    <div>
                      <p className="text-sm font-semibold text-slate-900">
                        Visible on Storefront
                      </p>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Turn off to keep this product as a hidden draft.
                      </p>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={productForm.isActive}
                      onClick={() =>
                        setProductForm({ ...productForm, isActive: !productForm.isActive })
                      }
                      className={`relative w-11 h-6 rounded-full transition-colors ${
                        productForm.isActive ? 'bg-brand-blue' : 'bg-slate-300'
                      }`}
                    >
                      <span
                        className={`block w-4 h-4 rounded-full bg-white transition-transform transform ${
                          productForm.isActive ? 'translate-x-6' : 'translate-x-1'
                        }`}
                      />
                    </button>
                  </div>

                  <div className="md:col-span-2">
                    <label className="block text-xs font-medium text-slate-600 mb-1.5">
                      Primary Image Path or URL *
                    </label>
                    <div className="flex flex-col sm:flex-row gap-4">
                      <div className="flex-1 space-y-2.5">
                        <input
                          required
                          type="text"
                          value={productForm.image}
                          onChange={(e) =>
                            setProductForm({ ...productForm, image: e.target.value })
                          }
                          className="w-full border border-slate-300 rounded-lg p-2.5 text-sm focus:ring-2 focus:ring-brand-blue/30 focus:border-brand-blue outline-none"
                          placeholder="/images/... or https://..."
                        />
                        <MediaUploader
                          accept="image/*"
                          label="Upload Primary Image"
                          onUploadSuccess={(url) =>
                            setProductForm({ ...productForm, image: url })
                          }
                        />
                      </div>
                      {productForm.image && (
                        <div className="w-28 h-28 rounded-lg border border-slate-200 overflow-hidden shrink-0 bg-slate-50">
                          <img
                            src={productForm.image}
                            alt="Product preview"
                            className="w-full h-full object-cover"
                            referrerPolicy="no-referrer"
                          />
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="md:col-span-2">
                    <label className="block text-xs font-medium text-slate-600 mb-1.5">
                      Video URL (Optional)
                    </label>
                    <input
                      type="text"
                      value={productForm.videoUrl}
                      onChange={(e) =>
                        setProductForm({ ...productForm, videoUrl: e.target.value })
                      }
                      className="w-full border border-slate-300 rounded-lg p-2.5 text-sm mb-2.5 focus:ring-2 focus:ring-brand-blue/30 focus:border-brand-blue outline-none"
                      placeholder="YouTube or uploaded video link..."
                    />
                    <MediaUploader
                      accept="video/*"
                      label="Upload Video"
                      onUploadSuccess={(url) =>
                        setProductForm({ ...productForm, videoUrl: url })
                      }
                    />
                  </div>

                  <div className="md:col-span-2">
                    <label className="block text-xs font-medium text-slate-600 mb-1.5">
                      Description *
                    </label>
                    <textarea
                      required
                      value={productForm.description}
                      onChange={(e) =>
                        setProductForm({ ...productForm, description: e.target.value })
                      }
                      className="w-full border border-slate-300 rounded-lg p-2.5 text-sm focus:ring-2 focus:ring-brand-blue/30 focus:border-brand-blue outline-none"
                      rows={3}
                    />
                  </div>

                  {/* Additional Gallery Media */}
                  <div className="md:col-span-2 bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-slate-700">
                        Gallery Images (Drag handle to reorder)
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setProductForm({
                            ...productForm,
                            mediaUrls: [...productForm.mediaUrls, ''],
                          })
                        }
                        className="text-xs font-semibold text-brand-blue hover:underline"
                      >
                        + Add Image
                      </button>
                    </div>
                    {productForm.mediaUrls.map((media, idx) => (
                      <div
                        key={idx}
                        draggable
                        onDragStart={(e) => {
                          setDraggedMediaIndex(idx);
                          e.dataTransfer.effectAllowed = 'move';
                        }}
                        onDragOver={(e) => {
                          e.preventDefault();
                          if (dragOverMediaIndex !== idx) setDragOverMediaIndex(idx);
                        }}
                        onDrop={(e) => handleMediaDrop(e, idx)}
                        onDragEnd={() => {
                          setDraggedMediaIndex(null);
                          setDragOverMediaIndex(null);
                        }}
                        className={`flex gap-2.5 items-center bg-white p-2.5 rounded-lg border ${
                          dragOverMediaIndex === idx
                            ? 'border-brand-blue border-dashed bg-blue-50/40'
                            : 'border-slate-200'
                        }`}
                      >
                        <GripVertical className="w-4 h-4 text-slate-300 cursor-grab shrink-0" />
                        <input
                          type="text"
                          value={media}
                          onChange={(e) => {
                            const next = [...productForm.mediaUrls];
                            next[idx] = e.target.value;
                            setProductForm({ ...productForm, mediaUrls: next });
                          }}
                          placeholder="/images/... or https://..."
                          className="flex-1 text-sm border border-slate-200 rounded-md px-3 py-1.5 outline-none focus:border-brand-blue"
                        />
                        {productForm.mediaUrls.length > 1 && (
                          <button
                            type="button"
                            onClick={() =>
                              setProductForm({
                                ...productForm,
                                mediaUrls: productForm.mediaUrls.filter((_, i) => i !== idx),
                              })
                            }
                            aria-label="Remove image"
                            className="p-1.5 text-red-500 hover:bg-red-50 rounded"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>

                  {/* Features */}
                  <div className="md:col-span-2 bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-slate-700">
                        Key Features / Highlights
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setProductForm({
                            ...productForm,
                            features: [...productForm.features, ''],
                          })
                        }
                        className="text-xs font-semibold text-brand-blue hover:underline"
                      >
                        + Add Feature
                      </button>
                    </div>
                    {productForm.features.map((feature, idx) => (
                      <div key={idx} className="flex gap-2 items-center">
                        <span className="font-mono tabular-nums text-xs text-slate-400 w-5 text-right">
                          {idx + 1}.
                        </span>
                        <input
                          type="text"
                          value={feature}
                          onChange={(e) => {
                            const next = [...productForm.features];
                            next[idx] = e.target.value;
                            setProductForm({ ...productForm, features: next });
                          }}
                          placeholder="e.g. 100% Polyester Dri-Fit"
                          className="flex-1 bg-white border border-slate-200 rounded-lg px-3 py-2 text-sm outline-none focus:border-brand-blue"
                        />
                        {productForm.features.length > 1 && (
                          <button
                            type="button"
                            onClick={() =>
                              setProductForm({
                                ...productForm,
                                features: productForm.features.filter((_, i) => i !== idx),
                              })
                            }
                            aria-label="Remove feature"
                            className="p-1.5 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>

                  {/* Articles / Variations */}
                  <div className="md:col-span-2 bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-slate-700">
                        Colorways / Variations (Optional)
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setProductForm({
                            ...productForm,
                            articles: [
                              ...productForm.articles,
                              { articleNumber: '', name: '', color: '', image: '' },
                            ],
                          })
                        }
                        className="text-xs font-semibold text-brand-blue hover:underline"
                      >
                        + Add Variation
                      </button>
                    </div>
                    {productForm.articles.length === 0 ? (
                      <p className="text-xs text-slate-500 text-center py-3 border border-dashed border-slate-200 rounded-lg bg-white">
                        No variations added yet.
                      </p>
                    ) : (
                      productForm.articles.map((article, idx) => (
                        <div
                          key={idx}
                          draggable
                          onDragStart={(e) => {
                            setDraggedArticleIndex(idx);
                            e.dataTransfer.effectAllowed = 'move';
                          }}
                          onDragOver={(e) => {
                            e.preventDefault();
                            if (dragOverArticleIndex !== idx) setDragOverArticleIndex(idx);
                          }}
                          onDrop={(e) => handleArticleDrop(e, idx)}
                          onDragEnd={() => {
                            setDraggedArticleIndex(null);
                            setDragOverArticleIndex(null);
                          }}
                          className={`bg-white p-3.5 rounded-lg border space-y-3 ${
                            dragOverArticleIndex === idx
                              ? 'border-brand-blue border-dashed bg-blue-50/40'
                              : 'border-slate-200'
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500">
                              <GripVertical className="w-3.5 h-3.5 cursor-grab" />
                              Variation #{idx + 1}
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                setProductForm({
                                  ...productForm,
                                  articles: productForm.articles.filter((_, i) => i !== idx),
                                })
                              }
                              className="p-1 text-red-500 hover:bg-red-50 rounded"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                            <input
                              required
                              type="text"
                              value={article.articleNumber}
                              onChange={(e) => {
                                const next = [...productForm.articles];
                                next[idx] = { ...next[idx], articleNumber: e.target.value };
                                setProductForm({ ...productForm, articles: next });
                              }}
                              placeholder="Code (e.g. RS-001)"
                              className="border border-slate-200 rounded-md px-2.5 py-2 text-xs font-mono"
                            />
                            <input
                              required
                              type="text"
                              value={article.name}
                              onChange={(e) => {
                                const next = [...productForm.articles];
                                next[idx] = { ...next[idx], name: e.target.value };
                                setProductForm({ ...productForm, articles: next });
                              }}
                              placeholder="Name (e.g. Away Kit)"
                              className="border border-slate-200 rounded-md px-2.5 py-2 text-xs"
                            />
                            <input
                              type="text"
                              value={article.color}
                              onChange={(e) => {
                                const next = [...productForm.articles];
                                next[idx] = { ...next[idx], color: e.target.value };
                                setProductForm({ ...productForm, articles: next });
                              }}
                              placeholder="Color (e.g. Royal Blue)"
                              className="border border-slate-200 rounded-md px-2.5 py-2 text-xs"
                            />
                          </div>
                          <input
                            required
                            type="text"
                            value={article.image}
                            onChange={(e) => {
                              const next = [...productForm.articles];
                              next[idx] = { ...next[idx], image: e.target.value };
                              setProductForm({ ...productForm, articles: next });
                            }}
                            placeholder="Image path or URL"
                            className="w-full border border-slate-200 rounded-md px-2.5 py-2 text-xs"
                          />
                        </div>
                      ))
                    )}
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
                    <span>{saving ? 'Saving...' : editingId ? 'Update Product' : 'Create Product'}</span>
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Categories Sidebar + Product Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-5">
        <div className="lg:col-span-1 border border-slate-200 rounded-xl p-4 h-min bg-white">
          <div className="flex justify-between items-center mb-3 px-1">
            <h3 className="text-xs font-semibold text-slate-500">Categories</h3>
            <span className="font-mono tabular-nums text-xs bg-slate-100 text-slate-600 px-2 py-0.5 rounded-md">
              {categories.length}
            </span>
          </div>

          <ul className="space-y-1 text-sm">
            <li>
              <button
                type="button"
                onClick={() => setSelectedCategory('all')}
                className={`w-full px-3 py-2.5 rounded-lg flex justify-between items-center font-medium transition-colors ${
                  selectedCategory === 'all'
                    ? 'bg-brand-blue text-white'
                    : 'text-slate-700 hover:bg-slate-50'
                }`}
              >
                <span>All Products</span>
                <span
                  className={`font-mono tabular-nums text-xs ${
                    selectedCategory === 'all' ? 'text-white/80' : 'text-slate-400'
                  }`}
                >
                  {products.length}
                </span>
              </button>
            </li>

            <div className="h-px bg-slate-100 my-2" />

            {categories.length === 0 ? (
              <li className="text-center p-4 text-xs text-slate-500 border border-dashed border-slate-200 rounded-lg">
                No categories yet. Click &ldquo;Seed Catalog&rdquo; or &ldquo;+ Category&rdquo;.
              </li>
            ) : (
              categories.map((cat) => {
                const isSelected = selectedCategory === cat.id;
                return (
                  <li key={cat.id} className="group relative">
                    <button
                      type="button"
                      onClick={() => setSelectedCategory(cat.id)}
                      className={`w-full px-3 py-2.5 rounded-lg flex justify-between items-center text-left font-medium transition-colors pr-16 ${
                        isSelected
                          ? 'bg-brand-blue text-white'
                          : 'text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <span className="truncate">{cat.name}</span>
                      <span
                        className={`font-mono tabular-nums text-xs shrink-0 ${
                          isSelected ? 'text-white/80' : 'text-slate-400'
                        }`}
                      >
                        {categoryCounts.get(cat.id) || 0}
                      </span>
                    </button>

                    <div
                      className={`absolute right-1.5 top-1/2 -translate-y-1/2 flex items-center gap-0.5 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity ${
                        isSelected ? 'text-white' : 'text-slate-400'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => openCategoryForm(cat)}
                        className="p-1 hover:bg-black/10 rounded"
                        title="Edit category"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteCategory(cat)}
                        className="p-1 hover:bg-black/10 hover:text-red-500 rounded"
                        title="Delete category"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </li>
                );
              })
            )}
          </ul>
        </div>

        <div className="lg:col-span-3 space-y-4">
          {/* Filters Toolbar */}
          <div className="bg-white border border-slate-200 rounded-xl p-3.5 flex flex-col md:flex-row justify-between items-stretch md:items-center gap-3">
            <div className="relative flex-1 max-w-sm">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                placeholder="Search name, SKU, or slug..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-8 py-2 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-brand-blue/30 focus:border-brand-blue outline-none"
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

            <div className="flex flex-wrap items-center gap-2">
              <div className="flex bg-slate-100 p-0.5 rounded-lg text-xs font-semibold">
                {(['all', 'active', 'hidden'] as const).map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setStatusFilter(st)}
                    className={`px-2.5 py-1.5 rounded-md capitalize transition-colors ${
                      statusFilter === st
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>

              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as 'newest' | 'name' | 'sku')}
                aria-label="Sort products"
                className="px-2.5 py-2 border border-slate-200 rounded-lg text-xs font-semibold text-slate-700 bg-white focus:outline-none focus:border-brand-blue"
              >
                <option value="newest">Sort: Newest</option>
                <option value="name">Sort: Name A–Z</option>
                <option value="sku">Sort: SKU</option>
              </select>

              <button
                type="button"
                onClick={() => {
                  if (!filteredProducts.length) {
                    showError('No products match your filter to export.');
                    return;
                  }
                  const exportData = filteredProducts.map((p) => ({
                    ProductID: p.id,
                    Name: p.name,
                    SKU: p.sku || '',
                    Status: p.isActive === false ? 'Hidden' : 'Active',
                    Category: categoryMap.get(p.categoryId)?.name || 'Uncategorized',
                    Description: p.description,
                    Features: (p.features || []).join('; '),
                  }));
                  exportToCSV(exportData, `rayansports-products-${Date.now()}.csv`);
                  success(`Exported ${exportData.length} products to CSV.`);
                }}
                className="px-3 py-2 bg-slate-900 text-white hover:bg-brand-blue rounded-lg text-xs font-semibold transition-colors inline-flex items-center gap-1.5"
              >
                <Download className="w-3.5 h-3.5" />
                <span>CSV</span>
              </button>
            </div>
          </div>

          {filteredProducts.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-xl text-center p-14">
              <ImageIcon className="w-10 h-10 text-slate-300 mx-auto mb-3" />
              <h3 className="text-sm font-semibold text-slate-900 mb-1">No Products Found</h3>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                {searchQuery || statusFilter !== 'all'
                  ? 'Try clearing your search or status filter.'
                  : 'Seed the official 33-product RayanSports catalog or create a custom product.'}
              </p>
              {!searchQuery && statusFilter === 'all' && (
                <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
                  <button
                    type="button"
                    disabled={seeding}
                    onClick={seedOfficialCatalog}
                    className="bg-slate-900 text-white text-xs font-semibold px-4 py-2 rounded-lg hover:bg-slate-800"
                  >
                    {seeding ? 'Seeding...' : 'Seed Official Catalog (33)'}
                  </button>
                  <button
                    type="button"
                    onClick={() => openProductForm()}
                    className="text-brand-blue text-xs font-semibold border border-brand-blue px-4 py-2 rounded-lg hover:bg-brand-blue hover:text-white transition-colors"
                  >
                    Create Product
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
              {filteredProducts.map((product) => {
                const cat = categoryMap.get(product.categoryId);
                const isActive = product.isActive !== false;
                const liveHref = cat ? `/products/${cat.slug}/${product.slug}` : '/products';

                return (
                  <div
                    key={product.id}
                    className={`bg-white border rounded-xl overflow-hidden transition-colors flex flex-col ${
                      isActive
                        ? 'border-slate-200 hover:border-brand-blue/40'
                        : 'border-slate-200/80 opacity-85'
                    }`}
                  >
                    <div className="aspect-[4/3] bg-slate-100 relative overflow-hidden">
                      <img
                        src={product.image}
                        alt={product.name}
                        loading="lazy"
                        className="w-full h-full object-cover"
                        referrerPolicy="no-referrer"
                      />
                      <span
                        className={`absolute top-2.5 left-2.5 px-2 py-0.5 rounded text-[11px] font-semibold ${
                          isActive
                            ? 'bg-emerald-600 text-white'
                            : 'bg-slate-800 text-white'
                        }`}
                      >
                        {isActive ? 'Active' : 'Hidden'}
                      </span>
                    </div>

                    <div className="p-4 flex-1 flex flex-col">
                      <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500 mb-1">
                        <span className="truncate font-medium text-brand-blue">
                          {cat?.name || 'Uncategorized'}
                        </span>
                        {product.sku && (
                          <span className="font-mono tabular-nums shrink-0 text-slate-400">
                            {product.sku}
                          </span>
                        )}
                      </div>

                      <h3 className="font-display font-bold text-slate-900 text-sm leading-snug mb-1.5">
                        {product.name}
                      </h3>
                      <p className="text-xs text-slate-500 line-clamp-2 mb-4">
                        {product.description}
                      </p>

                      <div className="mt-auto pt-3 border-t border-slate-100 flex items-center justify-between gap-1">
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => openProductForm(product)}
                            title="Edit product"
                            className="p-1.5 text-slate-600 hover:text-brand-blue hover:bg-blue-50 rounded-lg transition-colors"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            disabled={togglingId === product.id}
                            onClick={() => toggleProductVisibility(product)}
                            title={isActive ? 'Hide from storefront' : 'Show on storefront'}
                            className="p-1.5 text-slate-600 hover:text-amber-600 hover:bg-amber-50 rounded-lg transition-colors disabled:opacity-50"
                          >
                            {isActive ? (
                              <EyeOff className="w-4 h-4" />
                            ) : (
                              <Eye className="w-4 h-4" />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => duplicateProduct(product)}
                            title="Duplicate product"
                            className="p-1.5 text-slate-600 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg transition-colors"
                          >
                            <Copy className="w-4 h-4" />
                          </button>
                          <a
                            href={liveHref}
                            target="_blank"
                            rel="noopener noreferrer"
                            title="View live product page"
                            className="p-1.5 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors"
                          >
                            <ExternalLink className="w-4 h-4" />
                          </a>
                        </div>

                        <button
                          type="button"
                          onClick={() => handleDeleteProduct(product)}
                          title="Delete product"
                          className="p-1.5 text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}