import { Metadata } from 'next';
import { getCategoriesWithProducts } from '@/lib/catalog';
import { HERO_IMAGES } from '@/lib/categories-data';
import { absoluteUrl } from '@/lib/seo';
import ProductsCatalogClient from '@/components/ProductsCatalogClient';

export const metadata: Metadata = {
  title: 'Custom Sportswear & Gear Catalog',
  description:
    'Browse all 5 RayanSports manufacturing divisions and 33 custom sportswear, activewear, casual leisurewear, sports bags, and headwear product lines.',
  alternates: {
    canonical: '/products',
  },
  openGraph: {
    title: 'Custom Sportswear & Gear Catalog | RayanSports',
    description:
      'Explore custom team uniforms, fitness wear, tracksuits, sports bags, and accessories manufactured in Sialkot.',
    url: absoluteUrl('/products'),
    images: [HERO_IMAGES.sportswearShowcase],
  },
};

export default async function ProductsPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string; q?: string }>;
}) {
  const [categories, resolvedSearchParams] = await Promise.all([
    getCategoriesWithProducts(),
    searchParams,
  ]);

  const initialCategory = resolvedSearchParams.category || 'all';
  const initialSearch = resolvedSearchParams.q || '';

  return (
    <div className="bg-white min-h-screen font-sans text-slate-900">
      <div className="bg-slate-50 border-b border-slate-200 py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <p className="text-xs font-medium text-brand-blue mb-2">
            RayanSports · Complete OEM Catalog
          </p>
          <h1 className="font-display text-3xl sm:text-5xl font-bold text-slate-900 tracking-tight text-balance">
            Custom Sportswear &amp; Equipment
          </h1>
          <p className="mt-3 text-base text-slate-600 max-w-2xl leading-relaxed">
            Browse all 5 manufacturing divisions and 33 custom product lines tailored for sports clubs, universities, fitness labels, and international distributors.
          </p>
        </div>
      </div>

      <ProductsCatalogClient
        categories={categories}
        initialCategory={initialCategory}
        initialSearch={initialSearch}
      />
    </div>
  );
}
