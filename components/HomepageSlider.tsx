'use client';

import { useState, useEffect } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { collection, query, orderBy, getDocs, limit } from 'firebase/firestore/lite';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { liteDb } from '@/lib/firebase-lite';
import { HERO_IMAGES } from '@/lib/categories-data';

export interface Slide {
  id: string;
  image: string;
  title: string;
  subtitle: string;
  buttonText: string;
  buttonLink: string;
  enabled: boolean;
  order: number;
}

const DEFAULT_SLIDES: Slide[] = [
  {
    id: 'default-1',
    image: HERO_IMAGES.sportswearShowcase,
    title: 'Custom Sportswear Built for Global Teams',
    subtitle:
      'OEM & private label manufacturing in Sialkot, Pakistan. Precision dye-sublimation, tackle-twill, and performance knitwear.',
    buttonText: 'Explore Catalog',
    buttonLink: '/products',
    enabled: true,
    order: 0,
  },
  {
    id: 'default-2',
    image: HERO_IMAGES.manufacturingFacility,
    title: 'Direct Factory OEM Production',
    subtitle:
      'From American football kits and activewear to custom team luggage—engineered to international export quality standards.',
    buttonText: 'Request a Quote',
    buttonLink: '/request-quote',
    enabled: true,
    order: 1,
  },
];

function sanitizeSlideImage(src: string | undefined, fallbackIndex: number): string {
  const fallback =
    fallbackIndex % 2 === 0
      ? HERO_IMAGES.sportswearShowcase
      : HERO_IMAGES.manufacturingFacility;
  if (!src || typeof src !== 'string') return fallback;
  const trimmed = src.trim();
  if (!trimmed) return fallback;
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) {
    return trimmed;
  }
  try {
    const parsed = new URL(trimmed);
    const host = parsed.hostname.toLowerCase();
    if (
      parsed.protocol === 'https:' &&
      (host === 'firebasestorage.googleapis.com' ||
        host.endsWith('.firebasestorage.app') ||
        host === 'storage.googleapis.com')
    ) {
      return trimmed;
    }
  } catch {
    return fallback;
  }
  return fallback;
}

export default function HomepageSlider() {
  const [currentSlide, setCurrentSlide] = useState(0);
  const [slides, setSlides] = useState<Slide[]>(DEFAULT_SLIDES);
  const [isPaused, setIsPaused] = useState(false);

  useEffect(() => {
    let activeFlag = true;
    const fetchSlides = async () => {
      try {
        const q = query(collection(liteDb, 'slideshow'), orderBy('order', 'asc'), limit(10));
        const snapshot = await getDocs(q);
        if (!snapshot.empty && activeFlag) {
          const fetched = snapshot.docs
            .map((doc, idx) => {
              const data = doc.data() as Omit<Slide, 'id'>;
              return {
                id: doc.id,
                ...data,
                image: sanitizeSlideImage(data.image, idx),
              };
            })
            .filter((s) => s.enabled);

          if (fetched.length > 0) {
            setSlides(fetched);
          }
        }
      } catch (error) {
        console.error('Error fetching slides:', error);
      }
    };
    fetchSlides();
    return () => {
      activeFlag = false;
    };
  }, []);

  useEffect(() => {
    if (slides.length <= 1 || isPaused) return;
    const interval = setInterval(() => {
      setCurrentSlide((prev) => (prev >= slides.length - 1 ? 0 : prev + 1));
    }, 6000);
    return () => clearInterval(interval);
  }, [slides.length, isPaused]);

  if (slides.length === 0) return null;

  const safeIndex = currentSlide < slides.length ? currentSlide : 0;
  const activeSlide = slides[safeIndex];

  const handleKeyDown = (event: React.KeyboardEvent<HTMLElement>) => {
    if (slides.length <= 1) return;
    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      setCurrentSlide((prev) => (prev <= 0 ? slides.length - 1 : prev - 1));
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      setCurrentSlide((prev) => (prev >= slides.length - 1 ? 0 : prev + 1));
    }
  };

  return (
    <section
      aria-label="Featured Collections"
      aria-roledescription="carousel"
      tabIndex={0}
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onFocus={() => setIsPaused(true)}
      onBlur={() => setIsPaused(false)}
      onKeyDown={handleKeyDown}
      className="relative w-full h-[64vh] sm:h-[72vh] lg:h-[82vh] min-h-[460px] max-h-[780px] bg-slate-950 overflow-hidden focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand-blue"
    >
      <AnimatePresence initial={false} mode="wait">
        <motion.div
          key={activeSlide.id}
          initial={{ opacity: 0.4 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0.4 }}
          transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
          className="absolute inset-0"
        >
          <Image
            src={activeSlide.image}
            alt={activeSlide.title}
            fill
            className="object-cover"
            priority
            referrerPolicy="no-referrer"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/50 to-slate-950/30" />

          <div className="relative z-10 h-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col justify-end pb-16 sm:pb-24">
            <div className="max-w-2xl">
              <p className="text-xs font-medium text-blue-300 tracking-wide mb-3">
                Sialkot, Pakistan · Custom OEM &amp; Private Label
              </p>
              <h1 className="font-display text-3xl sm:text-5xl lg:text-6xl font-bold text-white tracking-tight text-balance leading-[1.08] mb-4">
                {activeSlide.title}
              </h1>
              <p className="text-base sm:text-lg text-slate-200 leading-relaxed mb-8 max-w-xl">
                {activeSlide.subtitle}
              </p>
              {activeSlide.buttonText && activeSlide.buttonLink && (
                <Link
                  href={activeSlide.buttonLink}
                  className="inline-flex items-center justify-center px-6 py-3 bg-brand-blue hover:bg-blue-700 text-white text-sm font-semibold rounded-lg transition-colors whitespace-nowrap"
                >
                  {activeSlide.buttonText}
                </Link>
              )}
            </div>
          </div>
        </motion.div>
      </AnimatePresence>

      {slides.length > 1 && (
        <>
          <button
            type="button"
            onClick={() =>
              setCurrentSlide((prev) => (prev <= 0 ? slides.length - 1 : prev - 1))
            }
            className="absolute left-4 top-1/2 -translate-y-1/2 z-20 p-3 bg-slate-950/50 hover:bg-slate-950/80 border border-white/15 rounded-lg text-white backdrop-blur-sm transition-colors"
            aria-label="Previous slide"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={() =>
              setCurrentSlide((prev) => (prev >= slides.length - 1 ? 0 : prev + 1))
            }
            className="absolute right-4 top-1/2 -translate-y-1/2 z-20 p-3 bg-slate-950/50 hover:bg-slate-950/80 border border-white/15 rounded-lg text-white backdrop-blur-sm transition-colors"
            aria-label="Next slide"
          >
            <ChevronRight className="w-5 h-5" />
          </button>

          <div className="absolute bottom-6 right-6 z-20 flex items-center gap-2">
            {slides.map((slide, index) => (
              <button
                key={slide.id}
                type="button"
                onClick={() => setCurrentSlide(index)}
                className={`h-1.5 rounded-full transition-all ${
                  index === safeIndex ? 'w-8 bg-white' : 'w-3 bg-white/45 hover:bg-white/75'
                }`}
                aria-label={`Show slide ${index + 1}`}
              />
            ))}
          </div>
        </>
      )}
    </section>
  );
}
