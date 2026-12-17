'use client';

import { FileText, Heart } from 'lucide-react';
import { StaggerContainer, StaggerItem } from '@/components/ui/ScrollReveal';
import { useLocale } from '@/hooks/useLocale';
import { useTranslations } from '@/hooks/useTranslations';
import { ZENN_PROFILE_URL, type BlogPost } from '@/lib/blog';

// Same style as the project cards, e.g. 2026.12.15.
function tokyoDate(value: string) {
  return new Date(Date.parse(value) + 9 * 60 * 60 * 1000).toISOString().slice(0, 10).replaceAll('-', '.');
}

export default function BlogPostList({ posts, headingLevel: Heading }: {
  posts: BlogPost[] | null;
  headingLevel: 'h2' | 'h3';
}) {
  const t = useTranslations('Blog');
  const locale = useLocale();

  if (!posts?.length) {
    return (
      <p className="text-sm text-muted-foreground">
        {posts ? t('empty') : t('unavailable')}{' '}
        <a href={ZENN_PROFILE_URL} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4 hover:text-foreground">
          {t('openZenn')}
        </a>
      </p>
    );
  }

  return (
    <StaggerContainer className="grid grid-cols-1 gap-4 sm:gap-5 md:grid-cols-2" staggerDelay={0.1}>
      {posts.map((post) => (
        // an odd last card fills its row instead of leaving a hole
        <StaggerItem key={post.id} className="h-full md:last:odd:col-span-2">
          <a
            href={post.url}
            target="_blank"
            rel="noopener noreferrer"
            className="project-card group flex h-full gap-3 p-2.5 rounded-[1.25rem]! sm:gap-4 sm:p-3"
          >
            <span className="relative flex w-20 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-muted/60 sm:w-32">
              {post.emoji ? (
                <span aria-hidden="true" className="text-4xl leading-none transition-transform duration-500 ease-out group-hover:scale-110 sm:text-5xl">{post.emoji}</span>
              ) : (
                <FileText aria-hidden="true" className="size-8 text-muted-foreground/40" strokeWidth={1.2} />
              )}
              <span className="pointer-events-none absolute inset-0 rounded-xl ring-1 ring-inset ring-foreground/8" />
            </span>
            <span className="flex min-w-0 flex-1 flex-col py-1.5 pr-1 sm:py-2 sm:pr-2">
              <Heading lang="ja" className="line-clamp-3 text-[15px] font-semibold leading-snug tracking-tight sm:text-base sm:leading-snug">
                {post.title}
              </Heading>
              {post.excerpt && (
                <span lang="ja" className="mt-1.5 mb-4 line-clamp-2 text-[13px] leading-relaxed text-muted-foreground">{post.excerpt}</span>
              )}
              <span className="mt-auto flex flex-wrap items-center gap-x-2 gap-y-1 text-[12px] text-muted-foreground">
                <time dateTime={post.publishedAt} className="font-mono tabular-nums">{tokyoDate(post.publishedAt)}</time>
                {!!post.likes && (
                  <>
                    <span aria-hidden="true" className="text-muted-foreground/50">·</span>
                    <span className="inline-flex items-center gap-1">
                      <Heart aria-hidden="true" className="size-3" strokeWidth={1.8} />
                      <span className="sr-only">{t('likes')}</span>
                      <span className="font-mono tabular-nums">{post.likes}</span>
                    </span>
                  </>
                )}
                {locale !== 'ja' && (
                  <>
                    <span aria-hidden="true" className="text-muted-foreground/50">·</span>
                    <span>{t('inJapanese')}</span>
                  </>
                )}
              </span>
            </span>
          </a>
        </StaggerItem>
      ))}
    </StaggerContainer>
  );
}
