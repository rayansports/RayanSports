'use client';

import { useState, useEffect } from 'react';
import {
  collection,
  query,
  orderBy,
  limit,
  onSnapshot,
  doc,
  setDoc,
  deleteDoc,
  updateDoc,
} from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { HERO_IMAGES } from '@/lib/categories-data';
import { handleFirestoreError, OperationType } from '@/app/admin/utils';
import {
  GripVertical,
  Check,
  Database,
  Edit2,
  Trash2,
  Eye,
  EyeOff,
} from 'lucide-react';
import MediaUploader from './MediaUploader';
import TabSkeleton from './TabSkeleton';
import { useAdminFeedback } from './AdminFeedback';
import { extractFriendlyError } from './types';

interface SlideRecord {
  id: string;
  image: string;
  title: string;
  subtitle: string;
  buttonText: string;
  buttonLink: string;
  enabled: boolean;
  order: number;
}

const DEFAULT_SLIDES: SlideRecord[] = [
  {
    id: 'slide-showcase',
    image: HERO_IMAGES.sportswearShowcase,
    title: 'Custom Team Uniforms & Pro Sportswear',
    subtitle:
      'Direct Sialkot manufacturing across 5 core divisions — engineered with precision dye sublimation, cut-and-sew construction, and global B2B fulfillment.',
    buttonText: 'Explore 33+ Products',
    buttonLink: '/products',
    enabled: true,
    order: 0,
  },
  {
    id: 'slide-manufacturing',
    image: HERO_IMAGES.manufacturingFacility,
    title: 'OEM Private Label Manufacturing Facility',
    subtitle:
      'Partner directly with our factory floor for custom fabric sourcing, embroidery, Pantone color matching, and rapid worldwide shipping.',
    buttonText: 'Request B2B Quote',
    buttonLink: '/request-quote',
    enabled: true,
    order: 1,
  },
];

const EMPTY_FORM = {
  image: '',
  title: '',
  subtitle: '',
  buttonText: '',
  buttonLink: '',
  enabled: true,
  order: 0,
};

export default function SlideshowTab() {
  const { success, error: showError, confirm } = useAdminFeedback();

  const [slides, setSlides] = useState<SlideRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [dataError, setDataError] = useState<string | null>(null);
  const [seeding, setSeeding] = useState(false);
  const [saving, setSaving] = useState(false);

  const [editingSlideId, setEditingSlideId] = useState<string | null>(null);
  const [slideForm, setSlideForm] = useState(EMPTY_FORM);

  const [draggedSlideIndex, setDraggedSlideIndex] = useState<number | null>(null);
  const [dragOverSlideIndex, setDragOverSlideIndex] = useState<number | null>(null);

  useEffect(() => {
    const q = query(collection(db, 'slideshow'), orderBy('order', 'asc'), limit(20));
    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        setSlides(
          snapshot.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<SlideRecord, 'id'>),
          }))
        );
        setDataError(null);
        setLoading(false);
      },
      (err) => {
        try {
          handleFirestoreError(err, OperationType.LIST, 'slideshow');
        } catch (wrapped) {
          setDataError(extractFriendlyError(wrapped, 'Unable to load slides.'));
        }
        setLoading(false);
      }
    );
    return () => unsubscribe();
  }, []);

  const resetForm = () => {
    setEditingSlideId(null);
    setSlideForm({ ...EMPTY_FORM, order: slides.length });
  };

  const saveSlide = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const id = editingSlideId || `slide-${Date.now()}`;
      await setDoc(doc(db, 'slideshow', id), {
        image: slideForm.image.trim(),
        title: slideForm.title.trim(),
        subtitle: slideForm.subtitle.trim(),
        buttonText: slideForm.buttonText.trim(),
        buttonLink: slideForm.buttonLink.trim(),
        enabled: slideForm.enabled,
        order: Number(slideForm.order) || 0,
      });
      success(editingSlideId ? 'Slide updated.' : 'New slide published.');
      resetForm();
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.WRITE, 'slideshow');
      } catch (wrapped) {
        showError(extractFriendlyError(wrapped, 'Failed to save slide.'));
      }
    } finally {
      setSaving(false);
    }
  };

  const toggleSlideEnabled = async (slide: SlideRecord) => {
    try {
      await updateDoc(doc(db, 'slideshow', slide.id), { enabled: !slide.enabled });
      success(
        !slide.enabled
          ? `Slide "${slide.title}" enabled on homepage.`
          : `Slide "${slide.title}" hidden from homepage.`
      );
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.UPDATE, `slideshow/${slide.id}`);
      } catch (wrapped) {
        showError(extractFriendlyError(wrapped, 'Failed to update slide visibility.'));
      }
    }
  };

  const seedDefaultSlides = async () => {
    setSeeding(true);
    try {
      for (const slide of DEFAULT_SLIDES) {
        await setDoc(doc(db, 'slideshow', slide.id), {
          image: slide.image,
          title: slide.title,
          subtitle: slide.subtitle,
          buttonText: slide.buttonText,
          buttonLink: slide.buttonLink,
          enabled: slide.enabled,
          order: slide.order,
        });
      }
      success('Default RayanSports hero slides added.');
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.WRITE, 'slideshow');
      } catch (wrapped) {
        showError(extractFriendlyError(wrapped, 'Failed to seed slides.'));
      }
    } finally {
      setSeeding(false);
    }
  };

  const handleDeleteSlide = async (slide: SlideRecord) => {
    const ok = await confirm({
      title: 'Delete Slide?',
      description: `Remove "${slide.title}" from the homepage slideshow?`,
      confirmLabel: 'Delete Slide',
      destructive: true,
    });
    if (!ok) return;

    try {
      await deleteDoc(doc(db, 'slideshow', slide.id));
      if (editingSlideId === slide.id) resetForm();
      success('Slide deleted.');
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.DELETE, `slideshow/${slide.id}`);
      } catch (wrapped) {
        showError(extractFriendlyError(wrapped, 'Failed to delete slide.'));
      }
    }
  };

  const handleSlideDrop = async (e: React.DragEvent, index: number) => {
    e.preventDefault();
    if (draggedSlideIndex === null || draggedSlideIndex === index) {
      setDragOverSlideIndex(null);
      setDraggedSlideIndex(null);
      return;
    }

    const nextSlides = [...slides];
    const [item] = nextSlides.splice(draggedSlideIndex, 1);
    nextSlides.splice(index, 0, item);
    setSlides(nextSlides);

    try {
      await Promise.all(
        nextSlides.map((slide, i) =>
          updateDoc(doc(db, 'slideshow', slide.id), { order: i })
        )
      );
      success('Slide order saved.');
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.WRITE, 'slideshow');
      } catch (wrapped) {
        showError(extractFriendlyError(wrapped, 'Failed to reorder slides.'));
      }
    } finally {
      setDraggedSlideIndex(null);
      setDragOverSlideIndex(null);
    }
  };

  const editSlide = (slide: SlideRecord) => {
    setEditingSlideId(slide.id);
    setSlideForm({
      image: slide.image || '',
      title: slide.title || '',
      subtitle: slide.subtitle || '',
      buttonText: slide.buttonText || '',
      buttonLink: slide.buttonLink || '',
      enabled: slide.enabled ?? true,
      order: Number(slide.order) || 0,
    });
  };

  if (loading) {
    return <TabSkeleton variant="grid" />;
  }

  return (
    <div className="space-y-5">
      <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
        <div>
          <h2 className="font-display text-lg font-bold text-slate-900">
            Homepage Slideshow
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Manage hero banners, toggle visibility, and drag cards to reorder
          </p>
        </div>
        <button
          type="button"
          disabled={seeding}
          onClick={seedDefaultSlides}
          className="bg-slate-900 text-white px-4 py-2 rounded-lg text-xs font-semibold hover:bg-slate-800 transition-colors inline-flex items-center gap-1.5 disabled:opacity-60"
        >
          <Database className="w-3.5 h-3.5" />
          <span>{seeding ? 'Seeding...' : 'Seed Default Slides'}</span>
        </button>
      </div>

      {dataError && (
        <div className="p-4 text-sm text-red-700 bg-red-50 border border-red-200 rounded-xl">
          {dataError}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-1 border border-slate-200 bg-white rounded-xl p-5 h-min lg:sticky lg:top-6">
          <h3 className="font-display text-sm font-bold text-slate-900 border-b border-slate-100 pb-3 mb-4">
            {editingSlideId ? 'Edit Slide' : 'Add New Slide'}
          </h3>

          <form onSubmit={saveSlide} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1.5">
                Image Path or URL *
              </label>
              <input
                required
                type="text"
                value={slideForm.image}
                onChange={(e) => setSlideForm({ ...slideForm, image: e.target.value })}
                className="w-full border border-slate-300 rounded-lg p-2.5 text-sm mb-2.5 focus:ring-2 focus:ring-brand-blue/30 focus:border-brand-blue outline-none"
                placeholder="/images/hero-team-sportswear.jpg"
              />
              <MediaUploader
                accept="image/*"
                label="Upload Image"
                onUploadSuccess={(url) => setSlideForm({ ...slideForm, image: url })}
              />
              {slideForm.image && (
                <div className="mt-2.5 aspect-[16/9] rounded-lg border border-slate-200 overflow-hidden bg-slate-50">
                  <img
                    src={slideForm.image}
                    alt="Slide preview"
                    className="w-full h-full object-cover"
                    referrerPolicy="no-referrer"
                  />
                </div>
              )}
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1.5">
                Headline *
              </label>
              <input
                required
                type="text"
                value={slideForm.title}
                onChange={(e) => setSlideForm({ ...slideForm, title: e.target.value })}
                className="w-full border border-slate-300 rounded-lg p-2.5 text-sm focus:ring-2 focus:ring-brand-blue/30 focus:border-brand-blue outline-none"
                placeholder="Premium Custom Sportswear"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1.5">
                Subtitle *
              </label>
              <textarea
                required
                value={slideForm.subtitle}
                onChange={(e) => setSlideForm({ ...slideForm, subtitle: e.target.value })}
                className="w-full border border-slate-300 rounded-lg p-2.5 text-sm focus:ring-2 focus:ring-brand-blue/30 focus:border-brand-blue outline-none"
                rows={2}
                placeholder="Direct Sialkot B2B manufacturing..."
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1.5">
                  Button Text *
                </label>
                <input
                  required
                  type="text"
                  value={slideForm.buttonText}
                  onChange={(e) =>
                    setSlideForm({ ...slideForm, buttonText: e.target.value })
                  }
                  className="w-full border border-slate-300 rounded-lg p-2.5 text-sm focus:ring-2 focus:ring-brand-blue/30 focus:border-brand-blue outline-none"
                  placeholder="View Catalog"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1.5">
                  Button Link *
                </label>
                <input
                  required
                  type="text"
                  value={slideForm.buttonLink}
                  onChange={(e) =>
                    setSlideForm({ ...slideForm, buttonLink: e.target.value })
                  }
                  className="w-full border border-slate-300 rounded-lg p-2.5 text-sm focus:ring-2 focus:ring-brand-blue/30 focus:border-brand-blue outline-none"
                  placeholder="/products"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 items-center pt-1">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1.5">
                  Display Order
                </label>
                <input
                  required
                  type="number"
                  value={slideForm.order}
                  onChange={(e) =>
                    setSlideForm({ ...slideForm, order: Number(e.target.value) })
                  }
                  className="w-full border border-slate-300 rounded-lg p-2.5 text-sm font-mono tabular-nums focus:ring-2 focus:ring-brand-blue/30 focus:border-brand-blue outline-none"
                />
              </div>
              <div className="flex items-center justify-between pt-5 px-2">
                <span className="text-xs font-medium text-slate-700">Enabled</span>
                <button
                  type="button"
                  role="switch"
                  aria-checked={slideForm.enabled}
                  onClick={() =>
                    setSlideForm({ ...slideForm, enabled: !slideForm.enabled })
                  }
                  className={`relative w-11 h-6 rounded-full transition-colors ${
                    slideForm.enabled ? 'bg-brand-blue' : 'bg-slate-300'
                  }`}
                >
                  <span
                    className={`block w-4 h-4 rounded-full bg-white transition-transform transform ${
                      slideForm.enabled ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>
            </div>

            <div className="pt-3 flex gap-2">
              <button
                type="submit"
                disabled={saving}
                className="flex-1 bg-brand-blue text-white font-semibold text-xs py-2.5 rounded-lg hover:bg-blue-700 transition-colors inline-flex items-center justify-center gap-1.5 disabled:opacity-60"
              >
                <Check className="w-3.5 h-3.5" />
                <span>{saving ? 'Saving...' : editingSlideId ? 'Update Slide' : 'Save Slide'}</span>
              </button>
              {editingSlideId && (
                <button
                  type="button"
                  onClick={resetForm}
                  className="bg-slate-100 text-slate-700 font-semibold text-xs py-2.5 px-4 rounded-lg hover:bg-slate-200 transition-colors"
                >
                  Cancel
                </button>
              )}
            </div>
          </form>
        </div>

        <div className="lg:col-span-2 space-y-3">
          {slides.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-xl p-12 text-center text-sm text-slate-500">
              <p className="mb-4">
                No custom slides saved yet. Your website currently displays the built-in RayanSports hero slides.
              </p>
              <button
                type="button"
                disabled={seeding}
                onClick={seedDefaultSlides}
                className="bg-slate-900 text-white px-4 py-2 rounded-lg text-xs font-semibold hover:bg-slate-800 transition-colors"
              >
                {seeding ? 'Seeding...' : 'Seed Default Slides'}
              </button>
            </div>
          ) : (
            slides.map((slide, idx) => (
              <div
                key={slide.id}
                draggable
                onDragStart={(e) => {
                  setDraggedSlideIndex(idx);
                  e.dataTransfer.effectAllowed = 'move';
                }}
                onDragOver={(e) => {
                  e.preventDefault();
                  if (dragOverSlideIndex !== idx) setDragOverSlideIndex(idx);
                }}
                onDrop={(e) => handleSlideDrop(e, idx)}
                onDragEnd={() => {
                  setDraggedSlideIndex(null);
                  setDragOverSlideIndex(null);
                }}
                className={`bg-white border rounded-xl p-4 flex flex-col sm:flex-row gap-4 items-center relative pl-10 transition-colors ${
                  dragOverSlideIndex === idx
                    ? 'border-brand-blue border-dashed bg-blue-50/40'
                    : 'border-slate-200 hover:border-brand-blue/30'
                } ${draggedSlideIndex === idx ? 'opacity-60' : ''}`}
              >
                <div
                  title="Drag to reorder"
                  className="absolute left-0 top-0 bottom-0 w-8 flex items-center justify-center cursor-grab active:cursor-grabbing text-slate-300 hover:text-slate-600 border-r border-slate-100"
                >
                  <GripVertical className="w-4 h-4" />
                </div>

                <div className="w-full sm:w-44 h-28 bg-slate-100 shrink-0 relative rounded-lg border border-slate-200 overflow-hidden">
                  <img
                    src={slide.image}
                    alt={slide.title}
                    className="object-cover w-full h-full"
                    draggable={false}
                    referrerPolicy="no-referrer"
                  />
                  {!slide.enabled && (
                    <div className="absolute inset-0 bg-slate-900/60 flex items-center justify-center text-white text-xs font-semibold">
                      Hidden
                    </div>
                  )}
                </div>

                <div className="flex-1 min-w-0 w-full">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="font-mono tabular-nums text-[11px] font-semibold text-brand-blue bg-blue-50 px-2 py-0.5 rounded">
                      #{slide.order + 1}
                    </span>
                    <span
                      className={`text-[11px] font-semibold px-2 py-0.5 rounded ${
                        slide.enabled
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {slide.enabled ? 'Visible' : 'Hidden'}
                    </span>
                  </div>
                  <h3 className="font-display font-bold text-sm text-slate-900 truncate">
                    {slide.title}
                  </h3>
                  <p className="text-xs text-slate-500 line-clamp-2 mt-0.5">
                    {slide.subtitle}
                  </p>
                  <div className="mt-2 flex flex-wrap gap-3 text-xs text-slate-500">
                    <span>
                      Button: <strong className="text-slate-700">{slide.buttonText}</strong>
                    </span>
                    <span>
                      Link: <strong className="font-mono text-slate-700">{slide.buttonLink}</strong>
                    </span>
                  </div>
                </div>

                <div className="flex sm:flex-col gap-1.5 w-full sm:w-auto shrink-0">
                  <button
                    type="button"
                    onClick={() => editSlide(slide)}
                    className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 px-3 py-1.5 rounded-lg"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                    <span>Edit</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleSlideEnabled(slide)}
                    className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 px-3 py-1.5 rounded-lg"
                  >
                    {slide.enabled ? (
                      <>
                        <EyeOff className="w-3.5 h-3.5" />
                        <span>Hide</span>
                      </>
                    ) : (
                      <>
                        <Eye className="w-3.5 h-3.5" />
                        <span>Show</span>
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteSlide(slide)}
                    className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 text-xs font-semibold text-red-600 bg-red-50 hover:bg-red-100 px-3 py-1.5 rounded-lg"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Delete</span>
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}