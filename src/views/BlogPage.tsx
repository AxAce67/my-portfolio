'use client';

import BlogPostList from '@/components/blog/BlogPostList';
import { TransitionLink } from '@/components/ui/TransitionLink';
import { useTranslations } from '@/hooks/useTranslations';
import type { BlogPost } from '@/lib/blog';
import { navigationStateKeys, readSessionValue, writeSessionValue } from '@/lib/navigationState';

export default function BlogPage({ posts }: { posts: BlogPost[] | null }) {
  const t = useTranslations('Blog');
  const serversT = useTranslations('Servers');

  return (
    <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-20">
      <div className="mb-8">
        <TransitionLink
          href="/"
          direction="backward"
          className="back-link"
          onClick={() => {
            // only when the reader came from home (it saved a scroll position)
            if (readSessionValue(navigationStateKeys.homeScrollY) !== null) {
              writeSessionValue(navigationStateKeys.returnToProjects, '1');
            }
          }}
        >
          {serversT('backHome')}
        </TransitionLink>
        <h1 className="text-3xl sm:text-4xl font-bold tracking-tight mt-5">{t('heading')}</h1>
        <p className="text-sm text-muted-foreground mt-2">{t('description')}</p>
      </div>
      <BlogPostList posts={posts} headingLevel="h2" />
    </section>
  );
}
