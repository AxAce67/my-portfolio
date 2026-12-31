import { useTranslations } from '@/hooks/useTranslations';
import { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, ChevronLeft, ChevronRight } from 'lucide-react';
import { motion, useInView, useReducedMotion, AnimatePresence } from 'framer-motion';
import { TransitionLink } from '@/components/ui/TransitionLink';
import { navigationStateKeys, writeSessionValue } from '@/lib/navigationState';
import { selfHostedServers } from '@/lib/selfHostedServers';
import { interests } from '@/lib/interests';

export default function InterestSlides() {
  const t = useTranslations('About');
  const reduceMotion = useReducedMotion();
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const slideRef = useRef<HTMLDivElement>(null);
  const inView = useInView(slideRef);
  const count = interests.length;
  const go = (step: number) => setIndex((i) => (i + step + count) % count);

  useEffect(() => {
    if (!inView || paused || reduceMotion) return;
    const id = window.setInterval(() => setIndex((i) => (i + 1) % count), 5000);
    return () => window.clearInterval(id);
  }, [inView, paused, reduceMotion, count]);

  // mount only the current and next photo; shown ones stay mounted so going back still cross-fades
  const [loaded, setLoaded] = useState<ReadonlySet<number>>(() => new Set([0, 1 % count]));
  const next = (index + 1) % count;
  if (!loaded.has(index) || !loaded.has(next)) {
    setLoaded(new Set([...loaded, index, next]));
  }

  const item = interests[index];
  const Icon = item.icon;
  const body = (
    <motion.div
      key={item.id}
      initial={reduceMotion ? false : { opacity: 0, x: 24 }}
      animate={{ opacity: 1, x: 0 }}
      exit={reduceMotion ? undefined : { opacity: 0, x: -24 }}
      transition={{ duration: 0.35, ease: [0.4, 0, 0.2, 1] }}
      className="flex h-full flex-col"
    >
      <span className="flex size-10 items-center justify-center rounded-xl border border-white/15 bg-white/10 backdrop-blur-md">
        <Icon aria-hidden="true" className="size-[18px] text-white" strokeWidth={1.75} />
      </span>
      <p className="mt-auto pt-6 text-xl font-bold tracking-tight text-white">{t(`interests.${item.id}.title`)}</p>
      <p className="mt-1.5 text-[13px] leading-relaxed text-white/75">{t(`interests.${item.id}.body`, { servers: selfHostedServers.length })}</p>
    </motion.div>
  );

  return (
    <div
      ref={slideRef}
      className="flex h-full flex-col gap-3"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <div className="relative isolate min-h-40 md:min-h-32 flex-1 overflow-hidden rounded-xl border border-border bg-neutral-900 p-5">
        {interests.map((it, i) => loaded.has(i) && (
          <img
            key={it.id}
            src={it.photo}
            loading="lazy"
            alt=""
            aria-hidden="true"
            decoding="async"
            className={`absolute inset-0 -z-20 size-full object-cover saturate-[0.7] transition-[opacity,transform] duration-700 ease-out ${
              i === index ? 'scale-100 opacity-100' : 'scale-105 opacity-0'
            }`}
          />
        ))}
        <div aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-t from-black/95 via-black/75 to-black/60" />
        <AnimatePresence mode="wait" initial={false}>
          {item.href ? (
            <TransitionLink
              key={item.id}
              href={item.href}
              prefetch
              onClick={() => writeSessionValue(navigationStateKeys.homeScrollY, String(window.scrollY))}
              className="group block h-full"
            >
              {body}
              <ArrowUpRight aria-hidden="true" className="absolute right-4 top-4 size-4 text-white/80 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
            </TransitionLink>
          ) : (
            <div key={item.id} className="h-full">{body}</div>
          )}
        </AnimatePresence>
      </div>
      <div className="flex items-center justify-between gap-3">
        <div className="-ml-2 flex items-center" role="tablist" aria-label={t('interestsLabel')}>
          {interests.map((it, i) => (
            <button
              key={it.id}
              type="button"
              role="tab"
              aria-selected={i === index}
              aria-label={t(`interests.${it.id}.title`)}
              onClick={() => setIndex(i)}
              className="group flex h-6 min-w-6 items-center justify-center px-1"
            >
              <span
                aria-hidden="true"
                className={`h-1.5 rounded-full transition-all duration-300 ${i === index ? 'w-6 bg-foreground/70' : 'w-1.5 bg-foreground/20 group-hover:bg-foreground/40'}`}
              />
            </button>
          ))}
        </div>
        <div className="flex items-center gap-1">
          <span className="mr-1 text-[11px] font-mono tabular-nums text-muted-foreground">{index + 1} / {count}</span>
          <button type="button" aria-label="previous" onClick={() => go(-1)} className="flex size-7 items-center justify-center rounded-full border border-border text-muted-foreground hover:text-foreground hover:border-border-hover transition-colors">
            <ChevronLeft className="size-4" />
          </button>
          <button type="button" aria-label="next" onClick={() => go(1)} className="flex size-7 items-center justify-center rounded-full border border-border text-muted-foreground hover:text-foreground hover:border-border-hover transition-colors">
            <ChevronRight className="size-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
