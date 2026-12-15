import { notFound } from 'next/navigation';
import { collection, query, where, getDocs, limit } from 'firebase/firestore/lite';
import { liteDb as db } from '@/lib/firebase-lite';
import { Metadata } from 'next';
import ReactMarkdown from 'react-markdown';
import Link from 'next/link';
import { ChevronRight } from 'lucide-react';

export const revalidate = 60;

async function getPageBySlug(slug: string) {
  try {
    const q = query(
      collection(db, 'pages'),
      where('slug', '==', slug),
      where('isActive', '==', true),
      limit(1)
    );
    const snapshot = await getDocs(q);
    if (!snapshot.empty) {
      return { id: snapshot.docs[0].id, ...snapshot.docs[0].data() } as {
        id: string;
        title: string;
        content: string;
        metaDescription?: string;
      };
    }
  } catch (error) {
    console.error('Error fetching page:', error);
  }
  return null;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const resolvedParams = await params;
  const page = await getPageBySlug(resolvedParams.slug);

  if (!page) {
    return { title: 'Page Not Found' };
  }

  return {
    title: page.title,
    description: page.metaDescription || `Read ${page.title} at RayanSports.`,
    alternates: {
      canonical: `/${resolvedParams.slug}`,
    },
  };
}

export default async function CustomPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const resolvedParams = await params;
  const page = await getPageBySlug(resolvedParams.slug);

  if (!page) {
    notFound();
  }

  return (
    <div className="flex flex-col min-h-screen bg-slate-50 font-sans">
      <div className="bg-slate-900 border-b border-slate-800 pt-14 pb-10">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center text-white">
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight mb-4">
            {page.title}
          </h1>
          <nav className="flex justify-center" aria-label="Breadcrumb">
            <ol className="inline-flex items-center gap-2 text-xs text-slate-400">
              <li>
                <Link href="/" className="hover:text-white transition-colors">
                  Home
                </Link>
              </li>
              <li className="flex items-center gap-2">
                <ChevronRight className="w-3.5 h-3.5 text-slate-500" />
                <span className="text-blue-300 font-medium">{page.title}</span>
              </li>
            </ol>
          </nav>
        </div>
      </div>

      <div className="flex-1 py-12 md:py-16">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="bg-white rounded-xl border border-slate-200 p-8 md:p-12 prose prose-slate max-w-none">
            <ReactMarkdown>{page.content}</ReactMarkdown>
          </div>
        </div>
      </div>
    </div>
  );
}
