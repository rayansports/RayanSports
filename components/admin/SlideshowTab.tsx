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
import { GripVertical, Check, AlertCircle, X, Database } from 'lucide-react';
import MediaUploader from './MediaUploader';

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

export default function SlideshowTab() {
  const [slides, setSlides] = useState<SlideRecord[]>([]);
  const [dataError, setDataError] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [seeding, setSeeding] = useState(false);

  // Slideshow form states
  const [editingSlideId, setEditingSlideId] = useState<string | null>(null);
  const [slideForm, setSlideForm] = useState({
    image: '',
    title: '',
    subtitle: '',
    buttonText: '',
    buttonLink: '',
    enabled: true,
    order: 0,
  });

  const [draggedSlideIndex, setDraggedSlideIndex] = useState<number | null>(null);
  const [dragOverSlideIndex, setDragOverSlideIndex] = useState<number | null>(null);

  useEffect(() => {
    const q = query(collection(db, 'slideshow'), orderBy('order', 'asc'), limit(20));
    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const data = snapshot.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<SlideRecord, 'id'>),
        }));
        setSlides(data);
        setDataError(null);
      },
      (error) => {
        try {
          handleFirestoreError(error, OperationType.LIST, 'slideshow');
        } catch (err) {
          setDataError(err instanceof Error ? err.message : 'Unable to load slides.');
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

  const saveSlide = async (e: React.FormEvent) => {
    e.preventDefault();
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
      showNotice(
        'success',
        editingSlideId ? 'Slide updated.' : 'New slide published.'
      );
      setEditingSlideId(null);
      setSlideForm({
        image: '',
        title: '',
        subtitle: '',
        buttonText: '',
        buttonLink: '',
        enabled: true,
        order: slides.length,
      });
    } catch (error) {
      try {
        handleFirestoreError(error, OperationType.WRITE, 'slideshow');
      } catch (err) {
        showNotice(
          'error',
          err instanceof Error ? err.message : 'Failed to save slide.'
        );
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
      showNotice('success', 'Seeded default RayanSports hero slides.');
    } catch (error) {
      try {
        handleFirestoreError(error, OperationType.WRITE, 'slideshow');
      } catch (err) {
        showNotice(
          'error',
          err instanceof Error ? err.message : 'Failed to seed slides.'
        );
      }
    } finally {
      setSeeding(false);
    }
  };

  const deleteSlide = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'slideshow', id));
      setConfirmDeleteId(null);
      showNotice('success', 'Slide deleted.');
    } catch (error) {
      try {
        handleFirestoreError(error, OperationType.DELETE, `slideshow/${id}`);
      } catch (err) {
        showNotice(
          'error',
          err instanceof Error ? err.message : 'Failed to delete slide.'
        );
      }
    }
  };

  const handleSlideDragStart = (e: React.DragEvent, index: number) => {
    setDraggedSlideIndex(index);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleSlideDragOver = (e: React.DragEvent, index: number) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (dragOverSlideIndex !== index) {
      setDragOverSlideIndex(index);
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
      showNotice('success', 'Slide order updated.');
    } catch (error) {
      try {
        handleFirestoreError(error, OperationType.WRITE, 'slideshow');
      } catch (err) {
        showNotice(
          'error',
          err instanceof Error ? err.message : 'Failed to reorder slides.'
        );
      }
    }

    setDraggedSlideIndex(null);
    setDragOverSlideIndex(null);
  };

  const handleSlideDragEnd = () => {
    setDraggedSlideIndex(null);
    setDragOverSlideIndex(null);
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

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-xl font-black uppercase tracking-widest text-slate-900 leading-none">
            Homepage Slideshow
          </h2>
          <p className="text-xs font-bold text-slate-500 mt-1 uppercase tracking-widest">
            Manage hero banners and drag to reorder slides
          </p>
        </div>
        <button
          type="button"
          disabled={seeding}
          onClick={seedDefaultSlides}
          className="bg-slate-900 text-white px-4 py-2.5 rounded-lg text-xs font-black uppercase tracking-widest hover:bg-slate-800 transition shadow-sm flex items-center gap-2 disabled:opacity-60"
        >
          <Database className="w-3.5 h-3.5" />
          {seeding ? 'Seeding...' : 'Seed Default Slides'}
        </button>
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

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-1 border border-slate-200 bg-white rounded-2xl shadow-sm p-6 lg:p-8 max-h-[calc(100vh-8rem)] overflow-y-auto sticky top-6">
          <h3 className="text-sm font-black uppercase tracking-widest text-slate-900 border-b border-slate-100 pb-4 mb-6">
            {editingSlideId ? 'Edit Slide' : 'Add New Slide'}
          </h3>

          {dataError && (
            <div className="mb-6 p-4 text-xs text-red-600 bg-red-50 border border-red-200 rounded-xl text-left shadow-sm">
              <strong className="font-bold uppercase tracking-widest text-[10px] block mb-1">
                Error Loading Data
              </strong>
              {dataError}
            </div>
          )}

          <form onSubmit={saveSlide} className="space-y-5">
            <div>
              <label className="block text-[10px] font-black uppercase tracking-widest text-slate-500 mb-2">
                Image Path or URL
              </label>
              <div className="flex gap-4">
                <div className="flex-1">
                  <input
                    required
                    type="text"
                    value={slideForm.image}
                    onChange={(e) =>
                      setSlideForm({ ...slideForm, image: e.target.value })
                    }
                    className="w-full border border-slate-300 rounded-lg p-3 text-sm focus:ring-2 focus:ring-brand-blue focus:border-brand-blue outline-none transition-all mb-3"
                    placeholder="/images/hero-team-sportswear.jpg or https://..."
                  />
                  <MediaUploader
                    accept="image/*"
                    label="Upload Image"
                    onUploadSuccess={(url) =>
                      setSlideForm({ ...slideForm, image: url })
                    }
                  />
                </div>
                {slideForm.image && (
                  <div className="w-24 h-24 rounded-lg border border-slate-200 overflow-hidden flex-shrink-0 bg-slate-50">
                    <img
                      src={slideForm.image}
                      alt="Preview"
                      className="w-full h-full object-cover"
                      referrerPolicy="no-referrer"
                    />
                  </div>
                )}
              </div>
            </div>
            <div>
              <label className="block text-[10px] font-black uppercase tracking-widest text-slate-500 mb-2">
                Title
              </label>
              <input
                required
                type="text"
                value={slideForm.title}
                onChange={(e) =>
                  setSlideForm({ ...slideForm, title: e.target.value })
                }
                className="w-full border border-slate-300 rounded-lg p-3 text-sm focus:ring-2 focus:ring-brand-blue focus:border-brand-blue outline-none transition-all"
                placeholder="Premium Custom Sportswear"
              />
            </div>
            <div>
              <label className="block text-[10px] font-black uppercase tracking-widest text-slate-500 mb-2">
                Subtitle
              </label>
              <textarea
                required
                value={slideForm.subtitle}
                onChange={(e) =>
                  setSlideForm({ ...slideForm, subtitle: e.target.value })
                }
                className="w-full border border-slate-300 rounded-lg p-3 text-sm focus:ring-2 focus:ring-brand-blue focus:border-brand-blue outline-none transition-all"
                rows={2}
                placeholder="Direct Sialkot B2B manufacturing..."
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-[10px] font-black uppercase tracking-widest text-slate-500 mb-2">
                  Button Text
                </label>
                <input
                  required
                  type="text"
                  value={slideForm.buttonText}
                  onChange={(e) =>
                    setSlideForm({ ...slideForm, buttonText: e.target.value })
                  }
                  className="w-full border border-slate-300 rounded-lg p-3 text-sm focus:ring-2 focus:ring-brand-blue focus:border-brand-blue outline-none transition-all"
                  placeholder="View Catalog"
                />
              </div>
              <div>
                <label className="block text-[10px] font-black uppercase tracking-widest text-slate-500 mb-2">
                  Button Link
                </label>
                <input
                  required
                  type="text"
                  value={slideForm.buttonLink}
                  onChange={(e) =>
                    setSlideForm({ ...slideForm, buttonLink: e.target.value })
                  }
                  className="w-full border border-slate-300 rounded-lg p-3 text-sm focus:ring-2 focus:ring-brand-blue focus:border-brand-blue outline-none transition-all"
                  placeholder="/products"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4 items-center pt-2">
              <div>
                <label className="block text-[10px] font-black uppercase tracking-widest text-slate-500 mb-2">
                  Order
                </label>
                <input
                  required
                  type="number"
                  value={slideForm.order}
                  onChange={(e) =>
                    setSlideForm({
                      ...slideForm,
                      order: Number(e.target.value),
                    })
                  }
                  className="w-full border border-slate-300 rounded-lg p-3 text-sm focus:ring-2 focus:ring-brand-blue focus:border-brand-blue outline-none transition-all"
                />
              </div>
              <div className="flex items-center space-x-3 pt-5">
                <span className="text-[10px] font-black uppercase tracking-widest text-slate-900">
                  Enabled
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setSlideForm({ ...slideForm, enabled: !slideForm.enabled })
                  }
                  className={`flex items-center justify-center p-1 rounded-full transition-colors w-12 h-6 ${
                    slideForm.enabled ? 'bg-brand-blue' : 'bg-slate-300'
                  }`}
                >
                  <div
                    className={`w-4 h-4 rounded-full bg-white transition-transform ${
                      slideForm.enabled ? 'translate-x-3' : '-translate-x-3'
                    }`}
                  />
                </button>
              </div>
            </div>
            <div className="pt-6 flex gap-3">
              <button
                type="submit"
                className="flex-1 bg-brand-blue text-white font-black uppercase tracking-widest text-xs py-3 rounded-lg hover:bg-blue-700 transition-colors shadow-sm"
              >
                Save Slide
              </button>
              {editingSlideId && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingSlideId(null);
                    setSlideForm({
                      image: '',
                      title: '',
                      subtitle: '',
                      buttonText: '',
                      buttonLink: '',
                      enabled: true,
                      order: 0,
                    });
                  }}
                  className="bg-slate-100 text-slate-700 font-black uppercase tracking-widest text-xs py-3 px-6 rounded-lg hover:bg-slate-200 transition-colors"
                >
                  Cancel
                </button>
              )}
            </div>
          </form>
        </div>

        <div className="lg:col-span-2 space-y-4">
          {slides.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-xl p-12 text-center text-sm text-slate-500 font-medium shadow-sm">
              <p className="mb-4">
                No slides in the database yet. The storefront displays built-in RayanSports hero slides until you add or seed custom slides.
              </p>
              <button
                type="button"
                disabled={seeding}
                onClick={seedDefaultSlides}
                className="bg-slate-900 text-white px-5 py-2.5 rounded-lg text-xs font-black uppercase tracking-widest hover:bg-slate-800 transition"
              >
                {seeding ? 'Seeding...' : 'Seed Default Slides'}
              </button>
            </div>
          ) : (
            slides.map((slide, idx) => (
              <div
                key={slide.id}
                className={`bg-white border border-slate-200 rounded-xl p-4 flex flex-col sm:flex-row gap-4 items-center shadow-sm relative overflow-hidden transition-all hover:border-brand-blue/30 group pl-10 ${
                  dragOverSlideIndex === idx
                    ? 'border-brand-blue border-2 border-dashed bg-blue-50/50 scale-[1.01]'
                    : ''
                } ${draggedSlideIndex === idx ? 'opacity-50 scale-[0.98]' : ''}`}
                draggable
                onDragStart={(e) => handleSlideDragStart(e, idx)}
                onDragOver={(e) => handleSlideDragOver(e, idx)}
                onDrop={(e) => handleSlideDrop(e, idx)}
                onDragEnd={handleSlideDragEnd}
              >
                <div className="absolute left-0 top-0 bottom-0 w-8 flex items-center justify-center cursor-grab active:cursor-grabbing text-slate-300 hover:text-slate-500 hover:bg-slate-50 border-r border-slate-100 transition-colors">
                  <GripVertical className="w-4 h-4" />
                </div>
                <div className="w-full sm:w-48 h-32 bg-slate-100 flex-shrink-0 relative rounded-lg border border-slate-200 overflow-hidden">
                  <img
                    src={slide.image}
                    alt={slide.title}
                    className="object-cover w-full h-full transform group-hover:scale-105 transition-transform duration-500"
                    draggable={false}
                    referrerPolicy="no-referrer"
                  />
                  {!slide.enabled && (
                    <div className="absolute inset-0 bg-black/60 flex items-center justify-center text-white text-[10px] font-black tracking-widest">
                      DISABLED
                    </div>
                  )}
                </div>
                <div className="flex-1 min-w-0 w-full text-center sm:text-left">
                  <div className="text-[10px] font-black text-brand-blue mb-1.5 uppercase tracking-widest bg-blue-50 inline-block px-2 py-0.5 rounded">
                    Order: {slide.order}
                  </div>
                  <h3 className="font-bold text-base text-slate-900 truncate mb-1">
                    {slide.title}
                  </h3>
                  <p className="text-sm text-slate-500 line-clamp-2">
                    {slide.subtitle}
                  </p>
                  <div className="mt-3 flex flex-wrap justify-center sm:justify-start gap-4 text-xs font-medium text-slate-400">
                    <span>
                      Button:{' '}
                      <strong className="text-slate-700">{slide.buttonText}</strong>
                    </span>
                    <span>
                      Link:{' '}
                      <strong className="text-slate-700">{slide.buttonLink}</strong>
                    </span>
                  </div>
                </div>
                <div className="flex sm:flex-col gap-2 w-full sm:w-auto mt-4 sm:mt-0 pt-4 sm:pt-0 border-t sm:border-t-0 border-slate-100">
                  <button
                    type="button"
                    onClick={() => editSlide(slide)}
                    className="flex-1 sm:flex-none text-[10px] font-black text-slate-600 bg-slate-100 hover:bg-slate-200 hover:text-slate-900 px-4 py-2 rounded-lg uppercase tracking-widest transition-colors"
                  >
                    Edit
                  </button>
                  {confirmDeleteId === slide.id ? (
                    <div className="flex gap-1">
                      <button
                        type="button"
                        onClick={() => deleteSlide(slide.id)}
                        className="text-[10px] font-black text-white bg-red-600 hover:bg-red-700 px-3 py-2 rounded-lg uppercase tracking-widest"
                      >
                        Confirm
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="text-[10px] font-black text-slate-600 bg-slate-100 px-2.5 py-2 rounded-lg uppercase tracking-widest"
                      >
                        No
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(slide.id)}
                      className="flex-1 sm:flex-none text-[10px] font-black text-red-600 bg-red-50 hover:bg-red-100 hover:text-red-700 px-4 py-2 rounded-lg uppercase tracking-widest transition-colors"
                    >
                      Delete
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}