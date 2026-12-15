import {
  COMPANY_INFO,
  HERO_IMAGES,
  OFFICIAL_CATEGORIES,
  OFFICIAL_PRODUCTS,
} from './categories-data';
import type { Category, Product } from './catalog';

export function getBaseUrl(): string {
  const raw =
    process.env.APP_URL ||
    process.env.NEXT_PUBLIC_APP_URL ||
    'https://rayansports.com';
  return raw.replace(/\/+$/, '');
}

export function absoluteUrl(path: string): string {
  const base = getBaseUrl();
  if (!path) return base;
  if (path.startsWith('http://') || path.startsWith('https://')) return path;
  const normalized = path.startsWith('/') ? path : `/${path}`;
  return `${base}${normalized}`;
}

export const B2B_FAQS = [
  {
    question: 'What is the minimum order quantity (MOQ) for custom sportswear at RayanSports?',
    answer:
      'Minimum orders start at 15 sets for custom sublimated team uniforms and 30–50 pieces per style for cut-and-sew activewear, hoodies, tracksuits, bags, and headwear, with flexible sizing from Youth XS to Adult 5XL.',
  },
  {
    question: 'How fast is sample and bulk manufacturing turnaround from Sialkot?',
    answer:
      'Custom digital mockups are prepared within 24 hours, physical pre-production samples ship in 7–10 days, and bulk production takes 14–21 days depending on order volume, dispatched via DHL/FedEx air express or ocean freight worldwide.',
  },
  {
    question: 'Which customization and decoration techniques does RayanSports offer?',
    answer:
      'We manufacture in-house using full edge-to-edge dye sublimation, tackle-twill and chenille embroidery, high-density silicone transfers, puff and plastisol screen printing, jacquard knitwear, and private-label woven tags.',
  },
  {
    question: 'How do I get instant factory pricing or start an order?',
    answer:
      `Submit your product line, quantity, and sizing breakdown through our Request Quote form or message our export desk directly on WhatsApp at ${COMPANY_INFO.whatsappFormatted} (${COMPANY_INFO.email}) to receive factory-direct FOB or door-to-door pricing within 24 hours.`,
  },
] as const;

export function buildOrganizationAndSiteJsonLd() {
  const baseUrl = getBaseUrl();

  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': ['Organization', 'SportingGoodsStore'],
        '@id': `${baseUrl}/#organization`,
        name: COMPANY_INFO.name,
        alternateName: 'RayanSports Manufacturer & Exporters',
        url: baseUrl,
        logo: absoluteUrl(HERO_IMAGES.sportswearShowcase),
        image: absoluteUrl(HERO_IMAGES.manufacturingFacility),
        description:
          'Direct OEM and private-label custom sportswear manufacturer and exporter in Sialkot, Pakistan across 5 divisions and 33 custom product lines.',
        email: COMPANY_INFO.email,
        telephone: COMPANY_INFO.whatsappDisplay,
        address: {
          '@type': 'PostalAddress',
          streetAddress: 'Islam Nagar, Bounken, Kashmir Road',
          addressLocality: 'Sialkot',
          addressRegion: 'Punjab',
          addressCountry: 'PK',
        },
        contactPoint: [
          {
            '@type': 'ContactPoint',
            telephone: COMPANY_INFO.whatsappDisplay,
            email: COMPANY_INFO.email,
            contactType: 'sales',
            availableLanguage: ['English', 'Urdu'],
            areaServed: ['US', 'GB', 'CA', 'AU', 'AE', 'EU'],
          },
        ],
        knowsAbout: OFFICIAL_CATEGORIES.map((c) => c.name),
      },
      {
        '@type': 'WebSite',
        '@id': `${baseUrl}/#website`,
        url: baseUrl,
        name: COMPANY_INFO.name,
        description:
          'Custom team uniforms, activewear, casual leisurewear, sports bags, and athletic headwear catalog and B2B quotation portal.',
        publisher: { '@id': `${baseUrl}/#organization` },
        potentialAction: {
          '@type': 'SearchAction',
          target: {
            '@type': 'EntryPoint',
            urlTemplate: `${baseUrl}/products?q={search_term_string}`,
          },
          'query-input': 'required name=search_term_string',
        },
      },
    ],
  };
}

export function buildHomepageFaqJsonLd() {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: B2B_FAQS.map((item) => ({
      '@type': 'Question',
      name: item.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: item.answer,
      },
    })),
  };
}

export function buildCategoryJsonLd(category: Category) {
  const categoryUrl = absoluteUrl(`/products/${category.slug}`);
  const products = category.products || [];

  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          {
            '@type': 'ListItem',
            position: 1,
            name: 'Home',
            item: absoluteUrl('/'),
          },
          {
            '@type': 'ListItem',
            position: 2,
            name: 'Products',
            item: absoluteUrl('/products'),
          },
          {
            '@type': 'ListItem',
            position: 3,
            name: category.name,
            item: categoryUrl,
          },
        ],
      },
      {
        '@type': 'CollectionPage',
        '@id': `${categoryUrl}#collection`,
        url: categoryUrl,
        name: `${category.name} | ${COMPANY_INFO.name}`,
        description: category.description,
        isPartOf: { '@id': `${getBaseUrl()}/#website` },
        mainEntity: {
          '@type': 'ItemList',
          numberOfItems: products.length,
          itemListElement: products.map((product, index) => ({
            '@type': 'ListItem',
            position: index + 1,
            name: product.name,
            url: absoluteUrl(`/products/${category.slug}/${product.slug}`),
          })),
        },
      },
    ],
  };
}

export function buildProductJsonLd(category: Category, product: Product) {
  const productUrl = absoluteUrl(`/products/${category.slug}/${product.slug}`);

  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          {
            '@type': 'ListItem',
            position: 1,
            name: 'Home',
            item: absoluteUrl('/'),
          },
          {
            '@type': 'ListItem',
            position: 2,
            name: 'Products',
            item: absoluteUrl('/products'),
          },
          {
            '@type': 'ListItem',
            position: 3,
            name: category.name,
            item: absoluteUrl(`/products/${category.slug}`),
          },
          {
            '@type': 'ListItem',
            position: 4,
            name: product.name,
            item: productUrl,
          },
        ],
      },
      {
        '@type': 'Product',
        '@id': `${productUrl}#product`,
        name: product.name,
        description: product.description,
        image: [absoluteUrl(product.image)],
        sku: product.sku || product.id,
        category: category.name,
        brand: {
          '@type': 'Brand',
          name: COMPANY_INFO.name,
        },
        manufacturer: {
          '@type': 'Organization',
          name: `${COMPANY_INFO.name} Manufacturer & Exporters`,
        },
        additionalProperty: (product.features || []).map((feature, idx) => ({
          '@type': 'PropertyValue',
          name: `Specification ${idx + 1}`,
          value: feature,
        })),
        offers: {
          '@type': 'Offer',
          url: absoluteUrl(`/request-quote?product=${encodeURIComponent(product.name)}`),
          priceCurrency: 'USD',
          availability: 'https://schema.org/InStock',
          itemCondition: 'https://schema.org/NewCondition',
        },
      },
    ],
  };
}

export function buildCatalogDirectorySummary() {
  return OFFICIAL_CATEGORIES.map((category) => ({
    ...category,
    products: OFFICIAL_PRODUCTS.filter((p) => p.categorySlug === category.slug),
  }));
}
