import { useTranslations } from '@/hooks/useTranslations';
import { ScrollReveal } from '@/components/ui/ScrollReveal';
import { TransitionLink } from '@/components/ui/TransitionLink';
import { navigationStateKeys, writeSessionValue } from '@/lib/navigationState';
import BlogPostList from '@/components/blog/BlogPostList';
import type { BlogPost } from '@/lib/blog';

export default function BlogSection({ posts }: { posts: BlogPost[] | null }) {
  const t = useTranslations('Blog');
  const projectsT = useTranslations('Projects');

  return (
    <section id="blog" className="py-10 sm:py-12 lg:py-16">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <ScrollReveal delay={0.1}>
          <h2 className="text-2xl sm:text-4xl font-bold tracking-tight mb-2">{t('heading')}</h2>
          <p className="text-xs sm:text-sm text-muted-foreground mb-5 sm:mb-6">{t('description')}</p>
        </ScrollReveal>
        <BlogPostList posts={posts} headingLevel="h3" />
        <ScrollReveal delay={0.2}>
          {!!posts?.length && (
            <div className="mt-6 flex justify-end">
              <TransitionLink
                href="/blog"
                className="btn-outline px-4 py-2 text-xs"
                onClick={() => {
                  writeSessionValue(navigationStateKeys.homeScrollY, String(window.scrollY));
                  writeSessionValue(navigationStateKeys.homeReferrerHash, 'blog');
                }}
              >
                {projectsT('viewAll')}
              </TransitionLink>
            </div>
          )}
        </ScrollReveal>
      </div>
    </section>
  );
}
