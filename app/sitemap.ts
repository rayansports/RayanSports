import type { MetadataRoute } from 'next';
import { collection, getDocs, query, where, limit } from 'firebase/firestore/lite';
import { liteDb } from '@/lib/firebase-lite';
import { getCategoriesWithProducts } from '@/lib/catalog';
import { getBaseUrl } from '@/lib/seo';

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = getBaseUrl();
  const now = new Date();

  const staticRoutes: MetadataRoute.Sitemap = [
    {
      url: `${baseUrl}/`,
      lastModified: now,
      changeFrequency: 'weekly',
      priority: 1,
    },
    {
      url: `${baseUrl}/products`,
      lastModified: now,
      changeFrequency: 'weekly',
      priority: 0.95,
    },
    {
      url: `${baseUrl}/request-quote`,
      lastModified: now,
      changeFrequency: 'monthly',
      priority: 0.9,
    },
    {
      url: `${baseUrl}/about`,
      lastModified: now,
      changeFrequency: 'monthly',
      priority: 0.8,
    },
    {
      url: `${baseUrl}/contact`,
      lastModified: now,
      changeFrequency: 'monthly',
      priority: 0.8,
    },
  ];

  const categories = await getCategoriesWithProducts();

  const categoryRoutes: MetadataRoute.Sitemap = categories.map((category) => ({
    url: `${baseUrl}/products/${category.slug}`,
    lastModified: now,
    changeFrequency: 'weekly',
    priority: 0.85,
  }));

  const productRoutes: MetadataRoute.Sitemap = categories.flatMap((category) =>
    (category.products || []).map((product) => ({
      url: `${baseUrl}/products/${category.slug}/${product.slug}`,
      lastModified: now,
      changeFrequency: 'weekly' as const,
      priority: 0.8,
    }))
  );

  let customPageRoutes: MetadataRoute.Sitemap = [];
  try {
    const pagesQ = query(
      collection(liteDb, 'pages'),
      where('isActive', '==', true),
      limit(50)
    );
    const snapshot = await getDocs(pagesQ);
    customPageRoutes = snapshot.docs
      .map((doc) => doc.data() as { slug?: string })
      .filter((page) => Boolean(page.slug))
      .map((page) => ({
        url: `${baseUrl}/${page.slug}`,
        lastModified: now,
        changeFrequency: 'monthly' as const,
        priority: 0.6,
      }));
  } catch {
    // Firestore custom pages optional during offline/build
  }

  return [...staticRoutes, ...categoryRoutes, ...productRoutes, ...customPageRoutes];
}
