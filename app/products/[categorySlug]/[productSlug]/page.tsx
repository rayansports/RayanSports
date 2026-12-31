import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Metadata } from 'next';
import { Check, MessageCircle, ArrowRight } from 'lucide-react';
import { getCategoryBySlug, getProductBySlug, normalizeImage } from '@/lib/catalog';
import { COMPANY_INFO, HERO_IMAGES } from '@/lib/categories-data';
import { absoluteUrl, buildProductJsonLd } from '@/lib/seo';
import ProductImage from '@/components/ProductImage';
import AddToQuoteButton from '@/components/AddToQuoteButton';
import ProductSpecActions from '@/components/ProductSpecActions';

const SIZING_REFERENCE_ROWS = [
  { group: 'Youth XS – XL', chest: '28 – 36', waist: '23 – 29', length: '21 – 26' },
  { group: 'Adult S', chest: '36 – 38', waist: '29 – 31', length: '27' },
  { group: 'Adult M', chest: '39 – 41', waist: '32 – 34', length: '28' },
  { group: 'Adult L', chest: '42 – 44', waist: '35 – 37', length: '29.5' },
  { group: 'Adult XL', chest: '45 – 48', waist: '38 – 41', length: '31' },
  { group: 'Adult 2XL – 5XL', chest: '49 – 60', waist: '42 – 52', length: '32 – 35' },
] as const;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ categorySlug: string; productSlug: string }>;
}): Promise<Metadata> {
  const resolvedParams = await params;
  const product = await getProductBySlug(resolvedParams.categorySlug, resolvedParams.productSlug);
  if (!product) return { title: 'Product Not Found' };

  return {
    title: `Custom ${product.name}`,
    description: product.description,
    alternates: { canonical: `/products/${resolvedParams.categorySlug}/${product.slug}` },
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
  if (!category) notFound();

  const product = await getProductBySlug(resolvedParams.categorySlug, resolvedParams.productSlug);
  if (!product) notFound();

  const productJsonLd = buildProductJsonLd(category, product);
  const relatedProducts = (category.products || [])
    .filter((item) => item.slug !== product.slug)
    .slice(0, 3);

  const isUniform = category.slug === 'team-sports-uniforms';
  const moqLabel = isUniform ? '15 sets' : '30–50 pcs';
  const whatsappUrl = `${COMPANY_INFO.whatsappHref}?text=${encodeURIComponent(
    `Hello RayanSports, I would like a quote for custom ${product.name}.`
  )}`;

  return (
    <div className="bg-white min-h-screen pb-24 sm:pb-20 font-sans text-slate-900">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(productJsonLd).replace(/</g, '\\u003c'),
        }}
      />

      <div className="bg-slate-50 border-b border-slate-200 py-4">
        <nav
          aria-label="Breadcrumb"
          className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-wrap items-center gap-2 text-xs font-medium text-slate-500"
        >
          <Link href="/products" className="hover:text-brand-blue transition-colors">
            Products
          </Link>
          <span aria-hidden="true">/</span>
          <Link href={`/products/${category.slug}`} className="hover:text-brand-blue transition-colors">
            {category.name}
          </Link>
          <span aria-hidden="true">/</span>
          <span className="text-slate-900 font-semibold" aria-current="page">
            {product.name}
          </span>
        </nav>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
          <div className="lg:col-span-6 lg:sticky lg:top-24 space-y-4">
            <div className="relative aspect-[4/3] rounded-xl overflow-hidden border border-slate-200 bg-slate-100">
              <ProductImage
                src={product.image || HERO_IMAGES.teamUniforms}
                alt={`Custom ${product.name} manufactured by RayanSports`}
                fill
                priority
                sizes="(max-width: 1024px) 100vw, 50vw"
                className="object-cover"
              />
            </div>
            <ProductSpecActions productName={product.name} />
          </div>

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
              <p className="mt-4 text-base text-slate-600 leading-relaxed">{product.description}</p>
            </div>

            <div className="grid grid-cols-3 gap-4 border-y border-slate-200 py-4 text-left">
              <div>
                <span className="text-xs text-slate-500 block">Starting MOQ</span>
                <span className="font-mono tabular-nums text-sm font-semibold text-slate-900">{moqLabel}</span>
              </div>
              <div>
                <span className="text-xs text-slate-500 block">Sample Lead</span>
                <span className="font-mono tabular-nums text-sm font-semibold text-slate-900">7–10 days</span>
              </div>
              <div>
                <span className="text-xs text-slate-500 block">Bulk Delivery</span>
                <span className="font-mono tabular-nums text-sm font-semibold text-slate-900">14–21 days</span>
              </div>
            </div>

            {Array.isArray(product.features) && product.features.length > 0 && (
              <div>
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

            <div className="border border-slate-200 rounded-xl overflow-hidden">
              <div className="bg-slate-50 px-5 py-3 border-b border-slate-200 flex items-center justify-between">
                <h2 className="font-display text-sm font-semibold text-slate-900">
                  Sizing Reference Guide
                </h2>
                <span className="text-xs text-slate-500">Inches · Custom grading available</span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 bg-white text-slate-500">
                      <th className="py-2.5 px-4 font-semibold">Size</th>
                      <th className="py-2.5 px-4 font-semibold">Chest</th>
                      <th className="py-2.5 px-4 font-semibold">Waist</th>
                      <th className="py-2.5 px-4 font-semibold">Length</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-mono tabular-nums text-slate-700">
                    {SIZING_REFERENCE_ROWS.map((row) => (
                      <tr key={row.group} className="bg-white hover:bg-slate-50/70">
                        <td className="py-2.5 px-4 font-sans font-semibold text-slate-900 whitespace-nowrap">
                          {row.group}
                        </td>
                        <td className="py-2.5 px-4">{row.chest}&Prime;</td>
                        <td className="py-2.5 px-4">{row.waist}&Prime;</td>
                        <td className="py-2.5 px-4">{row.length}&Prime;</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="flex flex-col gap-3 pt-2 print:hidden">
              <div className="flex flex-col sm:flex-row gap-3">
                <Link
                  href={`/request-quote?product=${encodeURIComponent(product.name)}`}
                  className="flex-1 inline-flex justify-center items-center px-6 py-3.5 rounded-lg text-sm font-semibold text-white bg-brand-blue hover:bg-blue-700 transition-colors whitespace-nowrap"
                >
                  Request Custom Quote
                </Link>
                <AddToQuoteButton
                  id={product.id}
                  name={product.name}
                  categoryName={category.name}
                  categorySlug={category.slug}
                  slug={product.slug}
                  sku={product.sku}
                  image={product.image}
                  variant="detail"
                />
              </div>
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full inline-flex justify-center items-center gap-2 px-6 py-3 border border-emerald-600/40 bg-emerald-50 text-emerald-800 hover:bg-emerald-600 hover:text-white rounded-lg text-sm font-semibold transition-colors whitespace-nowrap"
              >
                <MessageCircle className="w-4 h-4 shrink-0" />
                <span>WhatsApp Export Desk ({COMPANY_INFO.whatsappDisplay})</span>
              </a>
            </div>
          </div>
        </div>
      </div>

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
                  <ProductImage
                    src={normalizeImage(article.image, product.image || HERO_IMAGES.teamUniforms)}
                    alt={article.name}
                    fill
                    sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                    className="object-contain p-4 group-hover:scale-105 transition-transform duration-500"
                  />
                </div>
                <div className="p-4 flex flex-col flex-1">
                  <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
                    <span className="font-mono tabular-nums">{article.articleNumber}</span>
                    <span>{article.color}</span>
                  </div>
                  <h3 className="font-display text-sm font-semibold text-slate-900">{article.name}</h3>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {relatedProducts.length > 0 && (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-20 border-t border-slate-200 pt-14 print:hidden">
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
                  <ProductImage
                    src={related.image || HERO_IMAGES.teamUniforms}
                    alt={related.name}
                    fill
                    sizes="(max-width: 768px) 100vw, 33vw"
                    className="object-cover group-hover:scale-105 transition-transform duration-500"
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

      <div className="sm:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur-sm border-t border-slate-200 px-3 py-2 flex items-center gap-2 print:hidden">
        <a
          href={whatsappUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold whitespace-nowrap"
        >
          <MessageCircle className="w-3.5 h-3.5 shrink-0" />
          <span>WhatsApp</span>
        </a>
        <Link
          href={`/request-quote?product=${encodeURIComponent(product.name)}`}
          className="flex-1 inline-flex items-center justify-center py-2.5 rounded-lg bg-brand-blue text-white text-xs font-semibold whitespace-nowrap"
        >
          Request Quote
        </Link>
      </div>
    </div>
  );
}
