'use client';

import { useTranslation } from 'react-i18next';
import Image from '@/components/ui/Image';
import type { ProjectDetailResult } from '@/lib/content/publicContent';
import BackToProjectsLink from '@/components/projects/BackToProjectsLink';
import ScrollToTopOnMount from '@/components/projects/ScrollToTopOnMount';
import MarkdownArticle from '@/components/content/MarkdownArticle';
import BlockNoteContent from '@/components/content/BlockNoteContent';
import { areSameCalendarDate, formatLocaleDate } from '@/lib/dates';
import { TagChip } from '@/components/projects/ProjectBadges';
import { PROJECT_STATUS_DOT_CLASS, isProjectStatus } from '@/lib/projectStatus';
import { useTranslations } from '@/hooks/useTranslations';
import { ArrowUpRight } from 'lucide-react';

type Props = {
  initialResult: ProjectDetailResult;
};

export default function ProjectDetailPage({ initialResult }: Props) {
  const { t, i18n } = useTranslation('ProjectDetail');
  const locale = i18n.language;
  const statusT = useTranslations('ProjectStatus');
  const kindT = useTranslations('ProjectKind');
  const result = initialResult;
  const project = result?.status === 'ok' ? result.project : null;

  if (result.status === 'unavailable') {
    return (
      <article className="max-w-5xl mx-auto px-6 lg:px-8 py-16 sm:py-20">
        <ScrollToTopOnMount />
        <div className="max-w-3xl mx-auto">
          <BackToProjectsLink
            homeHref={`/${locale}`}
            archiveHref={`/${locale}/projects`}
            homeLabel={t('backToProjects')}
            archiveLabel={t('backToArchive')}
            className="back-link"
          />
          <div className="mt-10 rounded-xl border border-border bg-card/70 p-6 sm:p-8">
            <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight">{t('unavailableTitle')}</h1>
            <p className="mt-3 text-sm sm:text-base text-muted-foreground leading-relaxed">
              {t('unavailableDescription')}
            </p>
          </div>
        </div>
      </article>
    );
  }

  if (!project) return null;

  const showUpdatedAt = !!project.updated_at && !areSameCalendarDate(project.created_at, project.updated_at);
  const hasTags = project.tags.length > 0;

  return (
    <article className="max-w-5xl mx-auto px-6 lg:px-8 py-16 sm:py-20">
      <ScrollToTopOnMount />
      <div className="max-w-3xl mx-auto">
        <BackToProjectsLink
          homeHref={`/${locale}`}
          archiveHref={`/${locale}/projects`}
          homeLabel={t('backToProjects')}
          archiveLabel={t('backToArchive')}
          className="back-link"
        />

        <header className="mt-5 mb-8">
          {hasTags && (
            <div className="mb-4 flex flex-wrap items-center gap-2">
              {project.tags.map((tag) => <TagChip key={tag} tag={tag} />)}
            </div>
          )}
          <h1 className="text-4xl sm:text-5xl font-bold tracking-tight leading-tight text-balance">{project.title}</h1>
          {project.description && (
            <p className="text-base sm:text-lg text-muted-foreground leading-relaxed mt-4 text-pretty">
              {project.description}
            </p>
          )}
          {project.kind === 'service' && project.service_url && (
            <a
              href={project.service_url}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-primary mt-6 inline-flex items-center gap-1.5 px-4 py-2 text-sm"
            >
              {t('openService')}
              <ArrowUpRight className="w-4 h-4" />
            </a>
          )}
          {/* one status line, the same shape as on the home and list cards */}
          <div className="mt-6 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[13px] text-muted-foreground">
            {isProjectStatus(project.status) && (
              <>
                <span className="inline-flex items-center gap-1.5 text-foreground/85">
                  <span className={`size-1.5 rounded-full ${PROJECT_STATUS_DOT_CLASS[project.status]}`} />
                  {statusT(project.status)}
                </span>
                <span className="text-muted-foreground/50">·</span>
              </>
            )}
            {project.kind === 'service' && (
              <>
                <span>{kindT('service')}</span>
                <span className="text-muted-foreground/50">·</span>
              </>
            )}
            <span className="font-mono text-xs">{t('createdAt')} {formatLocaleDate(project.created_at, locale)}</span>
            {showUpdatedAt && (
              <>
                <span className="text-muted-foreground/50">·</span>
                <span className="font-mono text-xs">{t('updatedAt')} {formatLocaleDate(project.updated_at, locale)}</span>
              </>
            )}
          </div>
        </header>
      </div>

      {project.thumbnail_url ? (
        <div className="mx-auto mb-8 max-w-3xl rounded-[1.25rem] border border-border bg-card p-2.5 sm:p-3">
        <div className="relative aspect-video overflow-hidden rounded-xl bg-muted">
          <Image
            src={project.thumbnail_url}
            alt={`${project.title} thumbnail`}
            fill
            sizes="(max-width: 768px) 100vw, 768px"
            className="object-cover"
            priority
            style={{ viewTransitionName: `proj-${project.id}`, viewTransitionClass: 'project-media' }}
          />
          <div className="pointer-events-none absolute inset-0 rounded-xl ring-1 ring-inset ring-foreground/8" />
        </div>
        </div>
      ) : null}

      <div className="max-w-3xl mx-auto border-t border-border pt-7">
        {project.content_locale !== locale && (
          <p className="mb-6 text-sm text-muted-foreground">
            {t(project.content_locale === 'en' ? 'bodyInEnglish' : 'bodyInJapanese')}
          </p>
        )}
        <div lang={project.content_locale} className="article-content">
        {Array.isArray(project.content_json) && (project.content_json as unknown[]).length > 0 ? (
          <BlockNoteContent blocks={project.content_json} />
        ) : project.content_md ? (
          <MarkdownArticle content={project.content_md} />
        ) : (
          <p className="text-sm text-muted-foreground">{t('noContent')}</p>
        )}
        </div>
      </div>

      {/* the way back, where the reading ends */}
      <div className="mx-auto mt-14 max-w-3xl border-t border-border pt-6">
        <BackToProjectsLink
          homeHref={`/${locale}`}
          archiveHref={`/${locale}/projects`}
          homeLabel={t('backToProjects')}
          archiveLabel={t('backToArchive')}
          className="back-link"
        />
      </div>
    </article>
  );
}
