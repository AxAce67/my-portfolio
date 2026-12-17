import type { Metadata } from 'next';
import { getValidLocale } from '@/i18n/locales';
import { createPageMetadata } from '@/lib/metadata';
import { getBlogPosts } from '@/lib/server/zenn';
import BlogPage from '@/views/BlogPage';

type Props = {
  params: Promise<{ locale: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  return createPageMetadata(getValidLocale(locale), 'blog');
}

export default async function Page() {
  return <BlogPage posts={await getBlogPosts()} />;
}
