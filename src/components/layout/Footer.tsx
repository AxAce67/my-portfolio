'use client';

import type { ComponentType, ReactNode } from 'react';
import { useTranslations } from '@/hooks/useTranslations';
import Image from '@/components/ui/Image';
import { ArrowUpRight, Mail } from 'lucide-react';
import { Github, Twitter } from '@/components/ui/brandIcons';
import { SiDiscord } from 'react-icons/si';
import { FadeLink } from '@/components/ui/FadeLink';
import { toast } from 'sonner';
import { NtpClock } from '@/components/layout/NtpClock';

type IconType = ComponentType<{ className?: string; strokeWidth?: number }>;

const socialLinks: { icon: IconType; href: string; label: string; copyText?: string }[] = [
    { icon: Github, href: 'https://github.com/AxAce67', label: 'GitHub' },
    { icon: Twitter, href: 'https://x.com/real_Aki', label: 'X' },
    { icon: SiDiscord, href: '', label: 'Discord', copyText: '@xaki67' },
    { icon: Mail, href: 'mailto:hello@aki.sh', label: 'Email' },
];

// pages of this site
const siteLinks = [
    { label: 'Home', href: '/' },
    { label: 'Projects', href: '/projects' },
    { label: 'Radar', href: '/radar' },
    { label: 'Servers', href: '/servers' },
];

// things I run elsewhere on aki.sh
const serviceLinks = [
    { label: 'Atlas', href: 'https://atlas.aki.sh' },
    { label: 'net.aki.sh', href: 'https://net.aki.sh' },
    { label: 'dn42', href: 'https://dn42.aki.sh' },
    { label: 'NTP', href: 'https://ntp-jp.aki.sh' },
];

const linkClass = 'group inline-flex items-center gap-1 text-[13px] text-muted-foreground hover:text-foreground transition-colors';

function Column({ title, children }: { title: string; children: ReactNode }) {
    return (
        <div>
            <p className="text-[11px] font-mono uppercase tracking-wider text-muted-foreground/70">{title}</p>
            <ul className="mt-4 space-y-2.5">{children}</ul>
        </div>
    );
}

function ExternalLink({ href, label }: { href: string; label: string }) {
    return (
        <a href={href} target="_blank" rel="noopener noreferrer" className={linkClass}>
            {label}
            <ArrowUpRight aria-hidden="true" className="size-3 opacity-0 -translate-x-0.5 transition-all group-hover:opacity-70 group-hover:translate-x-0" />
        </a>
    );
}

export function Footer() {
    const t = useTranslations('Footer');
    const aboutT = useTranslations('About');
    const contactT = useTranslations('Contact');
    const year = new Date().getFullYear();

    return (
        <footer className="relative mt-20 overflow-hidden border-t border-border/40 bg-card">
            <div className="mx-auto max-w-6xl px-6 pt-14">
                {/* top: who + link columns */}
                <div className="grid gap-10 md:grid-cols-12">
                    <div className="md:col-span-5">
                        <p className="text-lg font-bold tracking-tight">Aki</p>
                        <p className="mt-1.5 text-[13px] text-muted-foreground">{aboutT('role')} · Tokyo</p>
                        <div className="mt-5 flex items-center gap-1">
                            {socialLinks.map(({ icon: Icon, href, label, copyText }) =>
                                copyText ? (
                                    <button
                                        key={label}
                                        type="button"
                                        onClick={() => navigator.clipboard.writeText(copyText).then(() => toast.success(contactT('discordCopied')))}
                                        className="flex size-9 items-center justify-center rounded-full border border-transparent text-muted-foreground transition-colors hover:border-border hover:text-foreground"
                                        aria-label={`${label} ${copyText}`}
                                    >
                                        <Icon className="size-4" />
                                    </button>
                                ) : (
                                    <a
                                        key={label}
                                        href={href}
                                        target={href.startsWith('mailto:') ? undefined : '_blank'}
                                        rel={href.startsWith('mailto:') ? undefined : 'noopener noreferrer'}
                                        className="flex size-9 items-center justify-center rounded-full border border-transparent text-muted-foreground transition-colors hover:border-border hover:text-foreground"
                                        aria-label={label}
                                    >
                                        <Icon className="size-4" strokeWidth={1.5} />
                                    </a>
                                ),
                            )}
                        </div>
                    </div>

                    <div className="grid grid-cols-2 gap-8 sm:grid-cols-3 md:col-span-7">
                        <Column title="Site">
                            {siteLinks.map((link) => (
                                <li key={link.href}>
                                    <FadeLink href={link.href} className={linkClass}>{link.label}</FadeLink>
                                </li>
                            ))}
                        </Column>
                        <Column title="Services">
                            {serviceLinks.map((link) => (
                                <li key={link.href}><ExternalLink {...link} /></li>
                            ))}
                        </Column>
                        <Column title="Legal">
                            <li>
                                <FadeLink href="/terms" variant="document" className={linkClass}>{t('terms')}</FadeLink>
                            </li>
                            <li>
                                <FadeLink href="/license" variant="document" className={linkClass}>{t('license')}</FadeLink>
                            </li>
                        </Column>
                    </div>
                </div>

                {/* bottom bar */}
                <div className="mt-12 flex flex-col gap-4 border-t border-border/60 py-6 sm:flex-row sm:items-center sm:justify-between">
                    <p className="text-xs font-mono text-muted-foreground">&copy; {year} Aki</p>
                    <div className="flex flex-wrap items-center justify-between gap-4 sm:justify-end [&>*:first-child]:justify-start">
                        {/* clock synced to the site's own NTP server */}
                        <NtpClock />
                        <Image
                            src="https://count.getloli.com/@portfolio_Aki?name=portfolio_Aki&theme=3d-num&padding=7&offset=0&align=top&scale=1&pixelated=1&darkmode=auto"
                            alt="Web counter"
                            width={180}
                            height={60}
                            unoptimized
                            loading="lazy"
                            referrerPolicy="no-referrer"
                            className="h-auto w-[72px] opacity-70 grayscale transition duration-500 hover:opacity-100 hover:grayscale-0"
                        />
                    </div>
                </div>
            </div>

            {/* the big wordmark along the bottom edge; it sizes itself to the
                container width (cqw) and is cut off a little by the edge */}
            <div aria-hidden className="pointer-events-none select-none [container-type:inline-size] mx-auto max-w-6xl px-6">
                <p className="-mb-[3.5cqw] mt-6 whitespace-nowrap text-center text-[37cqw] font-bold leading-[0.8] tracking-[-0.05em] bg-gradient-to-b from-foreground/[0.13] from-30% to-foreground/[0.02] bg-clip-text text-transparent">
                    aki.sh
                </p>
            </div>
        </footer>
    );
}
