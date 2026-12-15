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
  orderBy,
  limit,
  serverTimestamp,
} from 'firebase/firestore';
import { db } from '@/lib/firebase';
import {
  OFFICIAL_CATEGORIES,
  OFFICIAL_PRODUCTS,
} from '@/lib/categories-data';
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
  AlertCircle,
} from 'lucide-react';
import MediaUploader from './MediaUploader';
import Dropdown from './Dropdown';

interface ArticleDraft {
  articleNumber: string;
  name: string;
  color: string;
  image: string;
}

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

interface CategoryRecord {
  id: string;
  parentId?: string;
  name: string;
  slug: string;
  image: string;
  description: string;
  createdAt?: unknown;
}

interface ProductRecord {
  id: string;
  categoryId: string;
  name: string;
  slug: string;
  image: string;
  videoUrl?: string;
  mediaUrls?: string[];
  description: string;
  features?: string[];
  price?: string;
  sku?: string;
  isActive?: boolean;
  articles?: ArticleDraft[];
  createdAt?: unknown;
}

export default function ProductsTab() {
  const [categories, setCategories] = useState<CategoryRecord[]>([]);
  const [products, setProducts] = useState<ProductRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [seeding, setSeeding] = useState(false);

  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Inline notices and delete confirmations (no window.alert / window.confirm)
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [confirmDeleteCategoryId, setConfirmDeleteCategoryId] = useState<string | null>(null);
  const [confirmDeleteProductId, setConfirmDeleteProductId] = useState<string | null>(null);

  // Forms
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [viewMode, setViewMode] = useState<'products' | 'categories'>('products');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const initialCategoryState = { parentId: '', name: '', slug: '', image: '', description: '' };
  const [categoryForm, setCategoryForm] = useState(initialCategoryState);

  const initialProductState: ProductFormState = {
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
  const [productForm, setProductForm] = useState<ProductFormState>(initialProductState);

  const [draggedMediaIndex, setDraggedMediaIndex] = useState<number | null>(null);
  const [dragOverMediaIndex, setDragOverMediaIndex] = useState<number | null>(null);
  const [draggedArticleIndex, setDraggedArticleIndex] = useState<number | null>(null);
  const [dragOverArticleIndex, setDragOverArticleIndex] = useState<number | null>(null);

  useEffect(() => {
    const qCategories = query(
      collection(db, 'categories'),
      orderBy('name', 'asc'),
      limit(50)
    );
    const unSubCategories = onSnapshot(
      qCategories,
      (snapshot) => {
        setCategories(
          snapshot.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<CategoryRecord, 'id'>) }))
        );
      },
      (error) => {
        try {
          handleFirestoreError(error, OperationType.LIST, 'categories');
        } catch (err) {
          setNotice({
            type: 'error',
            message: err instanceof Error ? err.message : 'Unable to load categories.',
          });
        }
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
          snapshot.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ProductRecord, 'id'>) }))
        );
        setLoading(false);
      },
      (error) => {
        setLoading(false);
        try {
          handleFirestoreError(error, OperationType.LIST, 'products');
        } catch (err) {
          setNotice({
            type: 'error',
            message: err instanceof Error ? err.message : 'Unable to load products.',
          });
        }
      }
    );

    return () => {
      unSubCategories();
      unSubProducts();
    };
  }, []);

  const showNotice = (type: 'success' | 'error', message: string) => {
    setNotice({ type, message });
    setTimeout(() => {
      setNotice((current) => (current?.message === message ? null : current));
    }, 5000);
  };

  const generateSlug = (name: string) => {
    return name
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)+/g, '') || 'item';
  };

  const openCategoryForm = (category?: CategoryRecord) => {
    setNotice(null);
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
      setCategoryForm(initialCategoryState);
    }
    setViewMode('categories');
    setIsFormOpen(true);
  };

  const openProductForm = (product?: ProductRecord) => {
    setNotice(null);
    if (product) {
      setEditingId(product.id);
      setProductForm({
        categoryId: product.categoryId,
        name: product.name,
        slug: product.slug,
        image: product.image || '',
        videoUrl: product.videoUrl || '',
        mediaUrls: product.mediaUrls && product.mediaUrls.length ? product.mediaUrls : [''],
        description: product.description || '',
        features: product.features && product.features.length ? product.features : [''],
        price: product.price || '',
        sku: product.sku || '',
        isActive: product.isActive !== undefined ? product.isActive : true,
        articles: product.articles && product.articles.length ? product.articles : [],
      });
    } else {
      setEditingId(null);
      setProductForm({
        ...initialProductState,
        categoryId:
          selectedCategory !== 'all'
            ? selectedCategory
            : categories[0]?.id || '',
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
      const slug = generateSlug(categoryForm.slug || categoryForm.name);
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
        showNotice('success', `Category "${categoryForm.name.trim()}" updated.`);
      } else {
        await setDoc(doc(db, 'categories', id), {
          ...baseFields,
          createdAt: serverTimestamp(),
        });
        showNotice('success', `Category "${categoryForm.name.trim()}" created.`);
      }
      setIsFormOpen(false);
    } catch (error) {
      try {
        handleFirestoreError(error, OperationType.WRITE, 'categories');
      } catch (err) {
        showNotice(
          'error',
          err instanceof Error ? err.message : 'Failed to save category.'
        );
      }
    } finally {
      setSaving(false);
    }
  };

  const saveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!productForm.categoryId) {
      showNotice('error', 'Please select a category before saving this product.');
      return;
    }

    setSaving(true);
    try {
      const id = editingId || `prod-${Date.now()}`;
      const slug = generateSlug(productForm.slug || productForm.name);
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
        showNotice('success', `Product "${productForm.name.trim()}" updated.`);
      } else {
        await setDoc(doc(db, 'products', id), {
          ...payload,
          createdAt: serverTimestamp(),
        });
        showNotice('success', `Product "${productForm.name.trim()}" created.`);
      }
      setIsFormOpen(false);
    } catch (error) {
      try {
        handleFirestoreError(error, OperationType.WRITE, 'products');
      } catch (err) {
        showNotice(
          'error',
          err instanceof Error ? err.message : 'Failed to save product.'
        );
      }
    } finally {
      setSaving(false);
    }
  };

  const deleteCategory = async (id: string, name: string) => {
    if (
      products.some((p) => p.categoryId === id) ||
      categories.some((c) => c.parentId === id)
    ) {
      setConfirmDeleteCategoryId(null);
      showNotice(
        'error',
        `Cannot delete "${name}" while products or sub-categories still belong to it.`
      );
      return;
    }

    try {
      await deleteDoc(doc(db, 'categories', id));
      if (selectedCategory === id) setSelectedCategory('all');
      setConfirmDeleteCategoryId(null);
      showNotice('success', `Deleted category "${name}".`);
    } catch (error) {
      try {
        handleFirestoreError(error, OperationType.DELETE, `categories/${id}`);
      } catch (err) {
        showNotice(
          'error',
          err instanceof Error ? err.message : 'Failed to delete category.'
        );
      }
    }
  };

  const deleteProduct = async (id: string, name: string) => {
    try {
      await deleteDoc(doc(db, 'products', id));
      setConfirmDeleteProductId(null);
      showNotice('success', `Deleted product "${name}".`);
    } catch (error) {
      try {
        handleFirestoreError(error, OperationType.DELETE, `products/${id}`);
      } catch (err) {
        showNotice(
          'error',
          err instanceof Error ? err.message : 'Failed to delete product.'
        );
      }
    }
  };

  const seedOfficialCatalog = async () => {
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

      showNotice(
        'success',
        `Seeded ${OFFICIAL_CATEGORIES.length} official categories and ${OFFICIAL_PRODUCTS.length} products into Firestore.`
      );
    } catch (error) {
      try {
        handleFirestoreError(error, OperationType.WRITE, 'products');
      } catch (err) {
        showNotice(
          'error',
          err instanceof Error ? err.message : 'Failed to seed official catalog.'
        );
      }
    } finally {
      setSeeding(false);
    }
  };

  const duplicateProduct = (product: ProductRecord, evt: React.MouseEvent) => {
    evt.stopPropagation();
    setNotice(null);
    setViewMode('products');
    setIsFormOpen(true);
    setEditingId(null);
    setProductForm({
      categoryId: product.categoryId,
      name: `${product.name} (Copy)`,
      slug: generateSlug(`${product.name} Copy`),
      image: product.image || '',
      videoUrl: product.videoUrl || '',
      mediaUrls:
        product.mediaUrls && product.mediaUrls.length ? product.mediaUrls : [''],
      description: product.description || '',
      features:
        product.features && product.features.length ? product.features : [''],
      price: product.price || '',
      sku: product.sku ? `${product.sku}-COPY` : '',
      isActive: false,
      articles: product.articles ? [...product.articles] : [],
    });
  };

  const handleFeatureChange = (index: number, value: string) => {
    const next = [...productForm.features];
    next[index] = value;
    setProductForm({ ...productForm, features: next });
  };

  const addFeature = () =>
    setProductForm({ ...productForm, features: [...productForm.features, ''] });
  const removeFeature = (index: number) =>
    setProductForm({
      ...productForm,
      features: productForm.features.filter((_, i) => i !== index),
    });

  const handleArticleChange = (index: number, field: keyof ArticleDraft, value: string) => {
    const next = [...productForm.articles];
    next[index] = { ...next[index], [field]: value };
    setProductForm({ ...productForm, articles: next });
  };

  const addArticle = () =>
    setProductForm({
      ...productForm,
      articles: [
        ...productForm.articles,
        { articleNumber: '', name: '', color: '', image: '' },
      ],
    });
  const removeArticle = (index: number) =>
    setProductForm({
      ...productForm,
      articles: productForm.articles.filter((_, i) => i !== index),
    });

  const handleMediaChange = (index: number, value: string) => {
    const next = [...productForm.mediaUrls];
    next[index] = value;
    setProductForm({ ...productForm, mediaUrls: next });
  };

  const addMedia = () =>
    setProductForm({ ...productForm, mediaUrls: [...productForm.mediaUrls, ''] });
  const removeMedia = (index: number) =>
    setProductForm({
      ...productForm,
      mediaUrls: productForm.mediaUrls.filter((_, i) => i !== index),
    });

  const handleArticleDragStart = (e: React.DragEvent, index: number) => {
    setDraggedArticleIndex(index);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleArticleDragOver = (e: React.DragEvent, index: number) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (dragOverArticleIndex !== index) {
      setDragOverArticleIndex(index);
    }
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

  const handleArticleDragEnd = () => {
    setDraggedArticleIndex(null);
    setDragOverArticleIndex(null);
  };

  const handleMediaDragStart = (e: React.DragEvent, index: number) => {
    setDraggedMediaIndex(index);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleMediaDragOver = (e: React.DragEvent, index: number) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (dragOverMediaIndex !== index) {
      setDragOverMediaIndex(index);
    }
  };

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

  const handleMediaDragEnd = () => {
    setDraggedMediaIndex(null);
    setDragOverMediaIndex(null);
  };

  const filteredProducts = products.filter((p) => {
    if (selectedCategory !== 'all' && p.categoryId !== selectedCategory) return false;
    if (searchQuery && !p.name.toLowerCase().includes(searchQuery.toLowerCase())) {
      return false;
    }
    return true;
  });

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-2 gap-4">
        <div>
          <h2 className="text-xl font-black uppercase tracking-widest text-slate-900 leading-none">
            Catalog Management
          </h2>
          <p className="text-xs font-bold text-slate-500 mt-1 uppercase tracking-widest">
            Manage RayanSports categories and products
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={seeding}
            onClick={seedOfficialCatalog}
            className="bg-slate-900 border-2 border-slate-900 text-white px-4 py-2.5 rounded-lg text-xs font-black uppercase tracking-widest hover:bg-slate-800 transition shadow-sm flex items-center gap-2 disabled:opacity-60"
          >
            <Database className="w-3.5 h-3.5" />
            {seeding ? 'Seeding...' : 'Seed Official Catalog (33)'}
          </button>
          <button
            type="button"
            onClick={() => openCategoryForm()}
            className="bg-white border-2 border-slate-200 text-slate-700 px-4 py-2.5 rounded-lg text-xs font-black uppercase tracking-widest hover:border-slate-300 hover:bg-slate-50 transition shadow-sm flex items-center gap-2"
          >
            <Plus className="w-3.5 h-3.5" /> Category
          </button>
          <button
            type="button"
            onClick={() => openProductForm()}
            className="bg-brand-blue border-2 border-brand-blue text-white px-4 py-2.5 rounded-lg text-xs font-black uppercase tracking-widest hover:bg-blue-700 hover:border-blue-700 transition shadow-sm flex items-center gap-2"
          >
            <Plus className="w-3.5 h-3.5" /> Product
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
            aria-label="Dismiss notice"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {isFormOpen ? (
        <div className="bg-white border border-slate-200 rounded-2xl shadow-xl overflow-hidden mb-8 border-b-4 border-b-brand-blue">
          <div className="bg-slate-50 px-6 py-4 flex justify-between items-center border-b border-slate-200">
            <h3 className="text-sm font-black uppercase tracking-widest text-slate-800">
              {editingId
                ? `Edit ${viewMode === 'categories' ? 'Category' : 'Product'}`
                : `Add New ${viewMode === 'categories' ? 'Category' : 'Product'}`}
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
            {viewMode === 'categories' ? (
              <form onSubmit={saveCategory} className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-[10px] font-black uppercase tracking-widest text-slate-500 mb-2">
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
                    <label className="block text-[10px] font-black uppercase tracking-widest text-slate-500 mb-2">
                      Category Name
                    </label>
                    <input
                      required
                      type="text"
                      value={categoryForm.name}
                      onChange={(e) =>
                        setCategoryForm({ ...categoryForm, name: e.target.value })
                      }
                      className="w-full border border-slate-300 rounded-lg p-3 text-sm focus:ring-2 focus:ring-brand-blue focus:border-brand-blue outline-none transition-all"
                      placeholder="e.g. Team Sports Uniforms"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-black uppercase tracking-widest text-slate-500 mb-2">
                      URL Slug
                    </label>
                    <input
                      type="text"
                      value={categoryForm.slug}
                      onChange={(e) =>
                        setCategoryForm({
                          ...categoryForm,
                          slug: generateSlug(e.target.value),
                        })
                      }
                      className="w-full border border-slate-300 rounded-lg p-3 text-sm focus:ring-2 focus:ring-brand-blue focus:border-brand-blue outline-none transition-all placeholder:text-slate-300"
                      placeholder="team-sports-uniforms (auto-generated)"
                    />
                  </div>
                  <div className="md:col-span-2">
                    <label className="block text-[10px] font-black uppercase tracking-widest text-slate-500 mb-2">
                      Image Path or URL
                    </label>
                    <div className="flex gap-4">
                      <div className="flex-1">
                        <input
                          required
                          type="text"
                          value={categoryForm.image}
                          onChange={(e) =>
                            setCategoryForm({ ...categoryForm, image: e.target.value })
                          }
                          className="w-full border border-slate-300 rounded-lg p-3 text-sm focus:ring-2 focus:ring-brand-blue outline-none transition-all mb-3"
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
                        <div className="w-32 h-32 rounded-lg border border-slate-200 overflow-hidden flex-shrink-0 bg-slate-50">
                          <img
                            src={categoryForm.image}
                            alt="Preview"
                            className="w-full h-full object-cover"
                            referrerPolicy="no-referrer"
                          />
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="md:col-span-2">
                    <label className="block text-[10px] font-black uppercase tracking-widest text-slate-500 mb-2">
                      Description
                    </label>
                    <textarea
                      required
                      value={categoryForm.description}
                      onChange={(e) =>
                        setCategoryForm({
                          ...categoryForm,
                          description: e.target.value,
                        })
                      }
                      className="w-full border border-slate-300 rounded-lg p-3 text-sm focus:ring-2 focus:ring-brand-blue outline-none transition-all"
                      rows={3}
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
                    {saving
                      ? 'Saving...'
                      : `${editingId ? 'Update' : 'Create'} Category`}
                  </button>
                </div>
              </form>
            ) : (
              <form onSubmit={saveProduct} className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-[10px] font-black uppercase tracking-widest text-slate-500 mb-2">
                      Category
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
                    <label className="block text-[10px] font-black uppercase tracking-widest text-slate-500 mb-2">
                      Product Name
                    </label>
                    <input
                      required
                      type="text"
                      value={productForm.name}
                      onChange={(e) =>
                        setProductForm({ ...productForm, name: e.target.value })
                      }
                      className="w-full border border-slate-300 rounded-lg p-3 text-sm focus:ring-2 focus:ring-brand-blue focus:border-brand-blue outline-none transition-all"
                      placeholder="e.g. American Football Uniforms"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-black uppercase tracking-widest text-slate-500 mb-2">
                      URL Slug
                    </label>
                    <input
                      type="text"
                      value={productForm.slug}
                      onChange={(e) =>
                        setProductForm({
                          ...productForm,
                          slug: generateSlug(e.target.value),
                        })
                      }
                      className="w-full border border-slate-300 rounded-lg p-3 text-sm focus:ring-2 focus:ring-brand-blue outline-none transition-all placeholder:text-slate-300"
                      placeholder="american-football-uniforms"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-black uppercase tracking-widest text-slate-500 mb-2">
                      Price (Optional)
                    </label>
                    <input
                      type="text"
                      value={productForm.price}
                      onChange={(e) =>
                        setProductForm({ ...productForm, price: e.target.value })
                      }
                      className="w-full border border-slate-300 rounded-lg p-3 text-sm focus:ring-2 focus:ring-brand-blue outline-none transition-all placeholder:text-slate-300"
                      placeholder="e.g. $45.00"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-black uppercase tracking-widest text-slate-500 mb-2">
                      SKU / Product Code
                    </label>
                    <input
                      type="text"
                      value={productForm.sku}
                      onChange={(e) =>
                        setProductForm({ ...productForm, sku: e.target.value })
                      }
                      className="w-full border border-slate-300 rounded-lg p-3 text-sm focus:ring-2 focus:ring-brand-blue outline-none transition-all placeholder:text-slate-300"
                      placeholder="e.g. RS-AFU-01"
                    />
                  </div>
                  <div className="md:col-span-2 bg-slate-50 border border-slate-200 rounded-xl p-4 flex items-center justify-between">
                    <div>
                      <h3 className="text-sm font-bold text-slate-900">
                        Product Status
                      </h3>
                      <p className="text-xs text-slate-500 mt-1">
                        If turned off, this product will be hidden from the storefront.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setProductForm({
                          ...productForm,
                          isActive: !productForm.isActive,
                        })
                      }
                      className={`flex items-center justify-center p-1 rounded-full transition-colors w-12 h-6 ${
                        productForm.isActive ? 'bg-brand-blue' : 'bg-slate-300'
                      }`}
                    >
                      <div
                        className={`w-4 h-4 rounded-full bg-white transition-transform ${
                          productForm.isActive ? 'translate-x-3' : '-translate-x-3'
                        }`}
                      />
                    </button>
                  </div>
                  <div className="md:col-span-2">
                    <label className="block text-[10px] font-black uppercase tracking-widest text-slate-500 mb-2">
                      Primary Image Path or URL
                    </label>
                    <div className="flex gap-4">
                      <div className="flex-1">
                        <input
                          required
                          type="text"
                          value={productForm.image}
                          onChange={(e) =>
                            setProductForm({ ...productForm, image: e.target.value })
                          }
                          className="w-full border border-slate-300 rounded-lg p-3 text-sm focus:ring-2 focus:ring-brand-blue focus:border-brand-blue outline-none transition-all mb-3"
                          placeholder="/images/cat-team-uniforms.jpg or https://..."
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
                        <div className="w-32 h-32 rounded-lg border border-slate-200 overflow-hidden flex-shrink-0 bg-slate-50">
                          <img
                            src={productForm.image}
                            alt="Preview"
                            className="w-full h-full object-cover"
                            referrerPolicy="no-referrer"
                          />
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="md:col-span-2">
                    <label className="block text-[10px] font-black uppercase tracking-widest text-slate-500 mb-2">
                      Video URL (Optional)
                    </label>
                    <div className="flex gap-4">
                      <div className="flex-1">
                        <input
                          type="text"
                          value={productForm.videoUrl}
                          onChange={(e) =>
                            setProductForm({
                              ...productForm,
                              videoUrl: e.target.value,
                            })
                          }
                          className="w-full border border-slate-300 rounded-lg p-3 text-sm focus:ring-2 focus:ring-brand-blue focus:border-brand-blue outline-none transition-all mb-3"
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
                      {productForm.videoUrl && (
                        <div className="w-32 h-32 rounded-lg border border-slate-200 overflow-hidden flex-shrink-0 bg-slate-50 flex items-center justify-center text-slate-400">
                          <div className="text-center text-[10px] font-bold p-2 break-all line-clamp-3">
                            Video Added
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="md:col-span-2">
                    <label className="block text-[10px] font-black uppercase tracking-widest text-slate-500 mb-2">
                      Description
                    </label>
                    <textarea
                      required
                      value={productForm.description}
                      onChange={(e) =>
                        setProductForm({
                          ...productForm,
                          description: e.target.value,
                        })
                      }
                      className="w-full border border-slate-300 rounded-lg p-3 text-sm focus:ring-2 focus:ring-brand-blue outline-none transition-all"
                      rows={3}
                    />
                  </div>

                  {/* Media Gallery List */}
                  <div className="md:col-span-2 bg-slate-50 p-4 rounded-xl border border-slate-200">
                    <label className="block text-[10px] font-black uppercase tracking-widest text-slate-800 mb-3 flex items-center justify-between">
                      <span>Additional Media Gallery Images</span>
                      <button
                        type="button"
                        onClick={addMedia}
                        className="text-brand-blue hover:text-blue-800 flex items-center gap-1"
                      >
                        + Add
                      </button>
                    </label>
                    <div className="space-y-4">
                      {productForm.mediaUrls.map((media, idx) => (
                        <div
                          key={idx}
                          className={`flex gap-3 relative group transition-all duration-200 ${
                            dragOverMediaIndex === idx
                              ? 'border-brand-blue border-2 border-dashed bg-blue-50/50 rounded-lg p-2'
                              : ''
                          } ${draggedMediaIndex === idx ? 'opacity-50 scale-[0.98]' : ''}`}
                          draggable
                          onDragStart={(e) => handleMediaDragStart(e, idx)}
                          onDragOver={(e) => handleMediaDragOver(e, idx)}
                          onDrop={(e) => handleMediaDrop(e, idx)}
                          onDragEnd={handleMediaDragEnd}
                        >
                          <div className="flex items-center justify-center px-1 cursor-grab active:cursor-grabbing text-slate-300 hover:text-slate-500">
                            <GripVertical className="w-5 h-5" />
                          </div>
                          <div className="flex-1 bg-white p-3 rounded-lg border border-slate-200 shadow-sm relative transition-shadow hover:shadow-md">
                            {productForm.mediaUrls.length > 1 && (
                              <button
                                type="button"
                                title="Delete media"
                                onClick={() => removeMedia(idx)}
                                className="absolute right-2 top-2 p-1.5 bg-red-50 text-red-500 hover:bg-red-500 hover:text-white rounded z-10 transition-colors"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            )}
                            <div className="relative mb-3 pt-8 sm:pt-0 lg:pr-10">
                              <ImageIcon className="absolute left-3 top-11 sm:top-3 w-4 h-4 text-slate-400" />
                              <input
                                type="text"
                                value={media}
                                onChange={(e) => handleMediaChange(idx, e.target.value)}
                                className="w-full border border-slate-300 rounded-lg py-2.5 pr-4 pl-9 text-sm focus:ring-1 focus:ring-brand-blue outline-none transition-all mt-8 sm:mt-0"
                                placeholder="/images/... or https://... secondary image url"
                              />
                            </div>
                            <MediaUploader
                              label="Upload Image"
                              onUploadSuccess={(url) => handleMediaChange(idx, url)}
                            />
                          </div>
                          {media && (
                            <div className="w-24 sm:w-32 rounded-lg border border-slate-200 overflow-hidden flex-shrink-0 bg-slate-50 h-auto self-stretch flex items-center justify-center">
                              <img
                                src={media}
                                alt="Thumb"
                                className="max-w-full max-h-full object-contain"
                                draggable={false}
                                referrerPolicy="no-referrer"
                              />
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Features List */}
                  <div className="md:col-span-2 bg-slate-50 p-4 rounded-xl border border-slate-200">
                    <label className="block text-[10px] font-black uppercase tracking-widest text-slate-800 mb-3 flex items-center justify-between">
                      <span>Features / Highlights</span>
                      <button
                        type="button"
                        onClick={addFeature}
                        className="text-brand-blue hover:text-blue-800 flex items-center gap-1"
                      >
                        + Add
                      </button>
                    </label>
                    <div className="space-y-3">
                      {productForm.features.map((feature, idx) => (
                        <div key={idx} className="flex gap-2 relative group">
                          <div className="absolute left-3 top-3 text-[10px] font-black text-slate-300">
                            {idx + 1}.
                          </div>
                          <input
                            type="text"
                            value={feature}
                            onChange={(e) => handleFeatureChange(idx, e.target.value)}
                            className="w-full border border-slate-300 rounded-lg py-2.5 pr-10 pl-8 text-sm focus:ring-1 focus:ring-brand-blue outline-none transition-all"
                            placeholder="e.g. 100% Polyester Dri-Fit"
                          />
                          {productForm.features.length > 1 && (
                            <button
                              type="button"
                              onClick={() => removeFeature(idx)}
                              className="absolute right-2 top-2 p-1 text-slate-300 hover:text-red-500 hover:bg-red-50 rounded transition-colors opacity-0 group-hover:opacity-100"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Articles List */}
                  <div className="md:col-span-2 bg-slate-50 p-4 rounded-xl border border-slate-200">
                    <label className="block text-[10px] font-black uppercase tracking-widest text-slate-800 mb-3 flex items-center justify-between">
                      <span>Specific Articles / Variations</span>
                      <button
                        type="button"
                        onClick={addArticle}
                        className="text-brand-blue hover:text-blue-800 flex items-center gap-1"
                      >
                        + Add Article
                      </button>
                    </label>
                    <div className="space-y-4">
                      {productForm.articles.map((article, idx) => (
                        <div
                          key={idx}
                          className={`bg-white p-4 rounded-lg border border-slate-200 relative transition-all duration-200 group pl-10 ${
                            dragOverArticleIndex === idx
                              ? 'border-brand-blue border-2 border-dashed bg-blue-50/50 scale-[1.01]'
                              : ''
                          } ${draggedArticleIndex === idx ? 'opacity-50 scale-[0.98]' : ''}`}
                          draggable
                          onDragStart={(e) => handleArticleDragStart(e, idx)}
                          onDragOver={(e) => handleArticleDragOver(e, idx)}
                          onDrop={(e) => handleArticleDrop(e, idx)}
                          onDragEnd={handleArticleDragEnd}
                        >
                          <div className="absolute left-0 top-0 bottom-0 w-8 flex items-center justify-center cursor-grab active:cursor-grabbing text-slate-300 hover:text-slate-500 hover:bg-slate-50 rounded-l-lg border-r border-slate-100 transition-colors">
                            <GripVertical className="w-4 h-4" />
                          </div>
                          <button
                            type="button"
                            title="Delete article"
                            onClick={() => removeArticle(idx)}
                            className="absolute right-2 top-2 p-1.5 bg-red-50 text-red-500 hover:bg-red-500 hover:text-white rounded z-10 transition-colors"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mb-4 pr-8">
                            <div>
                              <label className="block text-[10px] font-black uppercase tracking-widest text-slate-500 mb-1">
                                Article #
                              </label>
                              <input
                                required
                                type="text"
                                value={article.articleNumber}
                                onChange={(e) =>
                                  handleArticleChange(
                                    idx,
                                    'articleNumber',
                                    e.target.value
                                  )
                                }
                                className="w-full border border-slate-300 rounded p-2 text-xs focus:ring-1 focus:ring-brand-blue outline-none"
                                placeholder="RS-001"
                              />
                            </div>
                            <div>
                              <label className="block text-[10px] font-black uppercase tracking-widest text-slate-500 mb-1">
                                Name
                              </label>
                              <input
                                required
                                type="text"
                                value={article.name}
                                onChange={(e) =>
                                  handleArticleChange(idx, 'name', e.target.value)
                                }
                                className="w-full border border-slate-300 rounded p-2 text-xs focus:ring-1 focus:ring-brand-blue outline-none"
                                placeholder="Blue Away Kit"
                              />
                            </div>
                            <div>
                              <label className="block text-[10px] font-black uppercase tracking-widest text-slate-500 mb-1">
                                Color
                              </label>
                              <input
                                type="text"
                                value={article.color}
                                onChange={(e) =>
                                  handleArticleChange(idx, 'color', e.target.value)
                                }
                                className="w-full border border-slate-300 rounded p-2 text-xs focus:ring-1 focus:ring-brand-blue outline-none"
                                placeholder="Royal Blue / White"
                              />
                            </div>
                          </div>
                          <div className="flex gap-4 items-end">
                            <div className="flex-1">
                              <label className="block text-[10px] font-black uppercase tracking-widest text-slate-500 mb-1">
                                Image Path or URL
                              </label>
                              <input
                                required
                                type="text"
                                value={article.image}
                                onChange={(e) =>
                                  handleArticleChange(idx, 'image', e.target.value)
                                }
                                className="w-full border border-slate-300 rounded p-2 text-xs focus:ring-1 focus:ring-brand-blue outline-none mb-2"
                                placeholder="/images/... or https://..."
                              />
                              <MediaUploader
                                label="Upload Image"
                                onUploadSuccess={(url) =>
                                  handleArticleChange(idx, 'image', url)
                                }
                              />
                            </div>
                            {article.image && (
                              <div className="w-20 h-20 rounded border border-slate-200 overflow-hidden shrink-0 bg-slate-50">
                                <img
                                  src={article.image}
                                  alt={article.name}
                                  className="w-full h-full object-cover"
                                  draggable={false}
                                  referrerPolicy="no-referrer"
                                />
                              </div>
                            )}
                          </div>
                        </div>
                      ))}
                      {productForm.articles.length === 0 && (
                        <div className="text-center py-4 text-xs text-slate-400 font-medium border-2 border-dashed border-slate-200 rounded-lg">
                          No articles appended. Click &quot;+ Add Article&quot; to add variations.
                        </div>
                      )}
                    </div>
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
                    {saving
                      ? 'Saving...'
                      : `${editingId ? 'Update' : 'Create'} Product`}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      ) : null}

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Categories Sidebar */}
        <div className="lg:col-span-1 border border-slate-200 rounded-2xl p-5 shadow-sm h-min bg-white">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-[10px] font-black uppercase tracking-widest text-slate-400">
              Categories
            </h3>
            <span className="text-[10px] font-black bg-slate-100 text-slate-500 px-2 py-0.5 rounded-lg">
              {categories.length}
            </span>
          </div>
          <ul className="space-y-1.5 text-sm font-bold">
            <li
              onClick={() => setSelectedCategory('all')}
              className={`p-3 rounded-xl flex justify-between cursor-pointer transition-all ${
                selectedCategory === 'all'
                  ? 'bg-brand-blue text-white shadow-md'
                  : 'text-slate-600 hover:bg-slate-50 border border-transparent hover:border-slate-200'
              }`}
            >
              <span>All Products</span>
              <span
                className={
                  selectedCategory === 'all' ? 'text-white/80' : 'text-slate-400'
                }
              >
                {products.length}
              </span>
            </li>

            <div className="h-px bg-slate-100 my-2" />

            {loading ? (
              <div className="animate-pulse space-y-2 mt-4 text-center text-xs text-slate-400 font-bold uppercase tracking-widest">
                Loading...
              </div>
            ) : categories.length === 0 ? (
              <div className="text-center p-4 text-xs font-bold uppercase tracking-widest text-slate-400 border border-dashed border-slate-200 rounded-xl my-4">
                No Categories Seeded
              </div>
            ) : (
              categories.map((cat) => (
                <li key={cat.id} className="group relative">
                  <div
                    onClick={() => setSelectedCategory(cat.id)}
                    className={`p-3 rounded-xl flex justify-between cursor-pointer transition-all pr-14 ${
                      selectedCategory === cat.id
                        ? 'bg-brand-blue text-white shadow-md'
                        : 'text-slate-700 hover:bg-slate-50 border border-transparent hover:border-slate-200'
                    }`}
                  >
                    <span className="truncate">{cat.name}</span>
                    <span
                      className={
                        selectedCategory === cat.id
                          ? 'text-white/80'
                          : 'text-slate-400'
                      }
                    >
                      {products.filter((p) => p.categoryId === cat.id).length}
                    </span>
                  </div>
                  <div
                    className={`absolute right-2 top-3 flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity ${
                      selectedCategory === cat.id ? 'text-white' : 'text-slate-400'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        openCategoryForm(cat);
                      }}
                      className="p-1 hover:bg-black/10 rounded transition-colors"
                      title="Edit category"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setConfirmDeleteCategoryId(
                          confirmDeleteCategoryId === cat.id ? null : cat.id
                        );
                      }}
                      className="p-1 hover:bg-black/10 hover:text-red-500 rounded transition-colors"
                      title="Delete category"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {confirmDeleteCategoryId === cat.id && (
                    <div className="mt-1.5 p-2.5 bg-red-50 border border-red-200 rounded-lg flex items-center justify-between gap-2 text-[10px]">
                      <span className="font-bold text-red-700">Delete category?</span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => deleteCategory(cat.id, cat.name)}
                          className="px-2 py-1 bg-red-600 text-white rounded font-black uppercase"
                        >
                          Yes
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteCategoryId(null)}
                          className="px-2 py-1 bg-white text-slate-600 border border-slate-200 rounded font-black uppercase"
                        >
                          No
                        </button>
                      </div>
                    </div>
                  )}
                </li>
              ))
            )}
          </ul>
        </div>

        {/* Products Grid */}
        <div className="lg:col-span-3 pb-8">
          <div className="flex flex-col sm:flex-row justify-between items-center gap-4 mb-6">
            <h3 className="text-sm font-black uppercase tracking-widest text-slate-800">
              {selectedCategory === 'all'
                ? 'All Products'
                : categories.find((c) => c.id === selectedCategory)?.name}
            </h3>
            <div className="flex flex-col sm:flex-row items-center gap-3 w-full sm:w-auto">
              <button
                type="button"
                onClick={() => {
                  const exportData = filteredProducts.map((p) => ({
                    ProductID: p.id,
                    Name: p.name,
                    SKU: p.sku || '',
                    Category:
                      categories.find((c) => c.id === p.categoryId)?.name ||
                      'Uncategorized',
                    Description: p.description,
                    Features: (p.features || []).join('; '),
                  }));
                  exportToCSV(exportData, `rayansports-products-${Date.now()}.csv`);
                }}
                className="w-full sm:w-auto px-4 py-2 bg-slate-100 border border-slate-200 text-slate-700 hover:bg-slate-200 rounded-lg text-xs font-black uppercase tracking-widest transition-colors flex items-center justify-center gap-2"
              >
                <Download className="w-3.5 h-3.5" />
                Export CSV
              </button>
              <div className="relative w-full sm:w-64">
                <input
                  type="text"
                  placeholder="Search products..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-4 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-brand-blue outline-none transition-shadow bg-white"
                />
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              </div>
            </div>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {[1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="bg-white border text-center border-slate-200 rounded-2xl overflow-hidden p-6 animate-pulse"
                >
                  <div className="w-full aspect-[4/3] bg-slate-100 rounded-xl mb-4" />
                  <div className="h-4 bg-slate-100 rounded mb-2 w-3/4 mx-auto" />
                  <div className="h-3 bg-slate-100 rounded w-1/2 mx-auto mt-4" />
                </div>
              ))}
            </div>
          ) : filteredProducts.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-2xl shadow-sm text-center p-16">
              <ImageIcon className="w-16 h-16 text-slate-200 mx-auto mb-4" />
              <h3 className="text-base font-black uppercase tracking-widest text-slate-800 mb-2">
                No Products Found
              </h3>
              <p className="text-sm text-slate-500 max-w-sm mx-auto font-medium">
                {searchQuery
                  ? `No products matching "${searchQuery}"`
                  : 'Seed the official 33-product RayanSports catalog or create a custom product.'}
              </p>
              {!searchQuery && (
                <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                  <button
                    type="button"
                    disabled={seeding}
                    onClick={seedOfficialCatalog}
                    className="font-black uppercase tracking-widest bg-slate-900 text-white text-xs px-6 py-2.5 rounded-lg hover:bg-slate-800 transition-colors"
                  >
                    {seeding ? 'Seeding...' : 'Seed Official Catalog (33)'}
                  </button>
                  <button
                    type="button"
                    onClick={() => openProductForm()}
                    className="font-black uppercase tracking-widest text-brand-blue text-xs border-2 border-brand-blue px-6 py-2 rounded-lg hover:bg-brand-blue hover:text-white transition-colors"
                  >
                    Create Custom Product
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredProducts.map((product) => (
                <div
                  key={product.id}
                  className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm hover:shadow-lg transition-all hover:border-brand-blue/30 group flex flex-col"
                >
                  <div className="aspect-[4/3] bg-slate-100 relative overflow-hidden">
                    <img
                      src={product.image}
                      alt={product.name}
                      className="w-full h-full object-cover transform group-hover:scale-105 transition-transform duration-500"
                      referrerPolicy="no-referrer"
                    />
                    <div className="absolute top-2 right-2 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity bg-white/90 backdrop-blur-sm p-1 rounded-lg">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          openProductForm(product);
                        }}
                        title="Edit"
                        className="p-1.5 text-slate-600 hover:text-brand-blue hover:bg-blue-50 rounded transition-colors"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => duplicateProduct(product, e)}
                        title="Duplicate"
                        className="p-1.5 text-slate-600 hover:text-emerald-600 hover:bg-emerald-50 rounded transition-colors"
                      >
                        <Copy className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setConfirmDeleteProductId(
                            confirmDeleteProductId === product.id ? null : product.id
                          );
                        }}
                        title="Delete"
                        className="p-1.5 text-red-500 hover:text-red-600 hover:bg-red-50 rounded transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                  <div className="p-5 flex-1 flex flex-col">
                    <div className="text-[9px] font-black uppercase tracking-widest text-brand-blue mb-2.5 leading-none">
                      {categories.find((c) => c.id === product.categoryId)?.name ||
                        'Uncategorized'}
                    </div>
                    <h3 className="font-black text-slate-900 text-lg tracking-tight mb-2 leading-tight">
                      {product.name}
                    </h3>
                    <p className="text-xs text-slate-500 line-clamp-2 mt-auto mb-4 leading-relaxed font-medium">
                      {product.description}
                    </p>

                    {confirmDeleteProductId === product.id ? (
                      <div className="pt-3 border-t border-red-100 flex items-center justify-between gap-2 text-xs">
                        <span className="font-bold text-red-600">Confirm delete?</span>
                        <div className="flex gap-1.5">
                          <button
                            type="button"
                            onClick={() => deleteProduct(product.id, product.name)}
                            className="px-2.5 py-1 bg-red-600 text-white rounded font-black uppercase text-[10px]"
                          >
                            Delete
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteProductId(null)}
                            className="px-2.5 py-1 bg-slate-100 text-slate-600 rounded font-black uppercase text-[10px]"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="pt-4 border-t border-slate-100 flex justify-between items-center mt-auto">
                        <span className="text-[10px] font-black uppercase tracking-widest bg-slate-100 text-slate-500 px-2 py-1 rounded">
                          {product.features?.length || 0} Features
                        </span>
                        <span className="text-[10px] font-bold text-slate-400">
                          /{product.slug}
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}