import { useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { ExternalLink } from 'lucide-react';
import { useInView, useReducedMotion } from 'framer-motion';
import { TransitionLink } from '@/components/ui/TransitionLink';
import { TiltCard } from '@/components/ui/TiltCard';
import { navigationStateKeys, writeSessionValue } from '@/lib/navigationState';

function CountUpNumber({
  end,
  suffix = '',
  durationMs = 1400,
  play,
}: {
  end: number;
  suffix?: string;
  durationMs?: number;
  play: boolean;
}) {
  const prefersReducedMotion = useReducedMotion();
  const valueRef = useRef<HTMLSpanElement | null>(null);
  const [isDone, setIsDone] = useState(false);

  useEffect(() => {
    const el = valueRef.current;

    if (!play) {
      if (el) el.textContent = '0';
      setIsDone(false);
      return;
    }

    if (prefersReducedMotion) {
      if (el) el.textContent = String(end);
      setIsDone(true);
      return;
    }

    let rafId = 0;
    const startedAt = performance.now();
    if (el) el.textContent = '0';
    setIsDone(false);

    const easeOutExpo = (x: number) => x === 1 ? 1 : 1 - Math.pow(2, -10 * x);
    const tick = (time: number) => {
      const elapsed = time - startedAt;
      const progress = Math.min(1, elapsed / durationMs);
      const eased = easeOutExpo(progress);
      const text = String(Math.round(end * eased));
      if (el && el.textContent !== text) el.textContent = text;

      if (progress < 1) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        setIsDone(true);
      }
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(rafId);
    };
  }, [durationMs, end, play, prefersReducedMotion]);

  return (
    <span className="tabular-nums">
      <span ref={valueRef}>0</span>
      {suffix ? (
        <span className={`inline-block transition-opacity duration-200 ${isDone ? 'opacity-100' : 'opacity-0'}`}>{suffix}</span>
      ) : null}
    </span>
  );
}

const statLook: Record<string, { glow: string }> = {
  projects: { glow: 'bg-[radial-gradient(120%_80%_at_50%_-25%,rgba(139,92,246,0.14),transparent_60%),radial-gradient(120%_90%_at_50%_125%,rgba(139,92,246,0.16),transparent_60%)]' },
  technologies: { glow: 'bg-[radial-gradient(120%_80%_at_50%_-25%,rgba(14,165,233,0.14),transparent_60%),radial-gradient(120%_90%_at_50%_125%,rgba(14,165,233,0.16),transparent_60%)]' },
  years: { glow: 'bg-[radial-gradient(120%_80%_at_50%_-25%,rgba(249,115,22,0.14),transparent_60%),radial-gradient(120%_90%_at_50%_125%,rgba(249,115,22,0.16),transparent_60%)]' },
  servers: { glow: 'bg-[radial-gradient(120%_80%_at_50%_-25%,rgba(16,185,129,0.14),transparent_60%),radial-gradient(120%_90%_at_50%_125%,rgba(16,185,129,0.16),transparent_60%)]' },
};

export default function AboutStatCard({
  value,
  suffix,
  label,
  durationMs,
  className = '',
  href,
  onActivate,
  badge,
  statId,
}: {
  value: number | null;
  suffix?: string;
  label: string;
  durationMs: number;
  className?: string;
  href?: string;
  onActivate?: () => void;
  badge?: ReactNode;
  statId?: string;
}) {
  const cardRef = useRef<HTMLDivElement | null>(null);
  const isCardInView = useInView(cardRef, { once: true, amount: 0.5 });
  const isInteractive = Boolean(href || onActivate);

  const tiltClassName = `bento-card about-card-motion relative overflow-hidden flex flex-col items-center justify-center ${isInteractive ? 'group cursor-pointer' : ''} ${className}`.trim();
  const look = statLook[statId ?? ''];

  const inner = (
    <div ref={cardRef} className="flex flex-col items-center justify-center">
      {look && <span aria-hidden="true" className={`pointer-events-none absolute inset-0 ${look.glow}`} />}
      <p className="text-2xl sm:text-4xl font-bold tracking-tight tabular-nums">
        {value === null ? '—' : <CountUpNumber end={value} suffix={suffix} durationMs={durationMs} play={isCardInView} />}
      </p>
      <p className="text-[12px] text-muted-foreground mt-2 tracking-wider uppercase font-mono text-center text-balance">
        {label}
        {isInteractive && (
          <ExternalLink className="w-3 h-3 inline-block align-middle ml-1 text-muted-foreground group-hover:text-foreground transition-colors" strokeWidth={2} />
        )}
      </p>
      {badge}
    </div>
  );

  if (href) {
    return (
      <TransitionLink
        href={href}
        prefetch
        className="contents"
        onClick={() => {
          writeSessionValue(navigationStateKeys.homeScrollY, String(window.scrollY));
          writeSessionValue(navigationStateKeys.homeReferrerHash, 'about');
        }}
      >
        <TiltCard className={tiltClassName}>{inner}</TiltCard>
      </TransitionLink>
    );
  }

  if (onActivate) {
    return (
      <button type="button" onClick={onActivate} className="contents text-left">
        <TiltCard className={tiltClassName}>{inner}</TiltCard>
      </button>
    );
  }

  return <TiltCard className={tiltClassName}>{inner}</TiltCard>;
}
