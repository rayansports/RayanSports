import { collection, query, getDocs, where, limit } from 'firebase/firestore/lite';
import { liteDb as db } from './firebase-lite';
import {
  OFFICIAL_CATEGORIES,
  OFFICIAL_PRODUCTS,
  getOfficialCategoryBySlug,
  getOfficialProductsByCategorySlug,
  getOfficialProductBySlug,
  HERO_IMAGES,
} from './categories-data';

export interface Article {
  articleNumber: string;
  name: string;
  image: string;
  color: string;
}

export interface Product {
  id: string;
  categoryId: string;
  categorySlug?: string;
  name: string;
  slug: string;
  image: string;
  description: string;
  features: string[];
  articles?: Article[];
  price?: string | number;
  sku?: string;
  isActive?: boolean;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  image: string;
  description: string;
  products?: Product[];
}

const LEGACY_GENERIC_IMAGES = new Set<string>([
  '/images/cat-team-uniforms.jpg',
  '/images/cat-activewear-fitness.jpg',
  '/images/cat-casual-leisurewear.jpg',
  '/images/cat-bags-headwear.jpg',
  '/images/cat-casual-bags-headwear.jpg',
]);

export function normalizeImage(src: string | undefined, fallback: string): string {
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

function resolveCatalogImage(
  dbSrc: string | undefined,
  preferredOfficialSrc: string | undefined,
  fallback: string
): string {
  const normalized = normalizeImage(dbSrc, preferredOfficialSrc || fallback);
  if (preferredOfficialSrc && LEGACY_GENERIC_IMAGES.has(normalized)) {
    return preferredOfficialSrc;
  }
  return normalized;
}

export async function getCategories(): Promise<Category[]> {
  let dbCategories: Category[] = [];
  try {
    const q = query(collection(db, 'categories'), limit(50));
    const snapshot = await getDocs(q);
    dbCategories = snapshot.docs.map((doc) => {
      const data = doc.data() as Omit<Category, 'id'>;
      const official = getOfficialCategoryBySlug(data.slug);
      return {
        id: doc.id,
        ...data,
        image: resolveCatalogImage(
          data.image,
          official?.image,
          official?.image || HERO_IMAGES.teamUniforms
        ),
      };
    });
  } catch (error) {
    console.error('Error fetching categories from Firestore:', error);
  }

  // Merge official 5 categories with any custom Firestore categories without duplicating slugs
  const mergedMap = new Map<string, Category>();
  for (const cat of OFFICIAL_CATEGORIES) {
    mergedMap.set(cat.slug, {
      id: cat.id,
      name: cat.name,
      slug: cat.slug,
      image: cat.image,
      description: cat.description,
    });
  }
  for (const dbCat of dbCategories) {
    if (dbCat.slug) {
      mergedMap.set(dbCat.slug, dbCat);
    }
  }

  return Array.from(mergedMap.values());
}

export async function getCategoriesWithProducts(): Promise<Category[]> {
  const categories = await getCategories();
  let dbProducts: Product[] = [];
  try {
    const q = query(collection(db, 'products'), limit(200));
    const snapshot = await getDocs(q);
    dbProducts = snapshot.docs
      .map((doc) => {
        const data = doc.data() as Omit<Product, 'id'>;
        return {
          id: doc.id,
          ...data,
          image: normalizeImage(data.image, HERO_IMAGES.teamUniforms),
        };
      })
      .filter((p) => p.isActive !== false);
  } catch (error) {
    console.error('Error fetching all products from Firestore:', error);
  }

  return categories.map((category) => {
    const officialForCat = getOfficialProductsByCategorySlug(category.slug);
    const dbForCat = dbProducts.filter(
      (p) => p.categoryId === category.id || p.categorySlug === category.slug
    );
    const prodMap = new Map<string, Product>();

    for (const op of officialForCat) {
      prodMap.set(op.slug, {
        ...op,
        categoryId: category.id,
      });
    }
    for (const dp of dbForCat) {
      if (dp.slug) {
        const officialProd = prodMap.get(dp.slug);
        prodMap.set(dp.slug, {
          ...dp,
          categorySlug: category.slug,
          image: resolveCatalogImage(
            dp.image,
            officialProd?.image,
            category.image || HERO_IMAGES.teamUniforms
          ),
        });
      }
    }

    return {
      ...category,
      products: Array.from(prodMap.values()),
    };
  });
}

export async function getCategoryBySlug(slug: string): Promise<Category | null> {
  const officialCategory = getOfficialCategoryBySlug(slug);
  let dbCategory: Category | null = null;
  let dbProducts: Product[] = [];

  try {
    const q = query(collection(db, 'categories'), where('slug', '==', slug), limit(1));
    const snapshot = await getDocs(q);
    if (!snapshot.empty) {
      const categoryDoc = snapshot.docs[0];
      const data = categoryDoc.data() as Omit<Category, 'id'>;
      dbCategory = {
        id: categoryDoc.id,
        ...data,
        image: resolveCatalogImage(
          data.image,
          officialCategory?.image,
          officialCategory?.image || HERO_IMAGES.teamUniforms
        ),
      };

      const pQ = query(collection(db, 'products'), where('categoryId', '==', dbCategory.id), limit(100));
      const pSnapshot = await getDocs(pQ);
      dbProducts = pSnapshot.docs
        .map((doc) => {
          const pData = doc.data() as Omit<Product, 'id'>;
          const officialProd = getOfficialProductBySlug(slug, pData.slug);
          return {
            id: doc.id,
            ...pData,
            categorySlug: slug,
            image: resolveCatalogImage(
              pData.image,
              officialProd?.image,
              dbCategory?.image || HERO_IMAGES.teamUniforms
            ),
          };
        })
        .filter((p) => p.isActive !== false);
    }
  } catch (error) {
    console.error('Error fetching category:', error);
  }

  const baseCategory: Category | null =
    dbCategory ||
    (officialCategory
      ? {
          id: officialCategory.id,
          name: officialCategory.name,
          slug: officialCategory.slug,
          image: officialCategory.image,
          description: officialCategory.description,
        }
      : null);

  if (!baseCategory) return null;

  const officialProducts = getOfficialProductsByCategorySlug(slug);
  const prodMap = new Map<string, Product>();

  for (const op of officialProducts) {
    prodMap.set(op.slug, {
      ...op,
      categoryId: baseCategory.id,
    });
  }
  for (const dp of dbProducts) {
    if (dp.slug) {
      prodMap.set(dp.slug, dp);
    }
  }

  baseCategory.products = Array.from(prodMap.values());
  return baseCategory;
}

export async function getProductBySlug(
  categorySlug: string,
  productSlug: string
): Promise<Product | null> {
  const officialProduct = getOfficialProductBySlug(categorySlug, productSlug);
  const officialCat = getOfficialCategoryBySlug(categorySlug);

  try {
    const q = query(collection(db, 'products'), where('slug', '==', productSlug), limit(1));
    const snapshot = await getDocs(q);
    if (!snapshot.empty) {
      const data = snapshot.docs[0].data() as Omit<Product, 'id'>;
      if (data.isActive !== false) {
        return {
          id: snapshot.docs[0].id,
          ...data,
          categorySlug,
          image: resolveCatalogImage(
            data.image,
            officialProduct?.image,
            officialProduct?.image || officialCat?.image || HERO_IMAGES.teamUniforms
          ),
        };
      }
    }
  } catch (error) {
    console.error('Error fetching product:', error);
  }

  if (officialProduct) {
    return { ...officialProduct };
  }

  return null;
}
