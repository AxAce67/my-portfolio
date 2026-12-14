'use client';

import { useLayoutEffect, useMemo, useState } from 'react';
import { useTranslations } from '@/hooks/useTranslations';
import { useLocale } from '@/hooks/useLocale';
import Image from '@/components/ui/Image';
import { Box, ChevronDown, Search } from 'lucide-react';
import { Link, useRouter } from '@/i18n/routing';
import { StaggerContainer, StaggerItem } from '@/components/ui/ScrollReveal';
import { canUseSharedElementTransitions, isPlainLeftClick, runRouteTransition, runViewTransition, shouldUseMobileRouteTransitions } from '@/lib/viewTransitions';
import { navigationStateKeys, readSessionNumber, readSessionValue, removeSessionValue, writeSessionValue } from '@/lib/navigationState';
import { PROJECT_STATUS_DOT_CLASS, isProjectStatus } from '@/lib/projectStatus';
import type { ProjectKind } from '@/lib/content/publicContent';

const PAGE_SIZE = 12;

export type ProjectListItem = {
  id: string;
  title: string | null;
  description: string | null;
  thumbnailUrl: string | null;
  createdAt: string | null;
  updatedAt: string | null;
  tags: string[];
  kind: ProjectKind;
  status: string | null;
};

type KindFilter = 'all' | ProjectKind;
const KIND_FILTERS: KindFilter[] = ['all', 'project', 'service'];

type Props = {
  projects: ProjectListItem[];
};

export default function ProjectsListClient({ projects }: Props) {
  const t = useTranslations('ProjectList');
  const tKind = useTranslations('ProjectKind');
  const statusT = useTranslations('ProjectStatus');
  const locale = useLocale();
  const router = useRouter();
  const [keyword, setKeyword] = useState('');
  const [page, setPage] = useState(1);
  // returning from a project: show the card at once so its view transition has an opaque target
  const [forceCardVisible, setForceCardVisible] = useState(false);

  const [kindFilter, setKindFilter] = useState<KindFilter>('all');
  const tagOptions = useMemo(() => {
    const counts = new Map<string, number>();
    for (const project of projects) for (const tag of project.tags) counts.set(tag, (counts.get(tag) ?? 0) + 1);
    return [...counts].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  }, [projects]);
  const [tagFilter, setTagFilter] = useState<string | null>(null);

  useLayoutEffect(() => {
    const y = readSessionNumber(navigationStateKeys.projectsScrollY);
    const saved = readSessionValue(navigationStateKeys.archiveFilters);
    const params = new URLSearchParams(y !== null && saved ? saved : window.location.search);
    if (y !== null) {
      setForceCardVisible(true);
      setKeyword(params.get('q') ?? '');
      setPage(Math.max(1, Number.parseInt(params.get('page') ?? '', 10) || 1));
      removeSessionValue(navigationStateKeys.projectsScrollY);
      removeSessionValue(navigationStateKeys.archiveFilters);
      window.scrollTo(0, y);
    }
    const kind = params.get('kind');
    if (kind === 'project' || kind === 'service') setKindFilter(kind);
    const tag = params.get('tag');
    if (tag) setTagFilter(tag);
  }, []);

  useLayoutEffect(() => {
    const url = new URL(window.location.href);
    if (kindFilter === 'all') url.searchParams.delete('kind');
    else url.searchParams.set('kind', kindFilter);
    if (tagFilter) url.searchParams.set('tag', tagFilter);
    else url.searchParams.delete('tag');
    if (url.href !== window.location.href) window.history.replaceState(window.history.state, '', url);
  }, [kindFilter, tagFilter]);

  const filtered = useMemo(() => {
    const q = keyword.trim().toLowerCase();
    const tag = tagFilter?.toLowerCase();
    return projects.filter((project) => {
      if (kindFilter !== 'all' && project.kind !== kindFilter) return false;
      if (tag && !project.tags.some((projectTag) => projectTag.toLowerCase() === tag)) return false;
      if (!q) return true;
      const title = (project.title ?? '').toLowerCase();
      const description = (project.description ?? '').toLowerCase();
      const tags = project.tags.map((tag) => tag.toLowerCase()).join(' ');
      return title.includes(q) || description.includes(q) || tags.includes(q);
    });
  }, [projects, keyword, kindFilter, tagFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const normalizedPage = Math.min(page, totalPages);
  const currentItems = filtered.slice((normalizedPage - 1) * PAGE_SIZE, normalizedPage * PAGE_SIZE);

  const [[backHref, backLabel]] = useState<[string, string | null]>(() => {
    if (typeof window === 'undefined') return ['/', null];
    const hash = sessionStorage.getItem(navigationStateKeys.homeReferrerHash);
    let label = null;
    if (hash === 'about') {
      label = t('backToAbout');
    } else if (hash === 'timeline') {
      label = t('backToActive');
    }
    return ['/', label];
  });

  return (
    <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-20">
      <div className="mb-8">
        <Link
          href={backHref}
          className="back-link"
          onClick={(e) => {
            if (!isPlainLeftClick(e)) {
              return;
            }

            writeSessionValue(navigationStateKeys.returnToProjects, '1');
            if ('startViewTransition' in document) {
              e.preventDefault();
              runRouteTransition(() => {
                router.push(backHref);
              }, { direction: 'backward' });
            }
          }}
        >
          {backLabel ?? t('backToTop')}
        </Link>
        <h1 className="text-3xl sm:text-4xl font-bold tracking-tight mt-5">{t('heading')}</h1>
        <p className="text-sm text-muted-foreground mt-2">{t('description')}</p>
      </div>

      <div className="mb-6">
        <label htmlFor="projects-q" className="sr-only">{t('searchLabel')}</label>
        <div className="relative">
          <Search className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            id="projects-q"
            name="q"
            value={keyword}
            onChange={(event) => {
              setKeyword(event.target.value);
              setPage(1);
            }}
            placeholder={t('searchPlaceholder')}
            autoComplete="off"
            className="w-full rounded-xl border border-border bg-card pl-10 pr-4 py-2.5 text-sm focus:border-border-hover"
          />
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          {KIND_FILTERS.map((option) => (
            <button
              key={option}
              type="button"
              aria-pressed={kindFilter === option}
              onClick={() => {
                setKindFilter(option);
                setPage(1);
              }}
              className={`min-h-10 sm:min-h-8 rounded-full border px-3 py-1 text-xs transition-colors ${kindFilter === option
                ? 'border-foreground bg-foreground text-background'
                : 'border-border text-muted-foreground hover:text-foreground hover:border-border-hover'}`}
            >
              {option === 'all' ? t('filterAll') : tKind(option)}
            </button>
          ))}
          <label htmlFor="projects-tag" className="sr-only">{t('tagLabel')}</label>
          <span className="relative ml-auto min-w-0 max-w-full">
            <select
              id="projects-tag"
              value={tagFilter ?? ''}
              onChange={(event) => {
                setTagFilter(event.target.value || null);
                setPage(1);
              }}
              className={`max-w-full appearance-none rounded-full border bg-card pl-3 pr-8 py-1 text-xs font-mono ${tagFilter
                ? 'border-foreground text-foreground'
                : 'border-border text-muted-foreground hover:border-border-hover'}`}
            >
              <option value="">{t('allTags')}</option>
              {tagOptions.map(([tag, count]) => (
                <option key={tag} value={tag}>
                  {tag} ({count})
                </option>
              ))}
            </select>
            <ChevronDown className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
          </span>
        </div>
      </div>

      <StaggerContainer
        key={`${keyword}-${kindFilter}-${tagFilter}-${normalizedPage}`}
        className="grid grid-cols-1 min-[480px]:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5"
        staggerDelay={0.08}
        forceVisible={forceCardVisible}
      >
        {currentItems.map((project, index) => {
          return (
            <StaggerItem key={project.id}>
              <Link
                href={`/projects/${project.id}`}
                prefetch
                className="block project-card group h-full p-2.5 sm:p-3 rounded-[1.25rem]!"
                onClick={(e) => {
                  if (!isPlainLeftClick(e)) {
                    return;
                  }

                  writeSessionValue(navigationStateKeys.projectsReferrer, 'archive');
                  // Keep free-text searches out of the URL and restore both ways back.
                  const filters = new URLSearchParams({
                    q: keyword, page: String(normalizedPage), kind: kindFilter, tag: tagFilter ?? '',
                  });
                  writeSessionValue(navigationStateKeys.archiveFilters, filters.toString());
                  writeSessionValue(navigationStateKeys.projectsScrollY, String(window.scrollY));
                  if (shouldUseMobileRouteTransitions()) {
                    e.preventDefault();
                    runRouteTransition(() => {
                      router.push(`/projects/${project.id}`);
                    });
                    return;
                  }

                  if (canUseSharedElementTransitions()) {
                    e.preventDefault();
                    runViewTransition(() => {
                      router.push(`/${locale}/projects/${project.id}`);
                    });
                  }
                }}
              >
                <div className="flex h-full flex-col">
                  <div className="relative aspect-video overflow-hidden rounded-xl bg-muted">
                    {project.thumbnailUrl ? (
                      <Image
                        src={project.thumbnailUrl}
                        alt={`${project.title} thumbnail`}
                        fill
                        sizes="(max-width: 480px) 100vw, (max-width: 1024px) 50vw, 33vw"
                        className="absolute inset-0 rounded-xl object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04]"
                        // the first card is the LCP element
                        priority={index === 0}
                        style={{ viewTransitionName: `proj-${project.id}`, viewTransitionClass: 'project-media' }}
                      />
                    ) : (
                      <div className="absolute inset-0 flex items-center justify-center">
                        <Box className="w-10 h-10 text-muted-foreground/30" strokeWidth={1} />
                      </div>
                    )}
                    <div className="pointer-events-none absolute inset-0 rounded-xl ring-1 ring-inset ring-foreground/8" />
                  </div>
                  <div className="flex min-w-0 flex-1 flex-col px-1.5 pb-2 pt-4 sm:px-2">
                    <h2 className="mb-1.5 truncate text-[15px] font-semibold leading-snug tracking-tight sm:text-base">{project.title}</h2>
                    <p className="mb-4 line-clamp-2 min-h-[3.25em] text-[13px] leading-relaxed text-muted-foreground">{project.description}</p>
                    <div className="mt-auto flex items-center gap-2 text-[12px] text-muted-foreground">
                      {isProjectStatus(project.status) && (
                        <span className="inline-flex items-center gap-1.5">
                          <span className={`size-1.5 rounded-full ${PROJECT_STATUS_DOT_CLASS[project.status]}`} />
                          {statusT(project.status)}
                        </span>
                      )}
                      {isProjectStatus(project.status) && project.createdAt && <span className="text-muted-foreground/50">·</span>}
                      {project.createdAt && (
                        <span className="font-mono tabular-nums">{project.createdAt.slice(0, 7).replace('-', '.')}</span>
                      )}
                    </div>
                  </div>
                </div>
              </Link>
            </StaggerItem>
          );
        })}
        {filtered.length === 0 && (
          <div className="col-span-full text-sm text-muted-foreground">
            {keyword.trim() || tagFilter || kindFilter !== 'all' ? (
              <>
                <p role="status">{t('noResults')}</p>
                <button
                  type="button"
                  className="btn-outline mt-3 px-4 py-2"
                  onClick={() => {
                    setKeyword('');
                    setKindFilter('all');
                    setTagFilter(null);
                    setPage(1);
                    document.getElementById('projects-q')?.focus();
                  }}
                >
                  {t('clearFilters')}
                </button>
              </>
            ) : t('empty')}
          </div>
        )}
      </StaggerContainer>

      {filtered.length > PAGE_SIZE && (
        <div className="mt-8 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setPage((prev) => Math.max(1, prev - 1))}
            className={`btn-outline px-3 py-1.5 text-xs ${normalizedPage > 1 ? '' : 'pointer-events-none opacity-50'}`}
          >
            {t('prev')}
          </button>
          <p className="text-xs font-mono text-muted-foreground">
            {normalizedPage} / {totalPages}
          </p>
          <button
            type="button"
            onClick={() => setPage((prev) => Math.min(totalPages, prev + 1))}
            className={`btn-outline px-3 py-1.5 text-xs ${normalizedPage < totalPages ? '' : 'pointer-events-none opacity-50'}`}
          >
            {t('next')}
          </button>
        </div>
      )}
    </section>
  );
}
