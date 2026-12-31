import { useTranslations } from '@/hooks/useTranslations';
import { useRef, useState } from 'react';
import { motion, useInView } from 'framer-motion';
import { ScrollReveal } from '@/components/ui/ScrollReveal';
import type { HomeActiveProject } from '@/lib/content/publicContent';

export default function ActiveProjectsSection({
  activeProjects,
}: {
  activeProjects: HomeActiveProject[];
}) {
  const t = useTranslations('ActiveProjects');
  const has = (key: string) => {
    const val = t(key);
    return val && val !== key && val !== `ActiveProjects.${key}`;
  };
  const text = (key: string, fallback: string) => (has(key) ? t(key) : fallback);
  const ganttRef = useRef<HTMLDivElement>(null);
  const isGanttInView = useInView(ganttRef, { once: true, margin: '-100px' });
  const VISIBLE_LIMIT = 5;
  const [showAll, setShowAll] = useState(false);
  const visibleProjects = showAll ? activeProjects : activeProjects.slice(0, VISIBLE_LIMIT);
  const hiddenCount = activeProjects.length - VISIBLE_LIMIT;
  const stages = [
    text('stagePlanning', 'Planning'),
    text('stageDesign', 'Design'),
    text('stageDevelopment', 'Development'),
    text('stageTesting', 'Testing'),
    text('stageCompleted', 'Completed'),
  ];
  const rowAnimationDelay = (rowIdx: number) => {
    if (!showAll || rowIdx < VISIBLE_LIMIT) return 0.3 + rowIdx * 0.2;
    return 0.15 + (rowIdx - VISIBLE_LIMIT) * 0.12;
  };

  return (
    <section id="timeline" className="py-10 sm:py-12 lg:py-16">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <ScrollReveal delay={0.1}>
          <h2 className="text-2xl sm:text-4xl font-bold tracking-tight mb-5 sm:mb-6">{text('heading', 'Active Projects')}</h2>
        </ScrollReveal>

        <div className="md:hidden space-y-3">
          {activeProjects.length === 0 ? (
            <div className="bento-card">
              <p className="text-sm text-muted-foreground">{text('empty', 'No active projects yet.')}</p>
            </div>
          ) : (
            <>
              {visibleProjects.map((project, rowIdx) => {
                const currentStage = Math.max(0, Math.min(stages.length - 1, project.stage));
                const lineInsetPercent = 50 / stages.length;
                const lineTrackPercent = 100 - lineInsetPercent * 2;
                const progressWidthPercent = lineInsetPercent + (currentStage / (stages.length - 1)) * lineTrackPercent;
                const animationDelay = rowAnimationDelay(rowIdx);

                return (
                  <ScrollReveal key={project.id}>
                    <div className="bento-card p-4">
                      <p className="text-sm font-medium mb-4">{project.name}</p>
                      <div className="relative">
                        <div
                          className="absolute top-[7px] h-[2px] bg-border"
                          style={{
                            left: `${lineInsetPercent}%`,
                            right: `${lineInsetPercent}%`,
                          }}
                        />
                        <motion.div
                          className="absolute top-[7px] left-0 h-[2px] bg-foreground transition-all duration-700"
                          initial={{ width: 0 }}
                          animate={{ width: `${progressWidthPercent}%` }}
                          transition={{
                            duration: 0.8,
                            delay: animationDelay,
                            ease: [0.25, 0.1, 0.25, 1],
                          }}
                        />
                        <div className="relative flex justify-between">
                          {stages.map((stage, i) => {
                            // a project at the last stage is finished: every step, the last one too, is a check
                            const isDone = currentStage === stages.length - 1;
                            const isCompleted = i < currentStage || (isDone && i === currentStage);
                            const isCurrent = !isDone && i === currentStage;
                            return (
                              <div key={stage} className="flex flex-col items-center" style={{ width: `${100 / stages.length}%` }}>
                                <div
                                  className={`w-[15px] h-[15px] rounded-full border-2 flex items-center justify-center transition-all duration-300 ${isCompleted
                                    ? 'bg-foreground border-foreground'
                                    : isCurrent
                                      ? 'bg-foreground border-foreground'
                                      : 'bg-background border-border'
                                    }`}
                                >
                                  {isCompleted && (
                                    <svg width="8" height="8" viewBox="0 0 12 12" fill="none">
                                      <path d="M2 6L5 9L10 3" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-background" />
                                    </svg>
                                  )}
                                  {isCurrent && !isCompleted && (
                                    <div className="w-[5px] h-[5px] rounded-full bg-background" />
                                  )}
                                </div>
                                <span className={`text-[8px] font-mono mt-1.5 text-center leading-tight ${isCompleted || isCurrent ? 'text-foreground' : 'text-muted-foreground/50'}`}>
                                  {stage}
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  </ScrollReveal>
                );
              })}
              {hiddenCount > 0 && (
                <button
                  onClick={() => setShowAll(!showAll)}
                  className="w-full py-2.5 text-xs font-mono text-muted-foreground hover:text-foreground transition-colors border border-border rounded-xl hover:border-foreground/20"
                >
                  {showAll ? `${text('showLess', 'Show less')} ↑` : `${t('showMore', { count: hiddenCount })} ↓`}
                </button>
              )}
            </>
          )}
        </div>

        <div ref={ganttRef} className="hidden md:block gantt-chart">
          <div className="gantt-header">
            <div className="gantt-label-col">
              <span className="text-[12px] font-mono text-muted-foreground uppercase tracking-wider">
                {text('projectColumn', 'Project')}
              </span>
            </div>
            <div className="gantt-stages-area">
              {stages.map((stage) => (
                <div key={stage} className="gantt-stage-col">
                  <span className="text-[12px] font-mono text-muted-foreground uppercase tracking-wider">{stage}</span>
                </div>
              ))}
            </div>
          </div>

          {visibleProjects.map((project, rowIdx) => {
            const animationDelay = rowAnimationDelay(rowIdx);

            return (
              <div key={project.id} className="gantt-row group">
                <div className="gantt-label-col">
                  <span className="truncate text-sm font-medium group-hover:text-foreground transition-colors" title={project.name}>{project.name}</span>
                </div>
                <div className="gantt-stages-area">
                  <div className="gantt-bg-line" />

                  <motion.div
                    className="gantt-fg-line"
                    initial={{ width: 0 }}
                    animate={
                      isGanttInView ? { width: `${((project.stage + 0.5) / stages.length) * 100}%` } : { width: 0 }
                    }
                    transition={{
                      duration: 1.4,
                      delay: animationDelay,
                      ease: [0.25, 0.1, 0.25, 1],
                    }}
                  />

                  {stages.map((_, i) => {
                    const isDone = project.stage >= stages.length - 1;
                    const isCompleted = i < project.stage || (isDone && i === project.stage);
                    const isCurrentArrow = !isDone && i === project.stage;
                    return (
                      <div key={i} className="gantt-stage-cell">
                        {isCurrentArrow && (
                          <motion.div
                            className="relative z-[3] flex size-[18px] items-center justify-center"
                            initial={{ opacity: 0, scale: 0.5 }}
                            animate={isGanttInView ? { opacity: 1, scale: 1 } : { opacity: 0, scale: 0.5 }}
                            transition={{ duration: 0.3, delay: animationDelay + 1.2 }}
                            role="img"
                            aria-label={stages[i]}
                          >
                            <span className="absolute inset-0 rounded-full bg-foreground/25 motion-safe:animate-ping [animation-duration:2s]" />
                            <span className="relative size-2.5 rounded-full bg-foreground ring-4 ring-card" />
                          </motion.div>
                        )}

                        {isCompleted && (
                          <motion.div
                            className="gantt-check"
                            initial={{ scale: 0 }}
                            animate={isGanttInView ? { scale: 1 } : { scale: 0 }}
                            transition={{ duration: 0.3, delay: animationDelay + (i + 1) * 0.15 }}
                          >
                            <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                              <path
                                d="M2 6L5 9L10 3"
                                stroke="currentColor"
                                strokeWidth="1.5"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                              />
                            </svg>
                          </motion.div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}

          {hiddenCount > 0 && (
            <button
              onClick={() => setShowAll(!showAll)}
              className="w-full py-3 text-xs font-mono text-muted-foreground hover:text-foreground transition-colors border-t border-border hover:bg-muted/50"
            >
              {showAll ? `${text('showLess', 'Show less')} ↑` : `${t('showMore', { count: hiddenCount })} ↓`}
            </button>
          )}

          {activeProjects.length === 0 && (
            <div className="px-6 py-6">
              <p className="text-sm text-muted-foreground">{text('empty', 'No active projects yet.')}</p>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
