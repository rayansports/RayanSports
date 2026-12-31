import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Metadata } from 'next';
import { ArrowRight, MessageCircle } from 'lucide-react';
import { getCategoryBySlug } from '@/lib/catalog';
import { COMPANY_INFO, HERO_IMAGES } from '@/lib/categories-data';
import { absoluteUrl, buildCategoryJsonLd } from '@/lib/seo';
import ProductImage from '@/components/ProductImage';
import AddToQuoteButton from '@/components/AddToQuoteButton';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ categorySlug: string }>;
}): Promise<Metadata> {
  const resolvedParams = await params;
  const category = await getCategoryBySlug(resolvedParams.categorySlug);

  if (!category) {
    return { title: 'Category Not Found' };
  }

  return {
    title: `${category.name} Manufacturer`,
    description: category.description,
    alternates: {
      canonical: `/products/${category.slug}`,
    },
    openGraph: {
      title: `${category.name} | RayanSports Manufacturing`,
      description: category.description,
      url: absoluteUrl(`/products/${category.slug}`),
      images: [category.image || HERO_IMAGES.teamUniforms],
    },
  };
}

export default async function CategoryPage({
  params,
}: {
  params: Promise<{ categorySlug: string }>;
}) {
  const resolvedParams = await params;
  const category = await getCategoryBySlug(resolvedParams.categorySlug);

  if (!category) {
    notFound();
  }

  const categoryProducts = category.products || [];
  const categoryJsonLd = buildCategoryJsonLd(category);

  return (
    <div className="bg-white min-h-screen font-sans text-slate-900">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(categoryJsonLd).replace(/</g, '\\u003c'),
        }}
      />

      <div className="relative bg-slate-950 py-20 border-b border-slate-200 overflow-hidden">
        <ProductImage
          src={category.image || HERO_IMAGES.teamUniforms}
          alt={category.name}
          fill
          priority
          sizes="100vw"
          className="object-cover opacity-30"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/60 to-slate-950/40" />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <nav
            aria-label="Breadcrumb"
            className="flex items-center gap-2 text-xs text-slate-300 mb-4"
          >
            <Link href="/products" className="hover:text-white transition-colors">
              Products
            </Link>
            <span aria-hidden="true">/</span>
            <span className="text-blue-300" aria-current="page">
              {category.name}
            </span>
          </nav>
          <h1 className="font-display text-3xl sm:text-5xl font-bold text-white tracking-tight text-balance">
            {category.name}
          </h1>
          <p className="mt-3 text-base text-slate-200 max-w-2xl leading-relaxed">
            {category.description}
          </p>
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <Link
              href={`/request-quote?product=${encodeURIComponent(category.name)}`}
              className="px-5 py-2.5 bg-brand-blue hover:bg-blue-700 text-white text-xs font-semibold rounded-lg transition-colors whitespace-nowrap"
            >
              Request Category Quote
            </Link>
            <a
              href={`${COMPANY_INFO.whatsappHref}?text=${encodeURIComponent(
                `Hello RayanSports, I would like catalog pricing for ${category.name}.`
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-5 py-2.5 border border-white/25 bg-white/10 hover:bg-white/20 text-white text-xs font-semibold rounded-lg transition-colors whitespace-nowrap"
            >
              <MessageCircle className="w-4 h-4 text-emerald-400" />
              <span>WhatsApp {COMPANY_INFO.whatsappDisplay}</span>
            </a>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="flex items-center justify-between mb-8">
          <h2 className="font-display text-xl font-bold text-slate-900">
            Available Product Lines
          </h2>
          <span className="font-mono tabular-nums text-xs text-slate-500">
            {categoryProducts.length} items
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {categoryProducts.length > 0 ? (
            categoryProducts.map((product) => {
              const whatsappUrl = `${COMPANY_INFO.whatsappHref}?text=${encodeURIComponent(
                `Hello RayanSports, please send pricing and MOQ for custom ${product.name}.`
              )}`;

              return (
                <div
                  key={product.id}
                  className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col group transition-all hover:-translate-y-0.5 hover:shadow-md"
                >
                  <Link
                    href={`/products/${category.slug}/${product.slug}`}
                    className="block relative aspect-[4/3] overflow-hidden bg-slate-100"
                  >
                    <ProductImage
                      src={product.image || HERO_IMAGES.teamUniforms}
                      alt={product.name}
                      fill
                      sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                      className="object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                  </Link>
                  <div className="p-6 flex flex-col flex-grow justify-between">
                    <div>
                      <div className="flex items-center justify-between text-xs text-slate-500 mb-1.5">
                        <span>{category.name}</span>
                        {product.sku && (
                          <span className="font-mono tabular-nums">{product.sku}</span>
                        )}
                      </div>
                      <Link href={`/products/${category.slug}/${product.slug}`}>
                        <h3 className="font-display text-lg font-semibold text-slate-900 group-hover:text-brand-blue mb-2 transition-colors">
                          {product.name}
                        </h3>
                      </Link>
                      <p className="text-slate-600 text-sm line-clamp-3 leading-relaxed">
                        {product.description}
                      </p>
                    </div>

                    <div className="flex items-center justify-between gap-2 mt-6 pt-4 border-t border-slate-100">
                      <Link
                        href={`/products/${category.slug}/${product.slug}`}
                        className="inline-flex items-center gap-1 text-xs text-brand-blue font-semibold hover:underline whitespace-nowrap"
                      >
                        <span>View Specs</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                      <div className="flex items-center gap-2">
                        <a
                          href={whatsappUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center justify-center p-2 border border-emerald-600/30 bg-emerald-50 text-emerald-700 hover:bg-emerald-600 hover:text-white rounded-lg transition-colors"
                          aria-label={`Order ${product.name} via WhatsApp`}
                          title="Inquire on WhatsApp"
                        >
                          <MessageCircle className="w-3.5 h-3.5" />
                        </a>
                        <AddToQuoteButton
                          id={product.id}
                          name={product.name}
                          categoryName={category.name}
                          categorySlug={category.slug}
                          slug={product.slug}
                          sku={product.sku}
                          image={product.image}
                          variant="card"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              );
            })
          ) : (
            <div className="col-span-full text-center py-12 border border-slate-200 rounded-xl bg-slate-50">
              <p className="text-sm text-slate-600">More products coming soon to this category.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
