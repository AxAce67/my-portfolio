'use client';

import { useTranslations } from '@/hooks/useTranslations';
import { useLocale } from '@/hooks/useLocale';
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import Image from '@/components/ui/Image';
import { BrandLogo } from '@/components/ui/BrandLogo';
import { ArrowUpRight, ExternalLink, Terminal, Code2, Globe, Box, Mail, List, LayoutGrid, Film, Sparkles, Wrench, FolderGit2, Layers, CalendarDays, Server } from 'lucide-react';
import { Github, Twitter } from '@/components/ui/brandIcons';
import { motion, useInView, useReducedMotion, AnimatePresence } from 'framer-motion';
import { ScrollReveal, StaggerContainer, StaggerItem } from '@/components/ui/ScrollReveal';
import { TransitionLink } from '@/components/ui/TransitionLink';
import { Link, useRouter } from '@/i18n/routing';
import { useRouter as useTransitionRouter } from '@/i18n/routing';
import TechStackSectionStatic, { techStackCount } from '@/components/sections/TechStackSection';
import { TiltCard } from '@/components/ui/TiltCard';
import { canUseSharedElementTransitions, isPlainLeftClick, runRouteTransition, runViewTransition, shouldUseMobileRouteTransitions } from '@/lib/viewTransitions';
import { areSameCalendarDate, formatLocaleDate } from '@/lib/dates';
import { navigationStateKeys, readSessionValue, removeSessionValue, writeSessionValue } from '@/lib/navigationState';
import { toast } from 'sonner';
import SponsorsSection from '@/components/home/SponsorsSection';
import { ProjectBadges, TagChip } from '@/components/projects/ProjectBadges';
import { PROJECT_STATUS_DOT_CLASS, isProjectStatus } from '@/lib/projectStatus';
import { selfHostedServers } from '@/lib/selfHostedServers';
import { interests } from '@/lib/interests';
import { SiDiscord } from 'react-icons/si';
import {
  type HomeProject as CompletedProject,
  type HomeActiveProject as ActiveProject,
  type MutualLink,
} from '@/lib/content/publicContent';

const TechStackSection = TechStackSectionStatic;
import { lazy, Suspense } from 'react';
const ContactSectionLazy = lazy(() => import('@/components/home/ContactSection'));
const ContactSection = () => <Suspense fallback={null}><ContactSectionLazy /></Suspense>;

const BIRTH_DATE_JST = {
  year: 2010,
  monthIndex: 5,
  day: 7,
};

type SkillCategory = 'Languages' | 'Stack' | 'AI' | 'Creative';
type SkillItem = {
  name: string;
  category: SkillCategory;
  featured?: boolean;
  // Full-color brand logo under public/brands/stack (shared with Tech Stack).
  logo: string;
  hasDarkVariant?: boolean;
  level?: 'main' | 'familiar' | 'learning';
};

const brandLogo = (slug: string) => `/brands/stack/${slug}.svg`;

const sampleSkills: SkillItem[] = [
  { name: 'TypeScript', category: 'Languages', featured: true, logo: brandLogo('typescript'), level: 'main' },
  { name: 'Python', category: 'Languages', featured: true, logo: brandLogo('python'), level: 'main' },
  { name: 'JavaScript', category: 'Languages', logo: brandLogo('javascript'), level: 'familiar' },
  { name: 'HTML', category: 'Languages', logo: brandLogo('html'), level: 'familiar' },
  { name: 'CSS', category: 'Languages', logo: brandLogo('css'), level: 'familiar' },

  { name: 'Next.js', category: 'Stack', featured: true, logo: brandLogo('nextjs'), level: 'main' },
  { name: 'React', category: 'Stack', featured: true, logo: brandLogo('react'), hasDarkVariant: true, level: 'main' },
  { name: 'Tailwind CSS', category: 'Stack', logo: brandLogo('tailwindcss'), level: 'familiar' },
  { name: 'Appwrite', category: 'Stack', logo: brandLogo('appwrite'), level: 'familiar' },
  { name: 'Vercel', category: 'Stack', logo: brandLogo('vercel'), hasDarkVariant: true, level: 'familiar' },

  { name: 'ChatGPT / Codex', category: 'AI', featured: true, logo: brandLogo('openai'), hasDarkVariant: true, level: 'main' },
  { name: 'Claude / Claude Code', category: 'AI', featured: true, logo: brandLogo('claude'), level: 'main' },
  { name: 'Gemini', category: 'AI', logo: brandLogo('gemini'), level: 'familiar' },
  { name: 'Manus', category: 'AI', logo: brandLogo('manus'), hasDarkVariant: true, level: 'familiar' },

  { name: 'Adobe Premiere Pro', category: 'Creative', featured: true, logo: brandLogo('premiere'), level: 'main' },
  { name: 'Wondershare Filmora', category: 'Creative', logo: brandLogo('filmora'), hasDarkVariant: true, level: 'familiar' },
  { name: 'Canva', category: 'Creative', logo: brandLogo('canva'), level: 'familiar' },
];

type ProfileLink = {
  id: string;
  label: string;
  href: string;
  icon: ReactNode;
  disabled?: boolean;
  copyText?: string;
};

// A soft glow of each brand's colour inside its button; the icons stay neutral.
const linkAccent: Record<string, string> = {
  github: 'border-[rgba(139,92,246,0.22)] bg-[radial-gradient(130%_140%_at_50%_130%,rgba(139,92,246,0.22),transparent_62%)] hover:bg-[radial-gradient(130%_140%_at_50%_120%,rgba(139,92,246,0.32),transparent_66%)] shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]',
  x: 'border-[rgba(148,163,184,0.30)] bg-[radial-gradient(130%_140%_at_50%_130%,rgba(148,163,184,0.22),transparent_62%)] hover:bg-[radial-gradient(130%_140%_at_50%_120%,rgba(148,163,184,0.32),transparent_66%)] shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]',
  discord: 'border-[rgba(88,101,242,0.25)] bg-[radial-gradient(130%_140%_at_50%_130%,rgba(88,101,242,0.22),transparent_62%)] hover:bg-[radial-gradient(130%_140%_at_50%_120%,rgba(88,101,242,0.32),transparent_66%)] shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]',
  email: 'border-[rgba(249,115,22,0.25)] bg-[radial-gradient(130%_140%_at_50%_130%,rgba(249,115,22,0.22),transparent_62%)] hover:bg-[radial-gradient(130%_140%_at_50%_120%,rgba(249,115,22,0.32),transparent_66%)] shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]',
};

const profileLinks: ProfileLink[] = [
  {
    id: 'github',
    label: 'GitHub',
    href: 'https://github.com/AxAce67',
    icon: <Github className="w-4 h-4" strokeWidth={1.5} />,
  },
  {
    id: 'x',
    label: 'X',
    href: 'https://x.com/real_Aki',
    icon: <Twitter className="w-4 h-4" strokeWidth={1.5} />,
  },
  {
    id: 'discord',
    label: 'Discord',
    href: '',
    copyText: '@xaki67',
    icon: <SiDiscord className="w-4 h-4" />,
  },
  {
    id: 'email',
    label: 'Email',
    href: 'mailto:hello@aki.sh',
    icon: <Mail className="w-4 h-4" strokeWidth={1.5} />,
  },
];

type HomePageSectionsProps = {
  initialCompletedProjects: CompletedProject[];
  initialActiveProjects: ActiveProject[];
  avatarUrl: string;
  mutualLinks: MutualLink[];
  projectCount: number;
  returningProjectId?: string | null;
  isLoading?: boolean;
};

type AboutStatItem = {
  id: string;
  value: number;
  suffix?: string;
  label: string;
  href?: string;
  onActivate?: () => void;
  badge?: ReactNode;
};

type GitHubMomentumStatus = 'loading' | 'ready' | 'error';
type GitHubDaySummary = {
  key: string;
  shortLabel: string;
  commits: number;
};

type GitHubMomentumApiResponse = {
  ok: boolean;
  username: string;
  weeklyCommits: number;
  streakDays: number;
  daily: Array<{ date: string; commits: number }>;
  updatedAt: string;
  source: 'graphql' | 'events';
};

type GitHubMomentumState = {
  status: GitHubMomentumStatus;
  username: string;
  weeklyCommits: number;
  streakDays: number;
  daily: Array<{ date: string; commits: number }>;
  updatedAt: string | null;
  hasLoadedOnce: boolean;
};

type CachedGitHubMomentum = {
  cachedAt: number;
  payload: GitHubMomentumApiResponse;
};

const GITHUB_MOMENTUM_CACHE_KEY = 'aki:github-momentum:v1';
const GITHUB_MOMENTUM_STALE_MS = 24 * 60 * 60 * 1000;

function buildFallbackMomentumDays() {
  const now = new Date();

  return Array.from({ length: 7 }, (_, index) => {
    const date = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - (6 - index)));
    return { date: date.toISOString().slice(0, 10), commits: 0 };
  });
}

function isValidMomentumPayload(payload: GitHubMomentumApiResponse | null | undefined): payload is GitHubMomentumApiResponse {
  return Boolean(payload?.ok && payload.username && Array.isArray(payload.daily));
}

function readCachedMomentum(): GitHubMomentumApiResponse | null {
  if (typeof window === 'undefined') return null;

  try {
    const cached = JSON.parse(window.localStorage.getItem(GITHUB_MOMENTUM_CACHE_KEY) ?? 'null') as CachedGitHubMomentum | null;
    if (!cached || Date.now() - cached.cachedAt > GITHUB_MOMENTUM_STALE_MS) return null;
    return isValidMomentumPayload(cached.payload) ? cached.payload : null;
  } catch {
    return null;
  }
}

function writeCachedMomentum(payload: GitHubMomentumApiResponse) {
  if (typeof window === 'undefined' || !isValidMomentumPayload(payload)) return;

  try {
    window.localStorage.setItem(
      GITHUB_MOMENTUM_CACHE_KEY,
      JSON.stringify({
        cachedAt: Date.now(),
        payload,
      } satisfies CachedGitHubMomentum),
    );
  } catch {
    // Storage can be unavailable in private mode or quota-constrained browsers.
  }
}

function createMomentumStateFromPayload(payload: GitHubMomentumApiResponse, fallbackDays: Array<{ date: string; commits: number }>): GitHubMomentumState {
  return {
    status: 'ready',
    username: payload.username || 'AxAce67',
    weeklyCommits: payload.weeklyCommits ?? 0,
    streakDays: payload.streakDays ?? 0,
    daily: Array.isArray(payload.daily) ? payload.daily.slice(-7) : fallbackDays,
    updatedAt: payload.updatedAt ?? new Date().toISOString(),
    hasLoadedOnce: true,
  };
}

declare global {
  interface Window {
    onTurnstileSuccess?: (token: string) => void;
    onTurnstileExpired?: () => void;
    onTurnstileError?: () => void;
    turnstile?: {
      reset: () => void;
    };
  }
}

export default function HomePageSections({
  initialCompletedProjects,
  initialActiveProjects,
  avatarUrl,
  mutualLinks,
  projectCount,
  returningProjectId = null,
  isLoading = false,
}: HomePageSectionsProps) {
  return (
    <>
      <AboutSection avatarUrl={avatarUrl} projectCount={projectCount} />
      <SkillsSection />
      <TechStackSection />
      <ProjectsSection initialProjects={initialCompletedProjects} returningProjectId={returningProjectId} isLoading={isLoading} />
      <ActiveProjectsSection initialActiveProjects={initialActiveProjects} isLoading={isLoading} />
      <MutualLinksSection links={mutualLinks} />
      <SponsorsSection />
      <ContactSection />
    </>
  );
}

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
      if (el) el.textContent = String(Math.round(end * eased));

      if (progress < 1) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        if (el) el.textContent = String(end);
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

// Each number card glows faintly in its own colour from the bottom edge.
const statLook: Record<string, { icon: typeof Box; tint: string; glow: string }> = {
  projects: { icon: FolderGit2, tint: 'text-violet-500', glow: 'bg-[radial-gradient(120%_90%_at_50%_120%,rgba(139,92,246,0.16),transparent_60%)]' },
  technologies: { icon: Layers, tint: 'text-sky-500', glow: 'bg-[radial-gradient(120%_90%_at_50%_120%,rgba(14,165,233,0.16),transparent_60%)]' },
  years: { icon: CalendarDays, tint: 'text-orange-500', glow: 'bg-[radial-gradient(120%_90%_at_50%_120%,rgba(249,115,22,0.16),transparent_60%)]' },
  servers: { icon: Server, tint: 'text-emerald-500', glow: 'bg-[radial-gradient(120%_90%_at_50%_120%,rgba(16,185,129,0.16),transparent_60%)]' },
};

function AboutStatCard({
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
  value: number;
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
      {look && (
        <>
          <span aria-hidden="true" className={`pointer-events-none absolute inset-0 ${look.glow}`} />
          <look.icon aria-hidden="true" className={`absolute left-4 top-4 size-4 ${look.tint}`} strokeWidth={1.75} />
        </>
      )}
      <p className="text-2xl sm:text-4xl font-bold tracking-tight tabular-nums">
        <CountUpNumber end={value} suffix={suffix} durationMs={durationMs} play={isCardInView} />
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
      <Link 
        href={href} 
        className="contents" 
        onClick={() => {
          writeSessionValue(navigationStateKeys.homeScrollY, String(window.scrollY));
          writeSessionValue(navigationStateKeys.homeReferrerHash, 'about');
        }}
      >
        <TiltCard className={tiltClassName}>{inner}</TiltCard>
      </Link>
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

function MomentumLineChart({
  days,
}: {
  days: GitHubDaySummary[];
}) {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const rawMax = Math.max(...days.map((day) => day.commits), 0);
  // Commit counts are always whole numbers — round the axis max up to the
  // nearest multiple of 4 so both the max and the midpoint tick stay
  // integers (no "7.5" labels).
  const maxValue = Math.max(4, Math.ceil(rawMax / 4) * 4);
  const midValue = maxValue / 2;
  const bottomValue = 0;
  const activeDay = activeIndex !== null ? days[activeIndex] : null;
  const chartStepX = 100 / Math.max(days.length, 1);
  const chartStartX = chartStepX / 2;
  const chartEndX = 100 - chartStartX;
  const axisLabelX = Math.max(0.8, chartStartX - 1.2);
  const points = days.map((day, index) => {
    const x = chartStartX + index * chartStepX;
    const y = 34 - (day.commits / maxValue) * 26;
    return { x, y };
  });
  const linePoints = points.map((point) => `${point.x},${point.y}`).join(' ');

  return (
    <div className="space-y-2" onMouseLeave={() => setActiveIndex(null)}>
      <div className="rounded-lg border border-border bg-muted/60 px-2 py-2">
        <svg viewBox="0 0 100 40" className="w-full h-24" preserveAspectRatio="none" role="img" aria-label="Weekly commit trend">
          <line x1={chartStartX} y1="34" x2={chartEndX} y2="34" stroke="currentColor" strokeOpacity={0.18} strokeWidth="0.5" vectorEffect="non-scaling-stroke" className="text-foreground" />
          <line x1={chartStartX} y1="21" x2={chartEndX} y2="21" stroke="currentColor" strokeOpacity={0.14} strokeWidth="0.5" vectorEffect="non-scaling-stroke" className="text-foreground" />
          <line x1={chartStartX} y1="8" x2={chartEndX} y2="8" stroke="currentColor" strokeOpacity={0.1} strokeWidth="0.5" vectorEffect="non-scaling-stroke" className="text-foreground" />
          <text x={axisLabelX} y="8" textAnchor="end" dominantBaseline="middle" fontSize="2.5" fill="currentColor" fillOpacity="0.52" className="font-mono">{maxValue}</text>
          <text x={axisLabelX} y="21" textAnchor="end" dominantBaseline="middle" fontSize="2.5" fill="currentColor" fillOpacity="0.48" className="font-mono">{midValue}</text>
          <text x={axisLabelX} y="34" textAnchor="end" dominantBaseline="middle" fontSize="2.5" fill="currentColor" fillOpacity="0.44" className="font-mono">{bottomValue}</text>
          <polyline
            fill="none"
            stroke="currentColor"
            strokeOpacity={0.62}
            strokeWidth="1.2"
            vectorEffect="non-scaling-stroke"
            points={linePoints}
            strokeLinecap="round"
            strokeLinejoin="round"
            className="text-foreground"
          />
          {points.map((point, index) => (
            <line
              key={`${days[index].key}-point`}
              x1={point.x}
              x2={point.x}
              y1={point.y - (index === activeIndex ? 0.9 : 0.6)}
              y2={point.y + (index === activeIndex ? 0.9 : 0.6)}
              stroke="currentColor"
              strokeOpacity={index === activeIndex ? 0.95 : 0.45}
              strokeWidth={index === activeIndex ? 1.4 : 1}
              vectorEffect="non-scaling-stroke"
              strokeLinecap="round"
              className="text-foreground"
            />
          ))}
          {points.map((point, index) => {
            const x = Math.max(0, point.x - chartStepX / 2);
            const width = chartStepX;
            return (
              <rect
                key={`${days[index].key}-hit`}
                x={x}
                y="0"
                width={width}
                height="40"
                fill="transparent"
                onMouseEnter={() => setActiveIndex(index)}
                onFocus={() => setActiveIndex(index)}
                onClick={() => setActiveIndex(index)}
                onBlur={() => setActiveIndex(null)}
                className="cursor-pointer"
              />
            );
          })}
        </svg>
      </div>
      <div className="grid grid-cols-7 gap-2">
        {days.map((day, index) => (
          <button
            key={`${day.key}-label`}
            type="button"
            onMouseEnter={() => setActiveIndex(index)}
            onFocus={() => setActiveIndex(index)}
            onClick={() => setActiveIndex(index)}
            onBlur={() => setActiveIndex(null)}
            className={`text-[12px] font-mono text-center transition-colors ${index === activeIndex ? 'text-foreground' : 'text-muted-foreground'}`}
          >
            {day.shortLabel}
          </button>
        ))}
      </div>
      <div className={`text-[11px] font-mono tabular-nums min-h-5 transition-opacity ${activeDay ? 'text-muted-foreground opacity-100' : 'opacity-0'}`}>
        {activeDay ? `${activeDay.shortLabel} ${activeDay.key} · ${activeDay.commits} commits` : '\u00A0'}
      </div>
    </div>
  );
}

function getJstDateMs(year: number, monthIndex: number, day: number): number {
  return Date.UTC(year, monthIndex, day, -9, 0, 0, 0);
}

function getJstYear(date: Date): number {
  return new Date(date.getTime() + 9 * 60 * 60 * 1000).getUTCFullYear();
}

function calculateLiveAge(now: Date): number {
  const currentYear = getJstYear(now);
  const birthdayThisYear = getJstDateMs(currentYear, BIRTH_DATE_JST.monthIndex, BIRTH_DATE_JST.day);
  const hasHadBirthday = now.getTime() >= birthdayThisYear;
  const lastBirthdayYear = hasHadBirthday ? currentYear : currentYear - 1;
  const nextBirthdayYear = lastBirthdayYear + 1;
  const wholeYears = lastBirthdayYear - BIRTH_DATE_JST.year;
  const lastBirthday = getJstDateMs(lastBirthdayYear, BIRTH_DATE_JST.monthIndex, BIRTH_DATE_JST.day);
  const nextBirthday = getJstDateMs(nextBirthdayYear, BIRTH_DATE_JST.monthIndex, BIRTH_DATE_JST.day);
  const fractionalYear = (now.getTime() - lastBirthday) / (nextBirthday - lastBirthday);

  return wholeYears + fractionalYear;
}

// Japanese school year: it starts on April 1, and a child born between
// April 2 and April 1 of the next year enters elementary school together.
function schoolGradeKey(now: Date): string {
  const jst = new Date(now.getTime() + 9 * 60 * 60 * 1000);
  const academicYear = jst.getUTCMonth() >= 3 ? jst.getUTCFullYear() : jst.getUTCFullYear() - 1;
  const bornAfterApril1 = BIRTH_DATE_JST.monthIndex > 3 || (BIRTH_DATE_JST.monthIndex === 3 && BIRTH_DATE_JST.day > 1);
  const elementaryStartYear = BIRTH_DATE_JST.year + (bornAfterApril1 ? 7 : 6);
  const grade = Math.min(Math.max(academicYear - elementaryStartYear + 1, 1), 12);
  if (grade <= 6) return `e${grade}`;
  if (grade <= 9) return `j${grade - 6}`;
  return `h${grade - 9}`;
}

function LiveAgeLocation({ ageLabel, locationLabel }: { ageLabel: string; locationLabel: string }) {
  const [age, setAge] = useState<number | null>(null);

  useEffect(() => {
    const updateAge = () => setAge(calculateLiveAge(new Date()));
    updateAge();
    const intervalId = window.setInterval(updateAge, 50);
    return () => window.clearInterval(intervalId);
  }, []);

  return (
    <p className="text-[11px] font-mono leading-snug tracking-wide text-muted-foreground tabular-nums whitespace-nowrap">
      {ageLabel} <span className="text-foreground/80">{age === null ? '--.-----------' : age.toFixed(11)}</span>
      <span className="mx-1.5 text-muted-foreground/60">·</span>
      <span>{locationLabel}</span>
    </p>
  );
}

function ProfileIdentity({ role, grade, ageLabel, locationLabel }: { role: string; grade: string; ageLabel: string; locationLabel: string }) {
  return (
    <div className="min-w-0">
      <p className="text-xl font-bold leading-tight tracking-tight">Aki</p>
      <p className="mt-1 text-[13px] text-muted-foreground">
        {role}
        <span className="mx-1.5 text-muted-foreground/50">·</span>
        {grade}
      </p>
      <div className="mt-0.5">
        <LiveAgeLocation ageLabel={ageLabel} locationLabel={locationLabel} />
      </div>
    </div>
  );
}

// Four interests, each on its own picture (or colour while there is none yet).
function InterestTiles({ compact = false }: { compact?: boolean }) {
  const t = useTranslations('About');
  return (
    <div className={`grid gap-2.5 ${compact ? 'grid-cols-4' : 'grid-cols-2'}`}>
      {interests.map(({ id, image, gradient, icon: Icon, href }) => {
        const inner = (
          <>
            {image ? (
              <Image src={image} alt="" fill sizes="(max-width: 768px) 50vw, 240px" className="object-cover transition-transform duration-700 ease-out group-hover:scale-110" />
            ) : (
              <div className={`absolute inset-0 bg-linear-to-br ${gradient}`}>
                <Icon aria-hidden="true" className="absolute -right-3 -bottom-3 size-20 text-white/10 transition-transform duration-700 group-hover:scale-110 group-hover:-rotate-6" strokeWidth={1.25} />
              </div>
            )}
            {/* darker at the bottom for the title; on hover the whole tile dims for the description */}
            <div className="absolute inset-0 bg-linear-to-t from-black/80 via-black/20 to-transparent transition-colors duration-300 group-hover:bg-black/70" />
            <span className="absolute left-2.5 top-2.5 flex size-7 items-center justify-center rounded-full bg-white/15 ring-1 ring-white/20 backdrop-blur-sm">
              <Icon aria-hidden="true" className="size-3.5 text-white" strokeWidth={2} />
            </span>
            <div className="absolute inset-x-0 bottom-0 p-3 text-white">
              <p className="text-[13px] font-semibold leading-tight truncate">{t(`interests.${id}.${compact ? 'short' : 'title'}`)}</p>
              <p
                className={`text-[11px] leading-snug text-white/85 ${
                  compact
                    ? 'max-h-0 overflow-hidden opacity-0 transition-all duration-300 group-hover:mt-1 group-hover:max-h-16 group-hover:opacity-100 line-clamp-3'
                    : 'mt-0.5 line-clamp-2'
                }`}
              >
                {t(`interests.${id}.body`)}
              </p>
            </div>
          </>
        );
        const tile = `group relative block ${compact ? 'h-28' : 'h-28 sm:h-32'} overflow-hidden rounded-xl ring-1 ring-black/5 dark:ring-white/10 shadow-sm`;
        return href ? (
          <Link key={id} href={href} onClick={() => writeSessionValue(navigationStateKeys.homeScrollY, String(window.scrollY))} className={tile}>
            {inner}
          </Link>
        ) : (
          <div key={id} className={tile}>{inner}</div>
        );
      })}
    </div>
  );
}

function AboutSection({ avatarUrl, projectCount }: { avatarUrl: string; projectCount: number }) {
  const t = useTranslations('About');
  const contactT = useTranslations('Contact');
  const locale = useLocale();
  const stats: AboutStatItem[] = [
    { id: 'projects', value: projectCount, label: t('statsProjects'), href: '/projects' },
    {
      id: 'technologies',
      value: techStackCount,
      label: t('statsTechnologies'),
      onActivate: () => document.getElementById('tech-stack')?.scrollIntoView({ behavior: 'smooth' }),
    },
    { id: 'years', value: 2, suffix: '+', label: t('statsYears') },
    {
      id: 'servers',
      value: selfHostedServers.length,
      label: t('statsCommits'),
      href: '/servers',
    },
  ];
  const fallbackDays = useMemo(() => buildFallbackMomentumDays(), []);
  const [momentum, setMomentum] = useState<GitHubMomentumState>({
    status: 'loading',
    username: 'AxAce67',
    weeklyCommits: 0,
    streakDays: 0,
    daily: [],
    updatedAt: null,
    hasLoadedOnce: false,
  });

  // Read localStorage cache synchronously before the first browser paint so
  // returning users never see the loading placeholder flash.
  useLayoutEffect(() => {
    const cachedPayload = readCachedMomentum();
    if (cachedPayload) setMomentum(createMomentumStateFromPayload(cachedPayload, fallbackDays));
  }, [fallbackDays]);

  const daysForRender = momentum.daily.length === 7 ? momentum.daily : fallbackDays;
  const daySummaries: GitHubDaySummary[] = daysForRender.map((day) => {
    const date = new Date(`${day.date}T00:00:00Z`);
    return {
      key: day.date,
      shortLabel: new Intl.DateTimeFormat(locale, { weekday: 'short' }).format(date),
      commits: day.commits,
    };
  });

  useEffect(() => {
    const controller = new AbortController();

    const fetchMomentum = async () => {
      setMomentum((current) => (current.hasLoadedOnce ? current : { ...current, status: 'loading' }));

      try {
        const response = await fetch('/api/github/momentum', {
          signal: controller.signal,
        });
        const payload = (await response.json()) as GitHubMomentumApiResponse;
        if (!response.ok || !payload.ok) {
          throw new Error('Failed to fetch momentum from server API');
        }
        writeCachedMomentum(payload);
        setMomentum(createMomentumStateFromPayload(payload, fallbackDays));
      } catch {
        if (controller.signal.aborted) return;
        // Only blow away already-displayed data on the first load — a
        // failed background refresh shouldn't reset good values to zero.
        setMomentum((current) =>
          current.hasLoadedOnce
            ? current
            : {
                ...current,
                status: 'error',
                daily: fallbackDays,
                weeklyCommits: 0,
                streakDays: 0,
                updatedAt: null,
                hasLoadedOnce: true,
              },
        );
      }
    };

    void fetchMomentum();
    const intervalId = window.setInterval(fetchMomentum, 5 * 60 * 1000);
    return () => {
      controller.abort();
      window.clearInterval(intervalId);
    };
  }, [fallbackDays]);

  const weeklyValueLabel = momentum.status === 'loading' ? '…' : momentum.weeklyCommits.toString();
  const streakValueLabel = momentum.status === 'loading' ? '…' : `${momentum.streakDays}${t('momentum.daySuffix')}`;
  const updatedDateLabel = momentum.updatedAt
    ? new Intl.DateTimeFormat(locale, { month: '2-digit', day: '2-digit' }).format(new Date(momentum.updatedAt))
    : '--';

  return (
    <section id="about" className="pt-24 sm:pt-28 pb-10 sm:pb-12 lg:pb-16">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <ScrollReveal delay={0.1}>
          <h2 className="text-2xl sm:text-4xl font-bold tracking-tight mb-5 sm:mb-6">{t('heading')}</h2>
        </ScrollReveal>

        <div className="md:hidden space-y-3">
          <ScrollReveal delay={0.15}>
            <div className="bento-card about-card-motion">
              <div className="flex items-center gap-4 mb-5">
                <Image
                  src={avatarUrl}
                  alt="Aki profile"
                  width={64}
                  height={64}
                  loading="lazy"
                  className="w-16 h-16 rounded-full object-cover border border-border"
                />
                <ProfileIdentity role={t('role')} grade={t(`grade.${schoolGradeKey(new Date())}`)} ageLabel={t('ageLabel')} locationLabel={t('locationLabel')} />
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                {profileLinks.map((link) =>
                  link.disabled ? (
                    <span
                      key={link.id}
                      className="flex items-center justify-center gap-1.5 px-2 py-2 rounded-md border border-border text-muted-foreground opacity-50 cursor-not-allowed"
                      aria-label={`${link.label} (disabled)`}
                    >
                      <span>{link.icon}</span>
                      <span className="text-[12px] font-mono tracking-wide">{link.label}</span>
                    </span>
                  ) : link.copyText ? (
                    <button
                      key={link.id}
                      type="button"
                      onClick={() => navigator.clipboard.writeText(link.copyText!).then(() => toast.success(contactT('discordCopied')))}
                      className={`flex items-center justify-center gap-1.5 px-2 py-2 rounded-full border text-foreground/90 hover:text-foreground transition-colors [&_svg]:text-muted-foreground transition-[background,border-color] ${linkAccent[link.id] ?? ''}`}
                    >
                      <span>{link.icon}</span>
                      <span className="text-[12px] font-mono tracking-wide">{link.label}</span>
                    </button>
                  ) : (
                    <a
                      key={link.id}
                      href={link.href}
                      className={`flex items-center justify-center gap-1.5 px-2 py-2 rounded-full border text-foreground/90 hover:text-foreground transition-colors [&_svg]:text-muted-foreground transition-[background,border-color] ${linkAccent[link.id] ?? ''}`}
                      target={link.href.startsWith('mailto:') ? undefined : '_blank'}
                      rel={link.href.startsWith('mailto:') ? undefined : 'noreferrer noopener'}
                    >
                      <span>{link.icon}</span>
                      <span className="text-[12px] font-mono tracking-wide">{link.label}</span>
                    </a>
                  )
                )}
              </div>
            </div>
          </ScrollReveal>

          <ScrollReveal delay={0.2}>
            <StaggerContainer className="grid grid-cols-2 gap-2" staggerDelay={0.04}>
              {stats.map(({ id, value, suffix, label, href, onActivate, badge }, idx) => (
                <StaggerItem key={id} className="h-full">
                  <AboutStatCard statId={id} value={value} suffix={suffix} label={label} href={href} onActivate={onActivate} badge={badge} durationMs={900 + idx * 80} className="h-full py-4" />
                </StaggerItem>
              ))}
            </StaggerContainer>
          </ScrollReveal>

          <ScrollReveal delay={0.25}>
            <div className="bento-card about-card-motion">
              <div className="flex items-center gap-2 mb-3">
                <Terminal className="w-4 h-4 text-muted-foreground" strokeWidth={1.5} />
                <span className="text-xs font-mono text-muted-foreground uppercase tracking-wider">{t('profileLabel')}</span>
              </div>
              <p className="text-[15px] font-medium text-foreground/85 leading-relaxed">{t('profileParagraph1', { grade: t(`grade.${schoolGradeKey(new Date())}`) })}</p>
              <p className="text-[13px] text-muted-foreground leading-relaxed mt-2">{t('profileParagraph2')}</p>
              <p className="text-[13px] text-muted-foreground leading-relaxed mt-2">{t('profileParagraph3')}</p>
              <p className="text-[13px] text-muted-foreground leading-relaxed mt-2">{t('profileParagraph4')}</p>
            </div>
          </ScrollReveal>

          <ScrollReveal delay={0.3}>
            <div className="bento-card about-card-motion">
              <div className="flex items-center gap-2 mb-3">
                <Sparkles className="w-4 h-4 text-muted-foreground" strokeWidth={1.5} />
                <span className="text-xs font-mono text-muted-foreground uppercase tracking-wider">{t('interestsLabel')}</span>
              </div>
              <InterestTiles />
            </div>
          </ScrollReveal>

          <ScrollReveal delay={0.34}>
            <TiltCard className="bento-card about-card-motion">
              <div className="flex items-center justify-between gap-3 mb-4">
                <div className="flex items-center gap-2">
                  <Github className="w-4 h-4 text-muted-foreground" strokeWidth={1.5} />
                  <span className="text-xs font-mono text-muted-foreground uppercase tracking-wider">{t('momentum.label')}</span>
                </div>
                <a
                  href={`https://github.com/${momentum.username}`}
                  target="_blank"
                  rel="noreferrer noopener"
                  className="text-[12px] font-mono text-muted-foreground hover:text-foreground hover:border-border-hover px-2 py-1 rounded-md border border-border transition-colors"
                >
                  @{momentum.username}
                </a>
              </div>
              <p className="text-[13px] text-muted-foreground leading-relaxed">{t('momentum.description')}</p>
              <div className="grid grid-cols-2 gap-2 mt-4">
                <div className="rounded-lg border border-border bg-muted/60 px-3 py-2.5">
                  <p className="text-xl font-bold tracking-tight tabular-nums">{weeklyValueLabel}</p>
                  <p className="text-[12px] font-mono tracking-wide uppercase text-muted-foreground mt-1">{t('momentum.weeklyCommits')}</p>
                </div>
                <div className="rounded-lg border border-border bg-muted/60 px-3 py-2.5">
                  <p className="text-xl font-bold tracking-tight tabular-nums">{streakValueLabel}</p>
                  <p className="text-[12px] font-mono tracking-wide uppercase text-muted-foreground mt-1">{t('momentum.streak')}</p>
                </div>
              </div>
              <div className="mt-4">
                <MomentumLineChart days={daySummaries} />
              </div>
              <p className="text-[12px] text-muted-foreground mt-3">
                {momentum.status === 'error'
                  ? t('momentum.unavailable')
                  : `${t('momentum.updated')}: ${updatedDateLabel} · ${t('momentum.note')}`}
              </p>
            </TiltCard>
          </ScrollReveal>
        </div>

        <div className="hidden md:grid grid-cols-1 md:grid-cols-4 gap-4 auto-rows-[minmax(120px,auto)] md:auto-rows-[minmax(140px,auto)]">
          <ScrollReveal delay={0.15} direction="left" className="order-2 md:col-start-1 md:row-start-2 md:col-span-2 md:row-span-2">
            <TiltCard className="bento-card about-card-motion p-5 h-full flex flex-col justify-start">
              <div>
                <div className="flex items-center gap-2 mb-4">
                  <Terminal className="w-4 h-4 text-muted-foreground" strokeWidth={1.5} />
                  <span className="text-xs font-mono text-muted-foreground uppercase tracking-wider">{t('profileLabel')}</span>
                </div>
                <p className="text-[15px] font-medium text-foreground/85 leading-relaxed">{t('profileParagraph1', { grade: t(`grade.${schoolGradeKey(new Date())}`) })}</p>
                <p className="text-[13px] text-muted-foreground leading-relaxed mt-2">{t('profileParagraph2')}</p>
                <p className="text-[13px] text-muted-foreground leading-relaxed mt-2">{t('profileParagraph3')}</p>
                <p className="text-[13px] text-muted-foreground leading-relaxed mt-2">{t('profileParagraph4')}</p>
              </div>
            </TiltCard>
          </ScrollReveal>

          <ScrollReveal delay={0.2} direction="scale">
            <AboutStatCard statId={stats[0].id} value={stats[0].value} suffix={stats[0].suffix} label={stats[0].label} href={stats[0].href} onActivate={stats[0].onActivate} badge={stats[0].badge} durationMs={1200} className="h-full py-5" />
          </ScrollReveal>

          <ScrollReveal delay={0.24} direction="scale">
            <AboutStatCard statId={stats[1].id} value={stats[1].value} suffix={stats[1].suffix} label={stats[1].label} href={stats[1].href} onActivate={stats[1].onActivate} badge={stats[1].badge} durationMs={1300} className="h-full py-5" />
          </ScrollReveal>

          <ScrollReveal delay={0.28} direction="scale">
            <AboutStatCard statId={stats[2].id} value={stats[2].value} suffix={stats[2].suffix} label={stats[2].label} href={stats[2].href} onActivate={stats[2].onActivate} badge={stats[2].badge} durationMs={1400} className="h-full py-5" />
          </ScrollReveal>

          <ScrollReveal delay={0.32} direction="scale">
            <AboutStatCard statId={stats[3].id} value={stats[3].value} label={stats[3].label} href={stats[3].href} onActivate={stats[3].onActivate} badge={stats[3].badge} durationMs={1500} className="h-full py-5" />
          </ScrollReveal>

          <ScrollReveal delay={0.2} direction="right" className="md:col-span-2">
            <TiltCard className="bento-card about-card-motion h-full flex flex-col justify-center">
              <div className="flex items-center gap-2 mb-3">
                <Sparkles className="w-4 h-4 text-muted-foreground" strokeWidth={1.5} />
                <span className="text-xs font-mono text-muted-foreground uppercase tracking-wider">{t('interestsLabel')}</span>
              </div>
              <InterestTiles compact />
            </TiltCard>
          </ScrollReveal>

          <ScrollReveal delay={0.25} direction="right" className="order-1 md:col-start-1 md:row-start-1 md:col-span-2 md:row-span-1">
            <TiltCard className="bento-card about-card-motion h-full flex flex-col justify-between">
              <div className="flex items-center gap-2 mb-4">
                <Globe className="w-4 h-4 text-muted-foreground" strokeWidth={1.5} />
                <span className="text-xs font-mono text-muted-foreground uppercase tracking-wider">{t('linksLabel')}</span>
              </div>
              <div className="flex items-center gap-4 mb-5">
                <Image
                  src={avatarUrl}
                  alt="Aki profile"
                  width={64}
                  height={64}
                  loading="lazy"
                  className="w-16 h-16 rounded-full object-cover border border-border"
                />
                <ProfileIdentity role={t('role')} grade={t(`grade.${schoolGradeKey(new Date())}`)} ageLabel={t('ageLabel')} locationLabel={t('locationLabel')} />
              </div>
              <div className="grid grid-cols-4 gap-1.5">
                {profileLinks.map((link) =>
                  link.disabled ? (
                    <span
                      key={link.id}
                      className="flex items-center justify-center gap-2 px-2 py-1.5 rounded-lg border border-border text-muted-foreground opacity-50 cursor-not-allowed"
                      aria-label={`${link.label} (disabled)`}
                    >
                      <span>{link.icon}</span>
                      <span className="text-xs font-mono tracking-wide">{link.label}</span>
                    </span>
                  ) : link.copyText ? (
                    <button
                      key={link.id}
                      type="button"
                      onClick={() => navigator.clipboard.writeText(link.copyText!).then(() => toast.success(contactT('discordCopied')))}
                      className={`flex items-center justify-center gap-2 px-2 py-1.5 rounded-full border text-foreground/90 hover:text-foreground transition-colors [&_svg]:text-muted-foreground transition-[background,border-color] ${linkAccent[link.id] ?? ''}`}
                    >
                      <span>{link.icon}</span>
                      <span className="text-xs font-mono tracking-wide">{link.label}</span>
                    </button>
                  ) : (
                    <a
                      key={link.id}
                      href={link.href}
                      className={`flex items-center justify-center gap-2 px-2 py-1.5 rounded-full border text-foreground/90 hover:text-foreground transition-colors [&_svg]:text-muted-foreground transition-[background,border-color] ${linkAccent[link.id] ?? ''}`}
                      target={link.href.startsWith('mailto:') ? undefined : '_blank'}
                      rel={link.href.startsWith('mailto:') ? undefined : 'noreferrer noopener'}
                    >
                      <span>{link.icon}</span>
                      <span className="text-xs font-mono tracking-wide">{link.label}</span>
                    </a>
                  )
                )}
              </div>
            </TiltCard>
          </ScrollReveal>

          <ScrollReveal delay={0.35} direction="up" className="md:col-span-4">
            <TiltCard className="bento-card about-card-motion h-full">
              <div className="flex items-center justify-between gap-3 mb-5">
                <div className="flex items-center gap-2">
                  <Github className="w-4 h-4 text-muted-foreground" strokeWidth={1.5} />
                  <span className="text-xs font-mono text-muted-foreground uppercase tracking-wider">{t('momentum.label')}</span>
                </div>
                <a
                  href={`https://github.com/${momentum.username}`}
                  target="_blank"
                  rel="noreferrer noopener"
                  className="text-[12px] font-mono text-muted-foreground hover:text-foreground hover:border-border-hover px-2 py-1 rounded-md border border-border transition-colors"
                >
                  @{momentum.username}
                </a>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-5 gap-4 md:items-start">
                <div className="md:col-span-2 grid grid-cols-2 gap-3">
                  <div className="rounded-lg border border-border bg-muted/60 p-3">
                    <p className="text-3xl font-bold tracking-tight tabular-nums">{weeklyValueLabel}</p>
                    <p className="text-[12px] font-mono tracking-wide uppercase text-muted-foreground mt-1">{t('momentum.weeklyCommits')}</p>
                  </div>
                  <div className="rounded-lg border border-border bg-muted/60 p-3">
                    <p className="text-3xl font-bold tracking-tight tabular-nums">{streakValueLabel}</p>
                    <p className="text-[12px] font-mono tracking-wide uppercase text-muted-foreground mt-1">{t('momentum.streak')}</p>
                  </div>
                  <p className="text-[12px] text-muted-foreground md:col-span-2">{t('momentum.description')}</p>
                </div>

                <div className="md:col-span-3">
                  <MomentumLineChart days={daySummaries} />
                </div>
              </div>

              <p className="text-[12px] text-muted-foreground mt-4">
                {momentum.status === 'error'
                  ? t('momentum.unavailable')
                  : `${t('momentum.updated')}: ${updatedDateLabel} · ${t('momentum.note')}`}
              </p>
            </TiltCard>
          </ScrollReveal>
        </div>
      </div>
    </section>
  );
}

function SkillsSection() {
  const t = useTranslations('Skills');
  const categories: SkillCategory[] = ['Languages', 'Stack', 'AI', 'Creative'];
  const [selectedCategory, setSelectedCategory] = useState<SkillCategory>('Languages');
  const categoryLabels: Record<SkillCategory, string> = {
    Languages: t('categories.languages'),
    Stack: t('categories.stack'),
    AI: t('categories.ai'),
    Creative: t('categories.creative'),
  };
  const categoryDescriptions: Record<SkillCategory, string> = {
    Languages: t('descriptions.languages'),
    Stack: t('descriptions.stack'),
    AI: t('descriptions.ai'),
    Creative: t('descriptions.creative'),
  };
  const categoryIcons: Record<SkillCategory, ReactNode> = {
    Languages: <Code2 className="w-4 h-4" strokeWidth={1.5} />,
    Stack: <Wrench className="w-4 h-4" strokeWidth={1.5} />,
    AI: <Sparkles className="w-4 h-4" strokeWidth={1.5} />,
    Creative: <Film className="w-4 h-4" strokeWidth={1.5} />,
  };
  const levelLabels: Record<string, string> = {
    main: t('levels.main'),
    familiar: t('levels.familiar'),
    learning: t('levels.learning'),
  };

  const selectedSkills = sampleSkills.filter((s) => s.category === selectedCategory);

  return (
    <section id="skills" className="py-10 sm:py-12 lg:py-16">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <ScrollReveal delay={0.1}>
          <h2 className="text-2xl sm:text-4xl font-bold tracking-tight mb-2">{t('heading')}</h2>
          <p className="text-xs sm:text-sm text-muted-foreground mb-5 sm:mb-6">{t('subtitle')}</p>
        </ScrollReveal>

        {/* Mobile: タブ切り替え */}
        <div className="md:hidden">
          <div className="grid grid-cols-4 gap-1 w-full rounded-xl border border-border p-1 bg-muted mb-4">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`inline-flex w-full items-center justify-center gap-1 px-1 py-2.5 rounded-lg text-[12px] font-mono transition-all duration-200 ${selectedCategory === cat
                  ? 'bg-background text-foreground shadow-xs'
                  : 'text-foreground/70 hover:text-foreground'
                  }`}
                aria-pressed={selectedCategory === cat}
              >
                <span className={`transition-colors ${selectedCategory === cat ? 'text-foreground' : 'text-foreground/60'}`}>
                  {categoryIcons[cat]}
                </span>
                <span className="whitespace-nowrap leading-none hidden min-[380px]:inline">{categoryLabels[cat]}</span>
              </button>
            ))}
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={selectedCategory}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2 }}
              className="bento-card p-4"
            >
              <p className="text-[11px] text-muted-foreground font-mono mb-4">{categoryDescriptions[selectedCategory]}</p>
              <div className="space-y-2">
                {selectedSkills.map(({ name, logo, hasDarkVariant, featured }) => (
                  <div
                    key={name}
                    className={`skill-item-card flex items-center gap-3 rounded-xl border px-3.5 py-3 transition-all duration-200 ${featured
                      ? 'border-border-hover bg-muted/80'
                      : 'border-border bg-muted/40'
                      }`}
                  >
                    <span className="shrink-0 w-8 h-8 rounded-lg bg-background border border-border flex items-center justify-center">
                      <BrandLogo src={logo} alt="" size={18} hasDarkVariant={hasDarkVariant} className="w-[18px] h-[18px]" />
                    </span>
                    <span className="flex-1 text-[13px] font-mono text-foreground/95 tracking-tight">{name}</span>
                        {featured && (
                          <span className="text-[9px] font-mono tracking-wider uppercase px-2 py-0.5 rounded-full bg-foreground/10 text-foreground/80">
                            {levelLabels['main']}
                          </span>
                        )}
                  </div>
                ))}
              </div>
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Desktop: 2x2 グリッド */}
        <div className="hidden md:grid md:grid-cols-2 gap-5">
          {categories.map((cat, catIdx) => {
            const skills = sampleSkills.filter((s) => s.category === cat);
            return (
              <ScrollReveal key={cat} delay={0.15 + catIdx * 0.06}>
                <TiltCard className="bento-card about-card-motion p-4 h-full">
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2">
                      <span className="w-7 h-7 rounded-md bg-muted flex items-center justify-center text-muted-foreground">
                        {categoryIcons[cat]}
                      </span>
                      <div>
                        <span className="text-[13px] font-semibold tracking-tight text-foreground">{categoryLabels[cat]}</span>
                        <p className="text-[9px] text-muted-foreground font-mono leading-tight mt-0.5">{categoryDescriptions[cat]}</p>
                      </div>
                    </div>
                    <span className="text-[12px] font-mono text-muted-foreground bg-muted px-2 py-1 rounded-md">
                      {skills.length}
                    </span>
                  </div>
                  <div className="space-y-1">
                    {skills.map(({ name, logo, hasDarkVariant, featured }) => (
                      <div
                        key={name}
                        className={`flex items-center gap-2.5 rounded-md border px-2.5 py-2 transition-colors duration-200 ${featured
                          ? 'border-border bg-muted/50'
                          : 'border-transparent'
                          }`}
                      >
                        <span className={`shrink-0 w-7 h-7 rounded-md flex items-center justify-center ${featured ? 'bg-background border border-border' : 'bg-muted/60'
                          }`}>
                          <BrandLogo src={logo} alt="" size={16} hasDarkVariant={hasDarkVariant} className="w-4 h-4" />
                        </span>
                        <span className="flex-1 text-[12px] font-mono text-foreground/90 tracking-tight">{name}</span>
                        {featured && (
                          <span className="text-[9px] font-mono tracking-wider uppercase px-1.5 py-0.5 rounded-full bg-foreground/8 text-foreground/70">
                            {levelLabels['main']}
                          </span>
                        )}
                      </div>
                    ))}
                  </div>
                </TiltCard>
              </ScrollReveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}

function ProjectsSection({
  initialProjects,
  returningProjectId,
  isLoading = false,
}: {
  initialProjects: CompletedProject[];
  returningProjectId?: string | null;
  isLoading?: boolean;
}) {
  const t = useTranslations('Projects');
  const statusT = useTranslations('ProjectStatus');
  const locale = useLocale();
  const router = useRouter();
  const transitionRouter = useTransitionRouter();
  const projects = initialProjects;
  const [viewMode, setViewMode] = useState<'list' | 'grid'>('grid');
  const [isMobileViewport, setIsMobileViewport] = useState(false);
  // 戻りナビゲーション時はカードをすぐに visible にする（viewTransitionName 要素を不透明にするため）
  const [forceCardVisible, setForceCardVisible] = useState(false);
  // Same reason: the returning card's eager image load is decided after mount.
  const [eagerProjectId, setEagerProjectId] = useState<string | null>(null);

  // sessionStorage only exists in the browser. Reading it in a layout effect
  // (not in the useState initializer) keeps the first client render equal to
  // the server HTML, and still applies before the first paint.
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

        {projects.length === 0 && (
          <p className="text-sm text-muted-foreground">{isLoading ? t('loading') : t('noPublishedProjects')}</p>
        )}
        <StaggerContainer
          className={effectiveViewMode === 'grid' ? 'grid grid-cols-1 min-[480px]:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5' : 'space-y-4'}
          staggerDelay={0.1}
          forceVisible={forceCardVisible}
        >
          {projects.map((project) => {
            const showUpdatedAt = !!project.updated_at && !areSameCalendarDate(project.created_at, project.updated_at);
            return (
            <StaggerItem key={project.id} forceVisible={forceCardVisible}>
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
                      transitionRouter.push(`/${locale}/projects/${project.id}`);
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
          <div className="mt-6 flex justify-end">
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

function ActiveProjectsSection({
  initialActiveProjects,
  isLoading = false,
}: {
  initialActiveProjects: ActiveProject[];
  isLoading?: boolean;
}) {
  const t = useTranslations('ActiveProjects');
  const has = (key: string) => {
    const val = t(key);
    return val && val !== key && val !== `ActiveProjects.${key}`;
  };
  const text = (key: string, fallback: string) => (has(key) ? t(key) : fallback);
  const ganttRef = useRef<HTMLDivElement>(null);
  const isGanttInView = useInView(ganttRef, { once: true, margin: '-100px' });
  const activeProjects = initialActiveProjects;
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
              <p className="text-sm text-muted-foreground">{isLoading ? text('loading', 'Loading…') : text('empty', 'No active projects yet.')}</p>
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
                            const isCompleted = i < currentStage;
                            const isCurrent = i === currentStage;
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
                  {showAll ? '閉じる ↑' : `+ ${hiddenCount}件を表示 ↓`}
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
                  <span className="text-sm font-medium group-hover:text-foreground transition-colors">{project.name}</span>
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
                    const isCompleted = i < project.stage;
                    const isCurrentArrow = i === project.stage;
                    return (
                      <div key={i} className="gantt-stage-cell">
                        {isCurrentArrow && (
                          <motion.div
                            className="gantt-arrow"
                            initial={{ opacity: 0, scale: 0.5 }}
                            animate={isGanttInView ? { opacity: 1, scale: 1 } : { opacity: 0, scale: 0.5 }}
                            transition={{ duration: 0.3, delay: animationDelay + 1.2 }}
                          >
                            <svg width="10" height="14" viewBox="0 0 10 14" fill="none">
                              <path d="M0 0L10 7L0 14Z" fill="currentColor" />
                            </svg>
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
              {showAll ? '閉じる ↑' : `+ ${hiddenCount}件を表示 ↓`}
            </button>
          )}

          {activeProjects.length === 0 && (
            <div className="px-6 py-6">
              <p className="text-sm text-muted-foreground">{isLoading ? text('loading', 'Loading…') : text('empty', 'No active projects yet.')}</p>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

function MutualLinksSection({ links }: { links: MutualLink[] }) {
  const t = useTranslations('MutualLinks');

  return (
    <section id="links" className="py-10 sm:py-12 lg:py-16">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <ScrollReveal delay={0.1}>
          <h2 className="text-2xl sm:text-4xl font-bold tracking-tight mb-2">{t('heading')}</h2>
          <p className="text-xs sm:text-sm text-muted-foreground mb-5 sm:mb-6">{t('subtitle')}</p>
        </ScrollReveal>

        {links.length > 0 ? (
          <StaggerContainer className="grid grid-cols-1 min-[520px]:grid-cols-2 lg:grid-cols-3 gap-3" staggerDelay={0.06}>
            {links.map((link) => (
              <StaggerItem key={link.id} className="h-full">
                <a
                  href={link.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group block h-full overflow-hidden rounded-xl border border-border bg-card/65 transition-[border-color,background-color,transform] duration-300 hover:-translate-y-0.5 hover:border-border-hover hover:bg-card"
                >
                  <div className="relative aspect-3/1 w-full overflow-hidden border-b border-border bg-muted">
                    {link.banner_url ? (
                      <img
                        src={link.banner_url}
                        alt=""
                        className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.015]"
                        loading="lazy"
                      />
                    ) : (
                      <div className="absolute inset-0 flex items-center justify-center px-4 text-center font-mono text-xs uppercase tracking-wider text-muted-foreground">
                        {link.name}
                      </div>
                    )}
                  </div>
                  <div className="flex min-h-[64px] items-start gap-3 p-3.5">
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold tracking-tight">{link.name}</p>
                      {link.description ? (
                        <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-muted-foreground">{link.description}</p>
                      ) : (
                        <p className="mt-1 text-[11px] font-mono text-muted-foreground">{t('visitSite')}</p>
                      )}
                    </div>
                    <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-border text-muted-foreground transition-colors group-hover:border-border-hover group-hover:text-foreground">
                      <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={1.7} />
                    </span>
                  </div>
                </a>
              </StaggerItem>
            ))}
          </StaggerContainer>
        ) : null}

        <ScrollReveal delay={links.length > 0 ? 0.22 : 0.15}>
          <div className={`bento-card bento-card--static p-4 sm:p-5 ${links.length > 0 ? 'mt-5' : ''}`}>
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="max-w-md">
                <p className="text-sm font-semibold">{t('ctaTitle')}</p>
                <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{t('empty')}</p>
              </div>
              {/* The contact options themselves live in the Contact section
                  right below; repeating them here doubled the same buttons. */}
              <a
                href="#contact"
                onClick={(event) => {
                  event.preventDefault();
                  document.getElementById('contact')?.scrollIntoView({ behavior: 'smooth' });
                }}
                className="btn-outline inline-flex shrink-0 items-center justify-center gap-1.5 px-4 py-2 text-xs"
              >
                {t('ctaContact')}
                <ArrowUpRight className="h-3.5 w-3.5 rotate-90" strokeWidth={1.7} />
              </a>
            </div>
          </div>
        </ScrollReveal>
      </div>
    </section>
  );
}
