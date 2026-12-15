import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Metadata } from 'next';
import { Check, MessageCircle, ArrowRight } from 'lucide-react';
import { getCategoryBySlug, getProductBySlug, normalizeImage } from '@/lib/catalog';
import { COMPANY_INFO, HERO_IMAGES } from '@/lib/categories-data';
import { absoluteUrl, buildProductJsonLd } from '@/lib/seo';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ categorySlug: string; productSlug: string }>;
}): Promise<Metadata> {
  const resolvedParams = await params;
  const product = await getProductBySlug(
    resolvedParams.categorySlug,
    resolvedParams.productSlug
  );

  if (!product) {
    return { title: 'Product Not Found' };
  }

  return {
    title: `Custom ${product.name}`,
    description: product.description,
    alternates: {
      canonical: `/products/${resolvedParams.categorySlug}/${product.slug}`,
    },
    openGraph: {
      title: `Custom ${product.name} | RayanSports`,
      description: product.description,
      url: absoluteUrl(`/products/${resolvedParams.categorySlug}/${product.slug}`),
      images: [product.image || HERO_IMAGES.teamUniforms],
    },
  };
}

export default async function ProductPage({
  params,
}: {
  params: Promise<{ categorySlug: string; productSlug: string }>;
}) {
  const resolvedParams = await params;
  const category = await getCategoryBySlug(resolvedParams.categorySlug);

  if (!category) {
    notFound();
  }

  const product = await getProductBySlug(
    resolvedParams.categorySlug,
    resolvedParams.productSlug
  );

  if (!product) {
    notFound();
  }

  const productJsonLd = buildProductJsonLd(category, product);
  const relatedProducts = (category.products || [])
    .filter((item) => item.slug !== product.slug)
    .slice(0, 3);

  return (
    <div className="bg-white min-h-screen pb-20 font-sans text-slate-900">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(productJsonLd).replace(/</g, '\\u003c'),
        }}
      />

      {/* Breadcrumb */}
      <div className="bg-slate-50 border-b border-slate-200 py-4">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-wrap items-center gap-2 text-xs font-medium text-slate-500">
          <Link href="/products" className="hover:text-brand-blue transition-colors">
            Products
          </Link>
          <span aria-hidden="true">/</span>
          <Link
            href={`/products/${category.slug}`}
            className="hover:text-brand-blue transition-colors"
          >
            {category.name}
          </Link>
          <span aria-hidden="true">/</span>
          <span className="text-slate-900 font-semibold">{product.name}</span>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
          {/* Sticky Gallery Left */}
          <div className="lg:col-span-6 lg:sticky lg:top-24">
            <div className="relative aspect-[4/3] rounded-xl overflow-hidden border border-slate-200 bg-slate-100">
              <Image
                src={product.image || HERO_IMAGES.teamUniforms}
                alt={`Custom ${product.name} manufactured by RayanSports`}
                fill
                className="object-cover"
                priority
                referrerPolicy="no-referrer"
              />
            </div>
          </div>

          {/* Purchase / Inquiry Module Right */}
          <div className="lg:col-span-6 flex flex-col space-y-6">
            <div>
              <div className="flex items-center gap-2 text-xs text-slate-500 mb-2">
                <span>{category.name}</span>
                {product.sku && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">SKU {product.sku}</span>
                  </>
                )}
              </div>
              <h1 className="font-display text-3xl sm:text-4xl font-bold text-slate-900 tracking-tight text-balance">
                {product.name}
              </h1>
              <p className="mt-4 text-base text-slate-600 leading-relaxed">
                {product.description}
              </p>
            </div>

            {Array.isArray(product.features) && product.features.length > 0 && (
              <div className="border-t border-slate-200 pt-6">
                <h2 className="font-display text-sm font-semibold text-slate-900 mb-3">
                  Technical Specifications
                </h2>
                <ul className="space-y-2.5">
                  {product.features.map((feature: string, idx: number) => (
                    <li key={idx} className="flex items-start gap-2.5 text-sm text-slate-600">
                      <Check className="w-4 h-4 text-brand-blue mt-0.5 shrink-0" />
                      <span>{feature}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="bg-slate-50 p-6 rounded-xl border border-slate-200">
              <h2 className="font-display text-sm font-semibold text-slate-900 mb-4">
                OEM Customization Options
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                <div>
                  <span className="font-semibold text-slate-900 block">Sizing</span>
                  <span className="text-slate-600">Youth &amp; Adult (XS – 5XL)</span>
                </div>
                <div>
                  <span className="font-semibold text-slate-900 block">Fabrics</span>
                  <span className="text-slate-600">Polyester, Spandex, Mesh, Fleece</span>
                </div>
                <div>
                  <span className="font-semibold text-slate-900 block">Decoration</span>
                  <span className="text-slate-600">Sublimation, Embroidery, Screen Print</span>
                </div>
                <div>
                  <span className="font-semibold text-slate-900 block">Private Label</span>
                  <span className="text-slate-600">Custom woven tags &amp; packaging</span>
                </div>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 pt-2">
              <Link
                href={`/request-quote?product=${encodeURIComponent(product.name)}`}
                className="flex-1 inline-flex justify-center items-center px-6 py-3.5 rounded-lg text-sm font-semibold text-white bg-brand-blue hover:bg-blue-700 transition-colors whitespace-nowrap"
              >
                Request Custom Quote
              </Link>
              <a
                href={`${COMPANY_INFO.whatsappHref}?text=${encodeURIComponent(
                  `Hello RayanSports, I would like a quote for custom ${product.name}.`
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 inline-flex justify-center items-center gap-2 px-6 py-3.5 border border-slate-300 rounded-lg text-sm font-semibold text-slate-900 bg-white hover:bg-slate-50 transition-colors whitespace-nowrap"
              >
                <MessageCircle className="w-4 h-4 text-emerald-600" />
                <span>WhatsApp {COMPANY_INFO.whatsappDisplay}</span>
              </a>
            </div>
          </div>
        </div>
      </div>

      {/* Articles / Variations Section */}
      {product.articles && product.articles.length > 0 && (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-20 border-t border-slate-200 pt-14">
          <div className="mb-10">
            <p className="text-xs font-medium text-brand-blue mb-1">Design Variations</p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
              Featured {product.name} Articles
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
            {product.articles.map((article) => (
              <div
                key={article.articleNumber}
                className="group flex flex-col border border-slate-200 rounded-xl bg-white overflow-hidden hover:shadow-md transition-all"
              >
                <div className="relative aspect-[4/5] bg-slate-100 overflow-hidden border-b border-slate-200">
                  <Image
                    src={normalizeImage(
                      article.image,
                      product.image || HERO_IMAGES.teamUniforms
                    )}
                    alt={article.name}
                    fill
                    className="object-contain p-4 group-hover:scale-105 transition-transform duration-500"
                    referrerPolicy="no-referrer"
                  />
                </div>
                <div className="p-4 flex flex-col flex-1">
                  <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
                    <span className="font-mono tabular-nums">{article.articleNumber}</span>
                    <span>{article.color}</span>
                  </div>
                  <h3 className="font-display text-sm font-semibold text-slate-900">
                    {article.name}
                  </h3>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Related Products in Category */}
      {relatedProducts.length > 0 && (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-20 border-t border-slate-200 pt-14">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <p className="text-xs font-medium text-brand-blue mb-1">{category.name}</p>
              <h2 className="font-display text-2xl font-bold text-slate-900 tracking-tight">
                More Custom Lines in This Division
              </h2>
            </div>
            <Link
              href={`/products/${category.slug}`}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-blue hover:text-slate-900 transition-colors whitespace-nowrap"
            >
              <span>View Full {category.name}</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {relatedProducts.map((related) => (
              <Link
                key={related.id}
                href={`/products/${category.slug}/${related.slug}`}
                className="group bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col hover:-translate-y-0.5 hover:shadow-md transition-all"
              >
                <div className="relative aspect-[4/3] bg-slate-100 overflow-hidden">
                  <Image
                    src={related.image || HERO_IMAGES.teamUniforms}
                    alt={related.name}
                    fill
                    className="object-cover group-hover:scale-105 transition-transform duration-500"
                    referrerPolicy="no-referrer"
                  />
                </div>
                <div className="p-5 flex-1 flex flex-col justify-between">
                  <div>
                    <h3 className="font-display text-base font-semibold text-slate-900 group-hover:text-brand-blue transition-colors mb-1.5">
                      {related.name}
                    </h3>
                    <p className="text-sm text-slate-600 line-clamp-2 leading-relaxed">
                      {related.description}
                    </p>
                  </div>
                  <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs font-semibold text-brand-blue">
                    <span>View Product</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
