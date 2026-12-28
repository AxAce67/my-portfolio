'use client';

import { useTranslations } from '@/hooks/useTranslations';
import { useLocale } from '@/hooks/useLocale';
import { lazy, Suspense, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import type { ReactNode } from 'react';
import Image from '@/components/ui/Image';
import { BrandLogo } from '@/components/ui/BrandLogo';
import { ArrowUpRight, ExternalLink, Terminal, Code2, Globe, Box, Mail, List, LayoutGrid, Sparkles, ChevronDown, ChevronLeft, ChevronRight, Copy, Server } from 'lucide-react';
import { Github, Twitter } from '@/components/ui/brandIcons';
import { motion, useInView, useReducedMotion, AnimatePresence } from 'framer-motion';
import { ScrollReveal, StaggerContainer, StaggerItem } from '@/components/ui/ScrollReveal';
import { TransitionLink } from '@/components/ui/TransitionLink';
import { Link, useRouter } from '@/i18n/routing';
import TechStackSectionStatic, { techStackCount } from '@/components/sections/TechStackSection';
import { TiltCard } from '@/components/ui/TiltCard';
import { canUseSharedElementTransitions, isPlainLeftClick, runRouteTransition, runViewTransition, shouldUseMobileRouteTransitions } from '@/lib/viewTransitions';
import { areSameCalendarDate, formatLocaleDate } from '@/lib/dates';
import { navigationStateKeys, readSessionNumber, readSessionValue, removeSessionValue, writeSessionValue } from '@/lib/navigationState';
import { toast } from 'sonner';
import ServiceLogos from '@/components/home/ServiceLogos';
import BlogPostList from '@/components/blog/BlogPostList';
import type { BlogPost } from '@/lib/blog';
import SponsorsSection from '@/components/home/SponsorsSection';
import ContentUnavailable from '@/components/projects/ContentUnavailable';
import { ProjectBadges, TagChip } from '@/components/projects/ProjectBadges';
import { PROJECT_STATUS_DOT_CLASS, isProjectStatus } from '@/lib/projectStatus';
import { profileCalendar } from '@/lib/profileCalendar.mjs';
import { contactEmail } from '@/lib/contact';
import { selfHostedServers } from '@/lib/selfHostedServers';
import { interests } from '@/lib/interests';
import { SiDiscord } from 'react-icons/si';
import {
  type HomeProject as CompletedProject,
  type HomeActiveProject as ActiveProject,
  type MutualLink,
} from '@/lib/content/publicContent';

const TechStackSection = TechStackSectionStatic;
const ContactSectionLazy = lazy(() => import('@/components/home/ContactSection'));
const ContactSection = () => <Suspense fallback={null}><ContactSectionLazy /></Suspense>;

type SkillCategory = 'Languages' | 'Web' | 'Infra' | 'AI';
type SkillItem = {
  name: string;
  category: SkillCategory;
  featured?: boolean;
  logo: string;
  hasDarkVariant?: boolean;
  level?: 'main' | 'familiar' | 'learning';
};

const brandLogo = (slug: string) => `/brands/stack/${slug}.svg`;

const sampleSkills: SkillItem[] = [
  { name: 'TypeScript', category: 'Languages', featured: true, logo: brandLogo('typescript'), level: 'main' },
  { name: 'Python', category: 'Languages', featured: true, logo: brandLogo('python'), level: 'main' },
  { name: 'Bash', category: 'Languages', logo: brandLogo('bash'), hasDarkVariant: true, level: 'familiar' },
  { name: 'SQL', category: 'Languages', logo: brandLogo('sql'), hasDarkVariant: true, level: 'familiar' },
  { name: 'HTML / CSS', category: 'Languages', logo: brandLogo('html'), level: 'familiar' },

  { name: 'Next.js', category: 'Web', featured: true, logo: brandLogo('nextjs'), level: 'main' },
  { name: 'React', category: 'Web', featured: true, logo: brandLogo('react'), hasDarkVariant: true, level: 'main' },
  { name: 'Tailwind CSS', category: 'Web', logo: brandLogo('tailwindcss'), level: 'familiar' },
  { name: 'Appwrite', category: 'Web', logo: brandLogo('appwrite'), level: 'familiar' },
  { name: 'Framer Motion', category: 'Web', logo: brandLogo('motion'), hasDarkVariant: true, level: 'familiar' },

  { name: 'Docker', category: 'Infra', featured: true, logo: brandLogo('docker'), level: 'main' },
  { name: 'Linux', category: 'Infra', featured: true, logo: brandLogo('linux'), level: 'main' },
  { name: 'Dokploy', category: 'Infra', logo: brandLogo('dokploy'), hasDarkVariant: true, level: 'familiar' },
  { name: 'Cloudflare', category: 'Infra', logo: brandLogo('cloudflare'), level: 'familiar' },
  { name: 'BIRD (dn42)', category: 'Infra', logo: brandLogo('bird'), hasDarkVariant: true, level: 'familiar' },

  { name: 'Claude Code', category: 'AI', featured: true, logo: brandLogo('claude'), level: 'main' },
  { name: 'ChatGPT / Codex', category: 'AI', featured: true, logo: brandLogo('openai'), hasDarkVariant: true, level: 'main' },
  { name: 'Gemini', category: 'AI', logo: brandLogo('gemini'), level: 'familiar' },
  { name: 'Cursor', category: 'AI', logo: brandLogo('cursor'), hasDarkVariant: true, level: 'familiar' },
  { name: 'Antigravity', category: 'AI', logo: brandLogo('antigravity'), level: 'familiar' },
];

type ProfileLink = {
  id: string;
  label: string;
  href: string;
  icon: ReactNode;
  disabled?: boolean;
  copyText?: string;
  handle: string;
};

const linkAccent: Record<string, string> = {
  github: 'border-[rgba(139,92,246,0.22)] bg-[radial-gradient(130%_140%_at_50%_130%,rgba(139,92,246,0.22),transparent_62%)] hover:bg-[radial-gradient(130%_140%_at_50%_120%,rgba(139,92,246,0.32),transparent_66%)] shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]',
  x: 'border-[rgba(148,163,184,0.30)] bg-[radial-gradient(130%_140%_at_50%_130%,rgba(148,163,184,0.22),transparent_62%)] hover:bg-[radial-gradient(130%_140%_at_50%_120%,rgba(148,163,184,0.32),transparent_66%)] shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]',
  discord: 'border-[rgba(88,101,242,0.25)] bg-[radial-gradient(130%_140%_at_50%_130%,rgba(88,101,242,0.22),transparent_62%)] hover:bg-[radial-gradient(130%_140%_at_50%_120%,rgba(88,101,242,0.32),transparent_66%)] shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]',
  email: 'border-[rgba(249,115,22,0.25)] bg-[radial-gradient(130%_140%_at_50%_130%,rgba(249,115,22,0.22),transparent_62%)] hover:bg-[radial-gradient(130%_140%_at_50%_120%,rgba(249,115,22,0.32),transparent_66%)] shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]',
};

const profileLinks: ProfileLink[] = [
  {
    id: 'github',
    handle: '@AxAce67',
    label: 'GitHub',
    href: 'https://github.com/AxAce67',
    icon: <Github className="w-4 h-4" strokeWidth={1.5} />,
  },
  {
    id: 'x',
    handle: '@real_Aki',
    label: 'X',
    href: 'https://x.com/real_Aki',
    icon: <Twitter className="w-4 h-4" strokeWidth={1.5} />,
  },
  {
    id: 'discord',
    handle: '@xaki67',
    label: 'Discord',
    href: '',
    copyText: '@xaki67',
    icon: <SiDiscord aria-hidden="true" className="size-[13px]" />,
  },
  {
    id: 'email',
    handle: contactEmail,
    label: 'Email',
    href: `mailto:${contactEmail}`,
    icon: <Mail className="w-4 h-4" strokeWidth={1.5} />,
  },
];

type HomePageSectionsProps = {
  initialCompletedProjects: CompletedProject[] | null;
  initialActiveProjects: ActiveProject[] | null;
  avatarUrl: string;
  mutualLinks: MutualLink[] | null;
  projectCount: number | null;
  returningProjectId?: string | null;
  isLoading?: boolean;
  posts: BlogPost[] | null;
};

type AboutStatItem = {
  id: string;
  value: number | null;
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
  return Boolean(payload?.ok && typeof payload.username === 'string' &&
    Number.isFinite(Date.parse(payload.updatedAt)) && Number.isInteger(payload.weeklyCommits) &&
    Number.isInteger(payload.streakDays) && Array.isArray(payload.daily) && payload.daily.length === 7 &&
    payload.daily.every(day => day && Number.isFinite(Date.parse(day.date + 'T00:00:00Z')) && Number.isInteger(day.commits)));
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
  posts,
  returningProjectId = null,
  isLoading = false,
}: HomePageSectionsProps) {
  return (
    <>
      <AboutSection avatarUrl={avatarUrl} projectCount={projectCount} />
      <SkillsSection />
      {initialCompletedProjects ? (
        <ProjectsSection initialProjects={initialCompletedProjects} returningProjectId={returningProjectId} isLoading={isLoading} />
      ) : <ContentUnavailable id="projects" />}
      {initialActiveProjects ? (
        <ActiveProjectsSection initialActiveProjects={initialActiveProjects} isLoading={isLoading} />
      ) : <ContentUnavailable id="timeline" />}
      <BlogSection posts={posts} />
      {mutualLinks ? (
        <MutualLinksSection links={mutualLinks} />
      ) : <ContentUnavailable id="links" />}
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

const statLook: Record<string, { glow: string }> = {
  projects: { glow: 'bg-[radial-gradient(120%_80%_at_50%_-25%,rgba(139,92,246,0.14),transparent_60%),radial-gradient(120%_90%_at_50%_125%,rgba(139,92,246,0.16),transparent_60%)]' },
  technologies: { glow: 'bg-[radial-gradient(120%_80%_at_50%_-25%,rgba(14,165,233,0.14),transparent_60%),radial-gradient(120%_90%_at_50%_125%,rgba(14,165,233,0.16),transparent_60%)]' },
  years: { glow: 'bg-[radial-gradient(120%_80%_at_50%_-25%,rgba(249,115,22,0.14),transparent_60%),radial-gradient(120%_90%_at_50%_125%,rgba(249,115,22,0.16),transparent_60%)]' },
  servers: { glow: 'bg-[radial-gradient(120%_80%_at_50%_-25%,rgba(16,185,129,0.14),transparent_60%),radial-gradient(120%_90%_at_50%_125%,rgba(16,185,129,0.16),transparent_60%)]' },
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

// icon sets have different side bearings; these slots even out the visible gap
const iconSlot: Record<string, string> = {
  default: 'flex size-4 items-center justify-center',
  github: 'flex size-4 items-center justify-center -mr-[1.5px]',
};

function ProfileLinkButton({ link, size }: { link: ProfileLink; size: 'compact' | 'regular' }) {
  const contactT = useTranslations('Contact');
  const pill = `flex w-full items-center justify-center rounded-full border text-foreground/90 hover:text-foreground [&_svg]:text-muted-foreground transition-[background,border-color,color] ${
    size === 'compact' ? 'gap-1.5 px-2 py-2' : 'gap-2 px-2 py-1.5'
  } ${linkAccent[link.id] ?? ''}`;
  const label = <span className={`${size === 'compact' ? 'text-[12px]' : 'text-xs'} font-mono tracking-wide`}>{link.label}</span>;
  const copy = (text: string, message: string) => {
    void navigator.clipboard.writeText(text).then(() => toast.success(message));
  };

  return (
    <div className="group relative">
      {link.copyText ? (
        <button type="button" onClick={() => copy(link.copyText!, contactT('discordCopied'))} className={pill}>
          <span className={iconSlot[link.id] ?? iconSlot.default}>{link.icon}</span>
          {label}
        </button>
      ) : (
        <a
          href={link.href}
          className={pill}
          target={link.href.startsWith('mailto:') ? undefined : '_blank'}
          rel={link.href.startsWith('mailto:') ? undefined : 'noreferrer noopener'}
        >
          <span className={iconSlot[link.id] ?? iconSlot.default}>{link.icon}</span>
          {label}
        </a>
      )}

      {/* bottom padding bridges the gap so hover survives moving up into the bubble */}
      <div className="pointer-events-none absolute bottom-full left-1/2 z-20 -translate-x-1/2 pb-2.5 opacity-0 translate-y-1 scale-95 transition-all duration-200 ease-out group-hover:pointer-events-auto group-hover:opacity-100 group-hover:translate-y-0 group-hover:scale-100 group-has-[:focus-visible]:pointer-events-auto group-has-[:focus-visible]:opacity-100 group-has-[:focus-visible]:translate-y-0 group-has-[:focus-visible]:scale-100">
        <button
          type="button"
          onClick={() => copy(link.handle, contactT('copied', { value: link.handle }))}
          className="relative flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-border bg-card px-2.5 py-1.5 text-[12px] font-mono text-foreground shadow-lg transition-colors hover:border-border-hover [&:hover_svg]:text-foreground"
        >
          {link.handle}
          <Copy aria-hidden="true" className="size-3 text-muted-foreground transition-colors" />
          <span aria-hidden className="absolute left-1/2 top-full -mt-[5px] size-2.5 -translate-x-1/2 rotate-45 border-b border-r border-border bg-card" />
        </button>
      </div>
    </div>
  );
}

// drawn at the measured pixel width so the line is not stretched
function MomentumLine({ days }: { days: GitHubDaySummary[] }) {
  const boxRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const el = boxRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const height = 132;
  const top = 22; // room for the value above the highest point
  const bottom = height - 6;
  const inset = width / (days.length * 2); // centre each point over its label column
  const max = Math.max(1, ...days.map((day) => day.commits));
  const points = days.map((day, i) => ({
    x: inset + (i * (width - inset * 2)) / Math.max(1, days.length - 1),
    y: bottom - (day.commits / max) * (bottom - top),
    day,
  }));
  const line = points.map((pt, i) => `${i ? 'L' : 'M'}${pt.x.toFixed(1)},${pt.y.toFixed(1)}`).join(' ');
  const area = `${line} L${points[points.length - 1]?.x.toFixed(1)},${bottom} L${points[0]?.x.toFixed(1)},${bottom} Z`;
  const lastIndex = days.length - 1;

  return (
    <div>
      <div ref={boxRef} className="relative h-[132px] text-foreground" role="img" aria-label={days.map((d) => `${d.shortLabel} ${d.commits}`).join(', ')}>
        {width > 0 && (
          <svg width={width} height={height} className="absolute inset-0 overflow-visible">
            <defs>
              <linearGradient id="momentum-fill" x1="0" x2="0" y1="0" y2="1">
                <stop offset="0" stopColor="currentColor" stopOpacity="0.14" />
                <stop offset="1" stopColor="currentColor" stopOpacity="0" />
              </linearGradient>
            </defs>
            <line x1={points[0].x} x2={points[lastIndex].x} y1={bottom} y2={bottom} stroke="currentColor" strokeOpacity="0.12" strokeDasharray="2 4" />
            <path d={area} fill="url(#momentum-fill)" />
            <path d={line} fill="none" stroke="currentColor" strokeOpacity="0.85" strokeWidth="1.5" strokeLinejoin="round" strokeLinecap="round" />
            {points.map((pt) => (
              <g key={pt.day.key}>
                <circle cx={pt.x} cy={pt.y} r="3.25" strokeWidth="1.5" stroke="currentColor" style={{ fill: 'var(--card)' }} />
                <text x={pt.x} y={pt.y - 10} textAnchor="middle" className="fill-muted-foreground font-mono text-[11px] tabular-nums">
                  {pt.day.commits}
                </text>
              </g>
            ))}
          </svg>
        )}
      </div>
      <div className="mt-2 grid grid-cols-7">
        {days.map((day, i) => (
          <div key={day.key} className="text-center leading-tight">
            <p className={`text-[12px] ${i === lastIndex ? 'font-semibold text-foreground' : 'text-muted-foreground'}`}>{day.shortLabel}</p>
            <p className="text-[10px] font-mono tabular-nums text-muted-foreground/70">{day.key.slice(5).replace('-', '/')}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

function MomentumCard({
  days,
  username,
  weeklyLabel,
  streakLabel,
  footer,
}: {
  days: GitHubDaySummary[];
  username: string;
  weeklyLabel: string;
  streakLabel: string;
  footer: string;
}) {
  const t = useTranslations('About');

  return (
    <TiltCard className="bento-card about-card-motion relative overflow-hidden">
      <div className="relative flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Github className="w-4 h-4 text-muted-foreground" strokeWidth={1.5} />
          <span className="text-xs font-mono text-muted-foreground uppercase tracking-wider">{t('momentum.label')}</span>
        </div>
        <a
          href={`https://github.com/${username}`}
          target="_blank"
          rel="noreferrer noopener"
          className="text-[12px] font-mono text-muted-foreground hover:text-foreground hover:border-border-hover px-2 py-1 rounded-md border border-border transition-colors"
        >
          @{username}
        </a>
      </div>

      <div className="relative mt-5 grid gap-6 md:grid-cols-[minmax(0,15rem)_minmax(0,1fr)] md:gap-10">
        <div className="flex flex-col">
          <div className="grid grid-cols-2 gap-6 md:gap-4">
            <div>
              <p className="text-4xl font-bold tracking-tight tabular-nums">{weeklyLabel}</p>
              <p className="mt-1 text-[12px] text-muted-foreground">{t('momentum.weeklyCommits')}</p>
            </div>
            <div>
              <p className="text-4xl font-bold tracking-tight tabular-nums">{streakLabel}</p>
              <p className="mt-1 text-[12px] text-muted-foreground">{t('momentum.streak')}</p>
            </div>
          </div>
          <p className="mt-5 text-[12px] leading-relaxed text-muted-foreground md:mt-auto">{t('momentum.description')}</p>
          <p className="mt-1 text-[11px] font-mono text-muted-foreground/80">{footer}</p>
        </div>

        <MomentumLine days={days} />
      </div>
    </TiltCard>
  );
}

const BIRTH_DATE_JST = {
  year: 2010,
  monthIndex: 5,
  day: 7,
};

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

function LiveAgeLocation({ ageLabel, locationLabel }: { ageLabel: string; locationLabel: string }) {
  const line = useRef<HTMLParagraphElement>(null);
  const visible = useInView(line);
  const [age, setAge] = useState<number | null>(null);

  useEffect(() => {
    if (!visible) return;
    const updateAge = () => setAge(calculateLiveAge(new Date()));
    updateAge();
    const intervalId = window.setInterval(updateAge, 50);
    return () => window.clearInterval(intervalId);
  }, [visible]);

  return (
    <p ref={line} className="mt-2 flex flex-wrap gap-x-3 gap-y-1.5 text-[11px] font-mono leading-none tracking-wide text-muted-foreground tabular-nums">
      <span className="whitespace-nowrap">{ageLabel} <span className="text-foreground/80">{age === null ? '--.-----------' : age.toFixed(11)}</span></span>
      <span className="whitespace-nowrap">{locationLabel}</span>
    </p>
  );
}

function ProfileIdentity({ role, grade, locationLabel }: { role: string; grade: string; locationLabel: string }) {
  const t = useTranslations('About');
  return (
    <div className="min-w-0">
      <p className="text-xl font-bold leading-none tracking-tight">Aki</p>
      <p className="mt-1.5 text-[13px] leading-snug text-muted-foreground">
        {role}{grade && <><span className="mx-1.5 text-muted-foreground/50">·</span>{grade}</>}
      </p>
      <LiveAgeLocation ageLabel={t('ageLabel')} locationLabel={locationLabel} />
    </div>
  );
}

function InterestSlides() {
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

function AboutSection({ avatarUrl, projectCount }: { avatarUrl: string; projectCount: number | null }) {
  const t = useTranslations('About');
  const locale = useLocale();
  const [{ gradeKey, years }, setCalendar] = useState(() => profileCalendar(Date.now()));
  useEffect(() => {
    let timer: number;
    function refresh() {
      const now = Date.now();
      setCalendar(profileCalendar(now));
      const day = 86400000;
      timer = window.setTimeout(refresh, day - ((now + 9 * 3600000) % day));
    }
    refresh();
    return () => window.clearTimeout(timer);
  }, []);
  const grade = gradeKey ? t(`grade.${gradeKey}`) : '';
  const introduction = grade ? t('profileParagraph1', { grade }) : t('profileAfterSchool');
  const stats: AboutStatItem[] = [
    { id: 'projects', value: projectCount, label: t('statsProjects'), href: '/projects' },
    {
      id: 'technologies',
      value: techStackCount,
      label: t('statsTechnologies'),
      onActivate: () => document.getElementById('skills')?.scrollIntoView({ behavior: 'smooth' }),
    },
    { id: 'years', value: years, suffix: '+', label: t('statsYears') },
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

  // read the cache before paint so returning visitors don't see the placeholder flash
  useLayoutEffect(() => {
    const cachedPayload = readCachedMomentum();
    if (cachedPayload) setMomentum(createMomentumStateFromPayload(cachedPayload, fallbackDays));
  }, [fallbackDays]);

  const daysForRender = momentum.daily.length === 7 ? momentum.daily : fallbackDays;
  const daySummaries: GitHubDaySummary[] = daysForRender.map((day) => {
    const date = new Date(`${day.date}T00:00:00Z`);
    return {
      key: day.date,
      shortLabel: new Intl.DateTimeFormat(locale, { weekday: 'short', timeZone: 'UTC' }).format(date),
      commits: day.commits,
    };
  });

  useEffect(() => {
    const controller = new AbortController();

    const fetchMomentum = async () => {
      setMomentum((current) => (current.hasLoadedOnce ? current : { ...current, status: 'loading' }));

      try {
        const response = await fetch('/api/github/momentum', {
          signal: AbortSignal.any([controller.signal, AbortSignal.timeout(25_000)]),
        });
        const payload = (await response.json()) as GitHubMomentumApiResponse;
        if (!response.ok || !isValidMomentumPayload(payload)) {
          throw new Error('Failed to fetch momentum from server API');
        }
        writeCachedMomentum(payload);
        setMomentum(createMomentumStateFromPayload(payload, fallbackDays));
      } catch {
        if (controller.signal.aborted) return;
        // keep shown values when a background refresh fails
        setMomentum((current) =>
          current.hasLoadedOnce
            ? { ...current, status: 'error' }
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

  const placeholder = momentum.status === 'loading' ? '…' : '—';
  const weeklyValueLabel = momentum.updatedAt ? momentum.weeklyCommits.toString() : placeholder;
  const streakValueLabel = momentum.updatedAt ? `${momentum.streakDays}${t('momentum.daySuffix')}` : placeholder;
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
                <ProfileIdentity role={t('role')} grade={grade} locationLabel={t('locationLabel')} />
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
                  ) : (
                    <ProfileLinkButton key={link.id} link={link} size="compact" />
                  )
                )}
              </div>
            </div>
          </ScrollReveal>

          <ScrollReveal delay={0.2}>
            <StaggerContainer className="grid grid-cols-2 auto-rows-fr gap-2" staggerDelay={0.04}>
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
              <p className="text-[15px] font-medium text-foreground/85 leading-relaxed">{introduction}</p>
              <p className="text-[13px] text-muted-foreground leading-relaxed mt-2">{t('profileParagraph2')}</p>
              <p className="text-[13px] text-muted-foreground leading-relaxed mt-2">{t('profileParagraph3', { servers: selfHostedServers.length })}</p>
              <p className="text-[13px] text-muted-foreground leading-relaxed mt-2">{t('profileParagraph4')}</p>
            </div>
          </ScrollReveal>

          <ScrollReveal delay={0.3}>
            <div className="bento-card about-card-motion">
              <div className="flex items-center gap-2 mb-3">
                <Sparkles className="w-4 h-4 text-muted-foreground" strokeWidth={1.5} />
                <span className="text-xs font-mono text-muted-foreground uppercase tracking-wider">{t('interestsLabel')}</span>
              </div>
              <InterestSlides />
            </div>
          </ScrollReveal>

          <ScrollReveal delay={0.34}>
            <MomentumCard
              days={daySummaries}
              username={momentum.username}
              weeklyLabel={weeklyValueLabel}
              streakLabel={streakValueLabel}
              footer={momentum.status === 'error' ? t('momentum.unavailable') : `${t('momentum.updated')}: ${updatedDateLabel} · ${t('momentum.note')}`}
            />
          </ScrollReveal>
        </div>

        <div className="hidden md:grid md:grid-cols-2 gap-4">
          <div className="flex flex-col gap-4">
  <ScrollReveal delay={0.25} direction="right" className="">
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
                  <ProfileIdentity role={t('role')} grade={grade} locationLabel={t('locationLabel')} />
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
                    ) : (
                      <ProfileLinkButton key={link.id} link={link} size="regular" />
                    )
                  )}
                </div>
              </TiltCard>
            </ScrollReveal>
  <ScrollReveal delay={0.15} direction="left" className="flex-1">
              <TiltCard className="bento-card about-card-motion p-5 h-full flex flex-col justify-start">
                <div>
                  <div className="flex items-center gap-2 mb-4">
                    <Terminal className="w-4 h-4 text-muted-foreground" strokeWidth={1.5} />
                    <span className="text-xs font-mono text-muted-foreground uppercase tracking-wider">{t('profileLabel')}</span>
                  </div>
                  <p className="text-[15px] font-medium text-foreground/85 leading-relaxed">{introduction}</p>
                  <p className="text-[13px] text-muted-foreground leading-relaxed mt-2">{t('profileParagraph2')}</p>
                  <p className="text-[13px] text-muted-foreground leading-relaxed mt-2">{t('profileParagraph3', { servers: selfHostedServers.length })}</p>
                  <p className="text-[13px] text-muted-foreground leading-relaxed mt-2">{t('profileParagraph4')}</p>
                </div>
              </TiltCard>
            </ScrollReveal>
          </div>
          <div className="flex flex-col gap-4">
            <div className="grid grid-cols-2 gap-4">
  <ScrollReveal delay={0.2} direction="scale">
                <AboutStatCard statId={stats[0].id} value={stats[0].value} suffix={stats[0].suffix} label={stats[0].label} href={stats[0].href} onActivate={stats[0].onActivate} badge={stats[0].badge} durationMs={1200} className="h-32 py-0" />
              </ScrollReveal>
    <ScrollReveal delay={0.24} direction="scale">
                <AboutStatCard statId={stats[1].id} value={stats[1].value} suffix={stats[1].suffix} label={stats[1].label} href={stats[1].href} onActivate={stats[1].onActivate} badge={stats[1].badge} durationMs={1300} className="h-32 py-0" />
              </ScrollReveal>
    <ScrollReveal delay={0.28} direction="scale">
                <AboutStatCard statId={stats[2].id} value={stats[2].value} suffix={stats[2].suffix} label={stats[2].label} href={stats[2].href} onActivate={stats[2].onActivate} badge={stats[2].badge} durationMs={1400} className="h-32 py-0" />
              </ScrollReveal>
    <ScrollReveal delay={0.32} direction="scale">
                <AboutStatCard statId={stats[3].id} value={stats[3].value} label={stats[3].label} href={stats[3].href} onActivate={stats[3].onActivate} badge={stats[3].badge} durationMs={1500} className="h-32 py-0" />
              </ScrollReveal>
            </div>
  <ScrollReveal delay={0.2} direction="right" className="flex-1 min-h-0">
              <TiltCard className="bento-card about-card-motion h-full flex flex-col">
                <div className="flex items-center gap-2 mb-3">
                  <Sparkles className="w-4 h-4 text-muted-foreground" strokeWidth={1.5} />
                  <span className="text-xs font-mono text-muted-foreground uppercase tracking-wider">{t('interestsLabel')}</span>
                </div>
                <InterestSlides />
              </TiltCard>
            </ScrollReveal>
          </div>
        </div>

          <ScrollReveal delay={0.35} direction="up" className="hidden md:block mt-4">
            <MomentumCard
              days={daySummaries}
              username={momentum.username}
              weeklyLabel={weeklyValueLabel}
              streakLabel={streakValueLabel}
              footer={momentum.status === 'error' ? t('momentum.unavailable') : `${t('momentum.updated')}: ${updatedDateLabel} · ${t('momentum.note')}`}
            />
          </ScrollReveal>
      </div>
    </section>
  );
}

function SkillsSection() {
  const t = useTranslations('Skills');
  const techT = useTranslations('TechStack');
  const categories: SkillCategory[] = ['Languages', 'Web', 'Infra', 'AI'];
  const [selectedCategory, setSelectedCategory] = useState<SkillCategory>('Languages');
  const categoryLabels: Record<SkillCategory, string> = {
    Languages: t('categories.languages'),
    Web: t('categories.web'),
    Infra: t('categories.infra'),
    AI: t('categories.ai'),
  };
  const categoryDescriptions: Record<SkillCategory, string> = {
    Languages: t('descriptions.languages'),
    Web: t('descriptions.web'),
    Infra: t('descriptions.infra'),
    AI: t('descriptions.ai'),
  };
  const categoryIcons: Record<SkillCategory, ReactNode> = {
    Languages: <Code2 className="w-4 h-4" strokeWidth={1.5} />,
    Web: <Globe className="w-4 h-4" strokeWidth={1.5} />,
    Infra: <Server className="w-4 h-4" strokeWidth={1.5} />,
    AI: <Sparkles className="w-4 h-4" strokeWidth={1.5} />,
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
          <h2 className="text-2xl sm:text-4xl font-bold tracking-tight mb-2">{t('heading')} &amp; {techT('heading')}</h2>
          <p className="text-xs sm:text-sm text-muted-foreground mb-5 sm:mb-6">{t('subtitle')}</p>
        </ScrollReveal>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-center">
        <div className="lg:col-span-5">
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
                aria-label={categoryLabels[cat]}
                aria-pressed={selectedCategory === cat}
              >
                <span className={`transition-colors ${selectedCategory === cat ? 'text-foreground' : 'text-foreground/60'}`}>
                  {categoryIcons[cat]}
                </span>
                <span className="min-w-0 [overflow-wrap:anywhere] leading-tight hidden min-[380px]:inline">{categoryLabels[cat]}</span>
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
            >
              {/* animate a wrapper: bento-card's own transform transition makes the motion run twice */}
              <div className="bento-card bento-card--static p-4 hover:border-border">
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
              </div>
            </motion.div>
          </AnimatePresence>
        </div>

        <div className="lg:col-span-7 min-w-0">
          <TechStackSection embedded />
        </div>
        </div>
      </div>
    </section>
  );
}

// two rows of the three-column grid first, then one more row for each press of the button
const PROJECTS_FIRST = 6;
const PROJECTS_STEP = 3;
const subscribeToNothing = () => () => {};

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
  const projects = initialProjects;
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
          <p className="text-sm text-muted-foreground">{isLoading ? t('loading') : t('noPublishedProjects')}</p>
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
              <p className="text-sm text-muted-foreground">{isLoading ? text('loading', 'Loading…') : text('empty', 'No active projects yet.')}</p>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

function BlogSection({ posts }: { posts: BlogPost[] | null }) {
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

function MutualLinksSection({ links }: { links: MutualLink[] }) {
  const t = useTranslations('MutualLinks');
  const contactT = useTranslations('Contact');

  return (
    <section id="links" className="py-10 sm:py-12 lg:py-16">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <ScrollReveal delay={0.1}>
          <h2 className="text-2xl sm:text-4xl font-bold tracking-tight mb-2">{t('heading')}</h2>
          <p className="text-xs sm:text-sm text-muted-foreground mb-5 sm:mb-6">{t('subtitle')}</p>
        </ScrollReveal>

        {links.length > 0 ? (
          <StaggerContainer className="grid grid-cols-1 gap-2.5 md:grid-cols-2" staggerDelay={0.04}>
            {links.map((link) => (
              <StaggerItem key={link.id} className="h-full">
                <a
                  href={link.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group flex h-full flex-col gap-3 rounded-xl border border-border bg-card p-3 transition-colors hover:border-border-hover min-[420px]:flex-row min-[420px]:items-center"
                >
                  {/* link banners are 200x40 by convention; show them at that size so they stay sharp */}
                  <span className="relative flex h-10 w-[200px] shrink-0 items-center justify-center overflow-hidden rounded-[3px] bg-muted">
                    {link.banner_url ? (
                      <img src={link.banner_url} alt={link.name} width={200} height={40} className="h-10 w-[200px] object-contain" loading="lazy" />
                    ) : (
                      <span className="truncate px-3 font-mono text-[11px] text-muted-foreground">{link.name}</span>
                    )}
                    <span className="pointer-events-none absolute inset-0 rounded-[3px] ring-1 ring-inset ring-foreground/8" />
                  </span>
                  <span className="flex min-w-0 flex-1 items-center gap-3">
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold tracking-tight">{link.name}</span>
                      <span className="mt-0.5 block truncate text-xs text-muted-foreground">
                        {link.description || link.url.replace(/^https?:\/\//, '').replace(/\/$/, '')}
                      </span>
                    </span>
                    <ArrowUpRight className="h-4 w-4 shrink-0 text-muted-foreground transition-colors group-hover:text-foreground" strokeWidth={1.7} />
                  </span>
                </a>
              </StaggerItem>
            ))}
          </StaggerContainer>
        ) : null}

        <ScrollReveal delay={links.length > 0 ? 0.22 : 0.15}>
          <div className={`rounded-[1.25rem] border border-dashed border-border-hover/70 p-5 sm:p-6 ${links.length > 0 ? 'mt-5' : ''}`}>
            <div className="grid gap-6 md:grid-cols-[minmax(0,1fr)_minmax(0,20rem)] md:items-center md:gap-10">
              <div>
                <p className="text-[15px] font-semibold tracking-tight">{t('ctaTitle')}</p>
                <p className="mt-1.5 max-w-md text-[13px] leading-relaxed text-muted-foreground">{t('empty')}</p>
                <a
                  href="#contact"
                  onClick={(event) => {
                    event.preventDefault();
                    document.getElementById('contact')?.scrollIntoView({ behavior: 'smooth' });
                  }}
                  className="btn-outline mt-4 inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs"
                >
                  {t('ctaContact')}
                  <ArrowUpRight className="h-3.5 w-3.5 rotate-90" strokeWidth={1.7} />
                </a>
              </div>
              <div className="rounded-xl border border-border bg-card p-4">
                <p className="text-[11px] font-mono uppercase tracking-wider text-muted-foreground">{t('siteInfo')}</p>
                <dl className="mt-3 space-y-2 text-[13px]">
                  {([['Name', "Aki's Portfolio"], ['URL', 'https://aki.sh'], ['Banner', 'https://aki.sh/banner.png']] as const).map(([label, value]) => (
                    <div key={label} className="flex items-center gap-3">
                      <dt className="w-12 shrink-0 font-mono text-[11px] text-muted-foreground">{label}</dt>
                      <dd className="min-w-0 flex-1">
                        <button
                          type="button"
                          onClick={() => void navigator.clipboard.writeText(value).then(() => toast.success(contactT('copied', { value })))}
                          className="group/copy flex w-full items-center justify-between gap-2 rounded-lg border border-border bg-muted/40 px-2.5 py-1.5 font-mono text-[12px] transition-colors hover:border-border-hover"
                        >
                          <span className="truncate">{value}</span>
                          <Copy aria-hidden="true" className="size-3.5 shrink-0 text-muted-foreground transition-colors group-hover/copy:text-foreground" />
                        </button>
                      </dd>
                    </div>
                  ))}
                </dl>
                <img src="/banner.png" loading="lazy" alt="aki.sh — Aki's Portfolio" width={200} height={40} className="mt-3 ml-[3.75rem] block h-10 w-[200px] rounded-[3px]" />
              </div>
            </div>
          </div>
        </ScrollReveal>
      </div>
    </section>
  );
}
