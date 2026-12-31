import { PublicAnchor, PublicEmail } from '@/components/content/PublicEmail';
import { useTranslations } from '@/hooks/useTranslations';
import { useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import Image from '@/components/ui/Image';
import { Terminal, Globe, Mail, Sparkles, Copy } from 'lucide-react';
import { Github, Twitter } from '@/components/ui/brandIcons';
import { useInView } from 'framer-motion';
import { ScrollReveal, StaggerContainer, StaggerItem } from '@/components/ui/ScrollReveal';
import { techStackCount } from '@/components/sections/TechStackSection';
import { TiltCard } from '@/components/ui/TiltCard';
import { toast } from 'sonner';
import { profileCalendar } from '@/lib/profileCalendar.mjs';
import { contactEmail } from '@/lib/contact';
import { selfHostedServers } from '@/lib/selfHostedServers';
import { DiscordIcon } from '@/components/ui/DiscordIcon';
import AboutStatCard from './AboutStatCard';
import InterestSlides from './InterestSlides';
import MomentumCard from './MomentumCard';
import { useGitHubMomentum } from './useGitHubMomentum';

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
    icon: <DiscordIcon aria-hidden="true" className="size-[13px]" />,
  },
  {
    id: 'email',
    handle: contactEmail,
    label: 'Email',
    href: `mailto:${contactEmail}`,
    icon: <Mail className="w-4 h-4" strokeWidth={1.5} />,
  },
];

type AboutStatItem = {
  id: string;
  value: number | null;
  suffix?: string;
  label: string;
  href?: string;
  onActivate?: () => void;
  badge?: ReactNode;
};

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
        <PublicAnchor
          href={link.href}
          className={pill}
          target={link.href.startsWith('mailto:') ? undefined : '_blank'}
          rel={link.href.startsWith('mailto:') ? undefined : 'noreferrer noopener'}
        >
          <span className={iconSlot[link.id] ?? iconSlot.default}>{link.icon}</span>
          {label}
        </PublicAnchor>
      )}

      {/* bottom padding bridges the gap so hover survives moving up into the bubble */}
      <div className="pointer-events-none absolute bottom-full left-1/2 z-20 -translate-x-1/2 pb-2.5 opacity-0 translate-y-1 scale-95 transition-all duration-200 ease-out group-hover:pointer-events-auto group-hover:opacity-100 group-hover:translate-y-0 group-hover:scale-100 group-has-[:focus-visible]:pointer-events-auto group-has-[:focus-visible]:opacity-100 group-has-[:focus-visible]:translate-y-0 group-has-[:focus-visible]:scale-100">
        <button
          type="button"
          onClick={() => copy(link.handle, contactT('copied', { value: link.handle }))}
          className="relative flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-border bg-card px-2.5 py-1.5 text-[12px] font-mono text-foreground shadow-lg transition-colors hover:border-border-hover [&:hover_svg]:text-foreground"
        >
          <PublicEmail text={link.handle} />
          <Copy aria-hidden="true" className="size-3 text-muted-foreground transition-colors" />
          <span aria-hidden className="absolute left-1/2 top-full -mt-[5px] size-2.5 -translate-x-1/2 rotate-45 border-b border-r border-border bg-card" />
        </button>
      </div>
    </div>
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

export default function AboutSection({ initialTime, avatarUrl, projectCount }: { initialTime: number; avatarUrl: string; projectCount: number | null }) {
  const t = useTranslations('About');
  const [{ gradeKey, years }, setCalendar] = useState(() => profileCalendar(initialTime));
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
  const momentum = useGitHubMomentum(initialTime);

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
              {stats.map(({ id, ...stat }, idx) => (
                <StaggerItem key={id} className="h-full">
                  <AboutStatCard statId={id} {...stat} durationMs={900 + idx * 80} className="h-full py-4" />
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
            <MomentumCard {...momentum} />
          </ScrollReveal>
        </div>

        <div className="hidden md:grid md:grid-cols-2 gap-4">
          <div className="flex flex-col gap-4">
            <ScrollReveal delay={0.25} direction="right">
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
              {stats.map(({ id, ...stat }, index) => (
                <ScrollReveal key={id} delay={0.2 + index * 0.04} direction="scale">
                  <AboutStatCard statId={id} {...stat} durationMs={1200 + index * 100} className="h-32 py-0" />
                </ScrollReveal>
              ))}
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
          <MomentumCard {...momentum} />
        </ScrollReveal>
      </div>
    </section>
  );
}
