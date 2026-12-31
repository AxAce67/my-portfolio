'use client';

import { PublicAnchor } from '@/components/content/PublicEmail';
import { useState, useEffect, useRef, type ComponentType, type ReactNode } from 'react';
import { contactEmail } from '@/lib/contact';
import { useTranslations } from '@/hooks/useTranslations';
import { ArrowUpRight, Mail } from 'lucide-react';
import { Github, Twitter } from '@/components/ui/brandIcons';
import { DiscordIcon } from '@/components/ui/DiscordIcon';
import { FadeLink } from '@/components/ui/FadeLink';
import { useCopyText } from '@/hooks/useCopyText';
import { NtpClock } from '@/components/layout/NtpClock';
import { navigationStateKeys, writeSessionValue } from '@/lib/navigationState';

type IconType = ComponentType<{ className?: string; strokeWidth?: number }>;

const socialLinks: { icon: IconType; href: string; label: string; copyText?: string }[] = [
    { icon: Github, href: 'https://github.com/AxAce67', label: 'GitHub' },
    { icon: Twitter, href: 'https://x.com/real_Aki', label: 'X' },
    { icon: DiscordIcon, href: '', label: 'Discord', copyText: '@xaki67' },
    { icon: Mail, href: `mailto:${contactEmail}`, label: 'Email' },
];

const siteLinks = [
    { label: 'Home', href: '/' },
    { label: 'Projects', href: '/projects' },
    { label: 'Blog', href: '/blog' },
    { label: 'Radar', href: '/radar' },
    { label: 'Servers', href: '/servers' },
];

const serviceLinks = [
    { label: 'Atlas', href: 'https://atlas.aki.sh' },
    { label: 'net.aki.sh', href: 'https://net.aki.sh' },
    { label: 'CraftShelf', href: 'https://shelf.aki.sh' },
    { label: 'dn42', href: 'https://dn42.aki.sh' },
    { label: 'NTP', href: 'https://ntp-jp.aki.sh' },
];

const linkClass = 'group inline-flex items-center gap-1 text-[13px] text-muted-foreground hover:text-foreground transition-colors';

function Column({ title, children, className = '' }: { title: string; children: ReactNode; className?: string }) {
    return (
        <div className={className}>
            <p className="text-[11px] font-mono uppercase tracking-wider text-muted-foreground">{title}</p>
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

// opened from home, the legal pages' back link returns to the footer, not the top
function rememberHomeScroll() {
    if (/^\/[a-z-]+\/?$/.test(window.location.pathname)) {
        writeSessionValue(navigationStateKeys.homeScrollY, String(window.scrollY));
    }
}

export function Footer({ initialYear }: { initialYear: number }) {
    const t = useTranslations('Footer');
    const aboutT = useTranslations('About');
    const heroT = useTranslations('Hero');
    const contactT = useTranslations('Contact');
    const copy = useCopyText();
    const [year, setYear] = useState(initialYear);
    useEffect(() => setYear(new Date().getUTCFullYear()), []);
    // third-party counter: hide it on failure, including before React attached onError
    const counterRef = useRef<HTMLImageElement>(null);
    useEffect(() => {
        const img = counterRef.current;
        if (img && img.complete && img.naturalWidth === 0) img.style.visibility = 'hidden';
    }, []);

    return (
        <footer className="relative mt-20 overflow-hidden border-t border-border/40 bg-card">
            <div className="mx-auto max-w-6xl px-6 pt-10 pb-4 md:pt-14">
                <div className="grid gap-9 md:grid-cols-12 md:gap-10">
                    <div className="contents md:col-span-5 md:flex md:flex-col">
                        <div>
                        <p className="flex items-baseline gap-2">
                            <span className="text-lg font-bold tracking-tight">Aki</span>
                            <span className="inline-flex items-center gap-1 text-[11px] font-mono tracking-wide text-muted-foreground">
                                {/* split so the mono space doesn't open a wide gap */}
                                {aboutT('locationLabel').split(' ').map((part) => (
                                    <span key={part}>{part}</span>
                                ))}
                            </span>
                        </p>
                        <p className="mt-1.5 text-[13px] text-muted-foreground">{heroT('subtitle')}</p>
                        {/* -ml aligns the first glyph with the text edge; the 36px buttons already pad the icons */}
                        <div className="mt-4 flex items-center gap-2 md:mt-0 md:-ml-2.5 md:gap-0.5">
                            {socialLinks.map(({ icon: Icon, href, label, copyText }) =>
                                copyText ? (
                                    <button
                                        key={label}
                                        type="button"
                                        onClick={() => void copy(copyText, contactT('discordCopied'))}
                                        className="flex size-10 items-center justify-center rounded-full border border-border text-muted-foreground transition-colors hover:border-border hover:text-foreground md:size-9 md:border-transparent"
                                        aria-label={`${label} ${copyText}`}
                                    >
                                        <Icon aria-hidden="true" className="size-4" />
                                    </button>
                                ) : (
                                    <PublicAnchor
                                        key={label}
                                        href={href}
                                        target={href.startsWith('mailto:') ? undefined : '_blank'}
                                        rel={href.startsWith('mailto:') ? undefined : 'noopener noreferrer'}
                                        className="flex size-10 items-center justify-center rounded-full border border-border text-muted-foreground transition-colors hover:border-border hover:text-foreground md:size-9 md:border-transparent"
                                        aria-label={label}
                                    >
                                        <Icon className="size-4" strokeWidth={1.5} />
                                    </PublicAnchor>
                                ),
                            )}
                        </div>
                        </div>
                        <div className="flex flex-wrap items-center gap-x-3 max-md:order-last max-md:mt-4 max-md:justify-center max-md:gap-y-4 md:mt-auto md:gap-y-2">
                            <div className="flex max-md:order-1 max-md:basis-full max-md:justify-center"><NtpClock /></div>
                            <span className="text-xs text-muted-foreground/40 max-md:hidden" aria-hidden="true">·</span>
                            <p className="text-xs font-mono text-muted-foreground max-md:order-2">&copy; {year} Aki</p>
                            <p className="flex items-center gap-3 text-xs text-muted-foreground max-md:order-3 sm:hidden">
                                <span className="text-muted-foreground/40" aria-hidden="true">·</span>
                                <FadeLink href="/terms" variant="document" className="hover:text-foreground transition-colors" onClick={rememberHomeScroll}>{t('terms')}</FadeLink>
                                <span className="text-muted-foreground/40" aria-hidden="true">·</span>
                                <FadeLink href="/license" variant="document" className="hover:text-foreground transition-colors" onClick={rememberHomeScroll}>{t('license')}</FadeLink>
                            </p>
                            <span className="h-0 basis-full max-md:order-4 md:hidden" aria-hidden="true" />
                            <img
                                src="https://count.getloli.com/@portfolio_Aki?name=portfolio_Aki&theme=3d-num&padding=7&offset=0&align=top&scale=1&pixelated=1&darkmode=auto"
                                alt="Web counter"
                                width={322}
                                height={64}
                                loading="lazy"
                                referrerPolicy="no-referrer"
                                ref={counterRef}
                                onError={(e) => { e.currentTarget.style.visibility = 'hidden'; }}
                                className="h-4 w-20 overflow-hidden text-[0px] opacity-70 grayscale transition duration-500 hover:opacity-100 hover:grayscale-0 max-md:order-5"
                            />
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
                        <Column title="Legal" className="hidden sm:block">
                            <li>
                                <FadeLink href="/terms" variant="document" className={linkClass} onClick={rememberHomeScroll}>{t('terms')}</FadeLink>
                            </li>
                            <li>
                                <FadeLink href="/license" variant="document" className={linkClass} onClick={rememberHomeScroll}>{t('license')}</FadeLink>
                            </li>
                        </Column>
                    </div>
                </div>

            </div>

            <div aria-hidden className="pointer-events-none select-none [container-type:inline-size] mx-auto max-w-6xl px-6">
                <p className="-mb-[3.5cqw] mt-6 whitespace-nowrap text-center text-[37cqw] font-bold leading-[0.8] tracking-[-0.05em] bg-gradient-to-b from-foreground/[0.13] from-30% to-foreground/[0.02] bg-clip-text text-transparent">
                    aki.sh
                </p>
            </div>
        </footer>
    );
}
