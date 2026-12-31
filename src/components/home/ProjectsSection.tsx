import { useTranslations } from '@/hooks/useTranslations';
import { useLocale } from '@/hooks/useLocale';
import { useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react';
import Image from '@/components/ui/Image';
import { ArrowUpRight, Box, List, LayoutGrid, ChevronDown } from 'lucide-react';
import { ScrollReveal, StaggerContainer, StaggerItem } from '@/components/ui/ScrollReveal';
import { TransitionLink } from '@/components/ui/TransitionLink';
import { Link, useRouter } from '@/i18n/routing';
import { canUseSharedElementTransitions, isPlainLeftClick, runRouteTransition, runViewTransition, shouldUseMobileRouteTransitions } from '@/lib/viewTransitions';
import { areSameCalendarDate, formatLocaleDate } from '@/lib/dates';
import { navigationStateKeys, readSessionNumber, readSessionValue, removeSessionValue, writeSessionValue } from '@/lib/navigationState';
import ServiceLogos from '@/components/home/ServiceLogos';
import { ProjectBadges, TagChip } from '@/components/projects/ProjectBadges';
import { PROJECT_STATUS_DOT_CLASS, isProjectStatus } from '@/lib/projectStatus';
import type { HomeProject } from '@/lib/content/publicContent';

// two rows of the three-column grid first, then one more row for each press of the button
const PROJECTS_FIRST = 6;
const PROJECTS_STEP = 3;
const subscribeToNothing = () => () => {};

export default function ProjectsSection({
  projects,
  returningProjectId,
}: {
  projects: HomeProject[];
  returningProjectId?: string | null;
}) {
  const t = useTranslations('Projects');
  const statusT = useTranslations('ProjectStatus');
  const locale = useLocale();
  const router = useRouter();
  // known from the first render when coming back from an article, so the page is tall enough to restore the scroll position
  const savedCount = useSyncExternalStore(
    subscribeToNothing,
    () => readSessionNumber(navigationStateKeys.homeProjectsShown) ?? PROJECTS_FIRST,
    () => PROJECTS_FIRST,
  );
  const [chosenCount, setChosenCount] = useState<number | null>(null);
  const shownCount = chosenCount ?? savedCount;
  const hiddenCount = Math.max(0, projects.length - shownCount);
  const actionsRef = useRef<HTMLDivElement>(null);
  const showMoreOrClose = () => {
    if (hiddenCount > 0) {
      setChosenCount(shownCount + PROJECTS_STEP);
      writeSessionValue(navigationStateKeys.homeProjectsShown, String(shownCount + PROJECTS_STEP));
      return;
    }
    setChosenCount(PROJECTS_FIRST);
    removeSessionValue(navigationStateKeys.homeProjectsShown);
    // the page gets shorter, so keep the button in view
    window.requestAnimationFrame(() => actionsRef.current?.scrollIntoView({ block: 'center' }));
  };
  const [viewMode, setViewMode] = useState<'list' | 'grid'>('grid');
  const [isMobileViewport, setIsMobileViewport] = useState(false);
  // returning from a project: show the card at once so its view transition has an opaque target
  const [forceCardVisible, setForceCardVisible] = useState(false);
  const [eagerProjectId, setEagerProjectId] = useState<string | null>(null);

  // read in a layout effect so the first render matches the server HTML
  useLayoutEffect(() => {
    const storedViewMode = readSessionValue(navigationStateKeys.projectsViewMode) as 'list' | 'grid' | null;
    if (storedViewMode) setViewMode(storedViewMode);
    if (readSessionValue(navigationStateKeys.returnToProjects) === '1') setForceCardVisible(true);
  }, []);

  useLayoutEffect(() => {
    setEagerProjectId(returningProjectId ?? null);
  }, [returningProjectId]);
  const effectiveViewMode: 'list' | 'grid' = isMobileViewport ? 'grid' : viewMode;

  useLayoutEffect(() => {
    const mobileQuery = window.matchMedia('(max-width: 639px)');
    const syncViewport = () => setIsMobileViewport(mobileQuery.matches);
    syncViewport();
    mobileQuery.addEventListener('change', syncViewport);
    return () => mobileQuery.removeEventListener('change', syncViewport);
  }, []);

  return (
    <section id="projects" className="py-10 sm:py-12 lg:py-16">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <ScrollReveal delay={0.1}>
          <div className="flex flex-wrap items-end justify-between gap-4 mb-5 sm:mb-6">
            <h2 className="text-2xl sm:text-4xl font-bold tracking-tight">{t('heading')}</h2>
            <div className="hidden sm:inline-flex w-full sm:w-auto rounded-xl border border-border p-1 bg-muted">
              <button
                type="button"
                onClick={() => setViewMode('list')}
                className={`inline-flex flex-1 sm:flex-none items-center justify-center gap-2 px-3 py-2 rounded-lg text-xs font-mono transition-colors ${viewMode === 'list'
                  ? 'bg-background text-foreground shadow-xs'
                  : 'text-foreground/80 hover:text-foreground hover:bg-background/60'
                  }`}
                aria-pressed={viewMode === 'list'}
              >
                <List className="w-3.5 h-3.5" />
                {t('viewList')}
              </button>
              <button
                type="button"
                onClick={() => setViewMode('grid')}
                className={`inline-flex flex-1 sm:flex-none items-center justify-center gap-2 px-3 py-2 rounded-lg text-xs font-mono transition-colors ${viewMode === 'grid'
                  ? 'bg-background text-foreground shadow-xs'
                  : 'text-foreground/80 hover:text-foreground hover:bg-background/60'
                  }`}
                aria-pressed={viewMode === 'grid'}
              >
                <LayoutGrid className="w-3.5 h-3.5" />
                {t('viewGrid')}
              </button>
            </div>
          </div>
        </ScrollReveal>

        <ServiceLogos />

        {projects.length === 0 && (
          <p className="text-sm text-muted-foreground">{t('noPublishedProjects')}</p>
        )}
        <StaggerContainer
          id="projects-grid"
          className={effectiveViewMode === 'grid' ? 'grid grid-cols-1 min-[480px]:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5' : 'space-y-4'}
          staggerDelay={0.1}
          forceVisible={forceCardVisible}
        >
          {projects.map((project, index) => {
            const showUpdatedAt = !!project.updated_at && !areSameCalendarDate(project.created_at, project.updated_at);
            return (
            <StaggerItem
              key={project.id}
              className={index >= shownCount ? 'hidden' : ''}
              forceVisible={forceCardVisible}
            >
              <Link
                href={`/projects/${project.id}`}
                prefetch
                onClick={(e) => {
                  if (!isPlainLeftClick(e)) {
                    return;
                  }

                  writeSessionValue(navigationStateKeys.returnToProjects, '1');
                  writeSessionValue(navigationStateKeys.homeScrollY, String(window.scrollY));
                  writeSessionValue(navigationStateKeys.homeFromProjectId, project.id);
                  writeSessionValue(navigationStateKeys.projectsViewMode, effectiveViewMode);
                  writeSessionValue(navigationStateKeys.projectsReferrer, 'home');
                  removeSessionValue(navigationStateKeys.projectsScrollY);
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
                className={`block project-card group cursor-pointer ${effectiveViewMode === 'grid' ? 'h-full p-2.5 sm:p-3 rounded-[1.25rem]!' : ''}`}
              >
                <div className={effectiveViewMode === 'grid' ? 'flex flex-col h-full' : 'flex flex-row h-28 sm:h-44 overflow-hidden'}>
                  <div
                    data-card-id={project.id}
                    className={`bg-muted overflow-hidden relative ${effectiveViewMode === 'grid'
                      ? 'aspect-video rounded-xl'
                      : 'w-[198px] min-w-[198px] sm:w-[313px] sm:min-w-[313px] rounded-l-xl rounded-tr-none shrink-0'
                      }`}
                  >
                    {project.thumbnail_url ? (
                      <Image
                        src={project.thumbnail_url}
                        alt={`${project.title} thumbnail`}
                        fill
                        sizes={effectiveViewMode === 'grid' ? '(max-width: 480px) 100vw, (max-width: 1024px) 50vw, 33vw' : '(max-width: 640px) 128px, 224px'}
                        className={`absolute inset-0 object-cover ${effectiveViewMode === 'grid'
                          ? 'rounded-xl transition-transform duration-500 ease-out group-hover:scale-[1.04]'
                          : 'rounded-l-xl rounded-tr-none'
                          }`}
                        priority={eagerProjectId === project.id}
                        loading={eagerProjectId === project.id ? undefined : 'lazy'}
                        fetchPriority={eagerProjectId === project.id ? undefined : 'auto'}
                        style={{ viewTransitionName: `proj-${project.id}`, viewTransitionClass: 'project-media' }}
                      />
                    ) : (
                      <div className="absolute inset-0 flex items-center justify-center">
                        <Box className="w-10 h-10 text-muted-foreground/30" strokeWidth={1} />
                      </div>
                    )}
                    {effectiveViewMode === 'grid' ? (
                      <div className="pointer-events-none absolute inset-0 rounded-xl ring-1 ring-inset ring-foreground/8" />
                    ) : (
                      <>
                        <div className="absolute inset-0 bg-linear-to-b from-transparent to-background/20" />
                        <div className="absolute inset-0 bg-foreground/0 group-hover:bg-foreground/5 transition-colors duration-300 flex items-center justify-center">
                          <ArrowUpRight
                            className="w-8 h-8 text-foreground opacity-0 group-hover:opacity-100 transition-all duration-300 translate-y-2 group-hover:translate-y-0"
                            strokeWidth={1.5}
                          />
                        </div>
                      </>
                    )}
                  </div>
                  <div className={`${effectiveViewMode === 'grid' ? 'px-1.5 sm:px-2 pt-4 pb-2 flex flex-col' : 'p-3 sm:p-4 flex flex-col justify-center'} flex-1 min-w-0 overflow-hidden`}>
                    <div className={effectiveViewMode === 'grid' ? 'mb-1.5' : ''}>
                    <h3
                      className={`${effectiveViewMode === 'grid'
                        ? 'text-[15px] sm:text-base leading-snug truncate min-w-0 flex-1 mb-0!'
                        : isMobileViewport
                          ? 'text-sm leading-snug line-clamp-2'
                          : 'text-lg'
                        } font-semibold tracking-tight mb-2`}
                    >
                      {project.title}
                    </h3>
                    </div>
                    {!isMobileViewport && effectiveViewMode !== 'grid' && project.created_at && (
                      <div className="flex flex-wrap gap-3 mb-2">
                          <p className="text-[11px] font-mono text-muted-foreground uppercase tracking-wide">
                            {t('createdAt')}: {formatLocaleDate(project.created_at, locale)}
                          </p>
                          {showUpdatedAt && (
                            <p className="text-[11px] font-mono text-muted-foreground uppercase tracking-wide">
                              {t('updatedAt')}: {formatLocaleDate(project.updated_at, locale)}
                            </p>
                          )}
                      </div>
                    )}
                    <p
                      className={`${effectiveViewMode === 'grid'
                        ? 'text-[13px] text-muted-foreground leading-relaxed mb-4 line-clamp-2 min-h-[3.25em]'
                        : isMobileViewport
                          ? 'text-xs text-muted-foreground leading-relaxed mb-2 line-clamp-2'
                          : 'text-sm text-muted-foreground leading-relaxed mb-3 line-clamp-2'
                        }`}
                    >
                      {project.description}
                    </p>
                    {effectiveViewMode === 'grid' ? (
                      <div className="mt-auto flex items-center gap-2 text-[12px] text-muted-foreground">
                        {isProjectStatus(project.status) && (
                          <span className="inline-flex items-center gap-1.5">
                            <span className={`size-1.5 rounded-full ${PROJECT_STATUS_DOT_CLASS[project.status]}`} />
                            {statusT(project.status)}
                          </span>
                        )}
                        {isProjectStatus(project.status) && project.created_at && <span className="text-muted-foreground/50">·</span>}
                        {project.created_at && (
                          <span className="font-mono tabular-nums">{project.created_at.slice(0, 7).replace('-', '.')}</span>
                        )}
                      </div>
                    ) : (
                      <div className="flex flex-wrap items-center gap-2">
                        <ProjectBadges kind={project.kind} status={project.status} />
                        {(isMobileViewport ? project.tags.slice(0, 2) : project.tags).map((tag) => (
                          <TagChip key={tag} tag={tag} className="sm:text-[11px] sm:px-2.5 sm:py-1" />
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </Link>
            </StaggerItem>
            );
          })}
        </StaggerContainer>

        {projects.length > 0 && (
          <div ref={actionsRef} className="mt-6 flex justify-end gap-3">
            {projects.length > PROJECTS_FIRST && (
              <button
                type="button"
                onClick={showMoreOrClose}
                aria-expanded={hiddenCount === 0}
                aria-controls="projects-grid"
                className="btn-outline gap-1.5 px-4 py-2 text-xs"
              >
                {hiddenCount > 0 ? t('showMore', { count: Math.min(hiddenCount, PROJECTS_STEP) }) : t('showLess')}
                <ChevronDown className={`w-3.5 h-3.5 transition-transform ${hiddenCount > 0 ? '' : 'rotate-180'}`} aria-hidden="true" />
              </button>
            )}
            <TransitionLink
              href="/projects"
              prefetch
              className="btn-outline px-4 py-2 text-xs"
              onClick={() => {
                writeSessionValue(navigationStateKeys.homeScrollY, String(window.scrollY));
                writeSessionValue(navigationStateKeys.homeReferrerHash, 'timeline');
              }}
            >
              {t('viewAll')}
            </TransitionLink>
          </div>
        )}
      </div>
    </section>
  );
}
