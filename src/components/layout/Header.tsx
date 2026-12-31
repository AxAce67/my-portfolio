'use client';

import { lazy, Suspense, useState, useEffect, useLayoutEffect, useRef } from 'react';
import { useTranslations } from '@/hooks/useTranslations';
import { Menu, X } from 'lucide-react';
import { ThemeToggle } from '@/components/ui/ThemeToggle';
import { LanguageToggle } from '@/components/ui/LanguageToggle';
import { isAppLocale, usePathname, useRouter } from '@/i18n/routing';
import { runRouteTransition } from '@/lib/viewTransitions';
import { clearProjectReturnState, navigationStateKeys, writeSessionValue } from '@/lib/navigationState';

// Only the home navigation tracks sections. Article pages can skip the animation library.
const HeaderActivePill = lazy(() => import('./HeaderActivePill'));

const navItems = ['about', 'skills', 'projects', 'timeline', 'blog', 'links', 'contact'] as const;
// sponsors has no nav item; keep Links highlighted while it is on screen
const SECTION_ALIASES: Record<string, string> = { sponsors: 'links' };

const sectionIds: Record<string, string> = {
    about: 'about',
    skills: 'skills',
    technologies: 'skills',
    projects: 'projects',
    timeline: 'timeline',
    blog: 'blog',
    links: 'links',
    contact: 'contact',
};

function revealSection(id: string) {
    document.getElementById(id)?.scrollIntoView({
        behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
        block: 'start',
    });
}

export function Header() {
    const t = useTranslations('Navigation');
    const pathname = usePathname();
    const router = useRouter();
    // "/ja/#projects" used to leave "/ja/" and break home detection
    const normalizedPathname = pathname.replace(/\/+$/, '') || '/';
    const isHomePage = normalizedPathname === '/' || isAppLocale(normalizedPathname.slice(1));
    const menuButton = useRef<HTMLButtonElement>(null);
    const pendingSection = useRef<string | null>(null);
    const [isMenuOpen, setIsMenuOpen] = useState(false);
    const [activeSection, setActiveSection] = useState('');
    const [scrolled, setScrolled] = useState(false);
    const shouldShowSolidHeader = scrolled;

    useEffect(() => {
        setIsMenuOpen(false);
    }, [pathname]);

    useLayoutEffect(() => {
        if (!isMenuOpen) {
            // The previous effect has now unlocked the body and restored its scroll position.
            const id = pendingSection.current;
            pendingSection.current = null;
            if (id) revealSection(id);
            return;
        }

        const toggle = menuButton.current;
        const menu = document.getElementById('mobile-site-menu');
        if (!toggle || !menu) return;
        const items = [toggle, ...menu.querySelectorAll<HTMLButtonElement>('nav button')];
        const background = document.querySelectorAll<HTMLElement>('main:not([inert]), footer:not([inert]), .skip-link:not([inert])');
        background.forEach(el => { el.inert = true; });
        items[1]?.focus({ preventScroll: true });
        const desktop = window.matchMedia('(min-width: 48rem)');
        const closeOnResize = () => { if (desktop.matches) setIsMenuOpen(false); };
        desktop.addEventListener('change', closeOnResize);

        const scrollY = window.scrollY;
        const previousOverflow = document.body.style.overflow;
        const previousBodyPosition = document.body.style.position;
        const previousBodyTop = document.body.style.top;
        const previousBodyWidth = document.body.style.width;
        const previousBodyTouchAction = document.body.style.touchAction;
        const previousHtmlOverflow = document.documentElement.style.overflow;
        const previousHtmlTouchAction = document.documentElement.style.touchAction;

        document.body.style.overflow = 'hidden';
        document.body.style.position = 'fixed';
        document.body.style.top = `-${scrollY}px`;
        document.body.style.width = '100%';
        document.body.style.touchAction = 'pan-y pinch-zoom';
        document.documentElement.style.overflow = 'hidden';
        document.documentElement.style.touchAction = 'pan-y pinch-zoom';
        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape') setIsMenuOpen(false);
            if (event.key !== 'Tab') return;
            event.preventDefault();
            const index = items.findIndex(item => item === document.activeElement);
            const next = (index + (event.shiftKey ? -1 : 1) + items.length) % items.length;
            items[next].focus();
        };
        window.addEventListener('keydown', handleKeyDown);

        return () => {
            desktop.removeEventListener('change', closeOnResize);
            background.forEach(el => { el.inert = false; });
            toggle.focus({ preventScroll: true });
            window.removeEventListener('keydown', handleKeyDown);
            document.body.style.overflow = previousOverflow;
            document.body.style.position = previousBodyPosition;
            document.body.style.top = previousBodyTop;
            document.body.style.width = previousBodyWidth;
            document.body.style.touchAction = previousBodyTouchAction;
            document.documentElement.style.overflow = previousHtmlOverflow;
            document.documentElement.style.touchAction = previousHtmlTouchAction;
            window.scrollTo({ top: scrollY, behavior: 'auto' });
        };
    }, [isMenuOpen]);

    useEffect(() => {
        if (!isHomePage) {
            setActiveSection('');
            const handleScrollOnly = () => setScrolled(window.scrollY > 20);
            window.addEventListener('scroll', handleScrollOnly, { passive: true });
            handleScrollOnly();
            return () => {
                window.removeEventListener('scroll', handleScrollOnly);
            };
        }

        const visibleSections = new Set<string>();

        // same threshold as the floating header, so About lights up as the header changes
        const pickActiveSection = () => {
            if (window.scrollY <= 20) {
                setActiveSection('');
                return;
            }
            if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 50) {
                setActiveSection('contact');
                return;
            }
            let next = '';
            let best = Infinity;
            visibleSections.forEach((id) => {
                const top = document.getElementById(id)?.getBoundingClientRect().top;
                if (top !== undefined && Math.abs(top) < best) {
                    best = Math.abs(top);
                    next = id;
                }
            });
            if (!next) return;
            setActiveSection(SECTION_ALIASES[next] ?? next);
        };

        const handleScroll = () => {
            setScrolled(window.scrollY > 20);
            pickActiveSection();
        };

        const observer = new IntersectionObserver(
            (entries) => {
                entries.forEach((entry) => {
                    const id = (entry.target as HTMLElement).id;
                    if (entry.isIntersecting) visibleSections.add(id);
                    else visibleSections.delete(id);
                });
                pickActiveSection();
            },
            {
                rootMargin: '-20% 0px -55% 0px',
                threshold: [0, 0.2, 0.5, 1],
            }
        );

        // Sections can stream in later. Ignore text changes from the age and stats counters.
        const observeSections = (root: Element) => {
            if (root.matches('section[id]')) observer.observe(root);
            root.querySelectorAll('section[id]').forEach(section => observer.observe(section));
        };
        const mutationObserver = new MutationObserver(records => {
            for (const record of records) {
                record.addedNodes.forEach(node => {
                    if (node instanceof Element) observeSections(node);
                });
            }
        });

        const main = document.getElementById('main-content') ?? document.body;
        mutationObserver.observe(main, { childList: true, subtree: true });
        observeSections(main);

        window.addEventListener('scroll', handleScroll, { passive: true });
        handleScroll();

        return () => {
            window.removeEventListener('scroll', handleScroll);
            observer.disconnect();
            mutationObserver.disconnect();
        };
    }, [isHomePage]);

    const scrollToSection = (sectionId: string) => {
        if (isMenuOpen) {
            pendingSection.current = sectionId;
            setIsMenuOpen(false);
        } else {
            revealSection(sectionId);
        }
    };

    return (
        <>
            <header
                // above the phone menu sheet (z 90) so the × stays tappable
                className={`site-header fixed left-0 right-0 ${isMenuOpen ? 'z-[100]' : 'z-50'} px-3 ${shouldShowSolidHeader ? 'is-scrolled' : ''}`}
            >
                <nav className={`site-header-bar mx-auto ${shouldShowSolidHeader ? 'backdrop-blur-xl backdrop-saturate-150' : ''}`}>
                    <div className="flex h-14 items-center justify-between pl-4 pr-1.5 sm:pl-5 sm:pr-2">
                        <button
                            onClick={() => {
                                if (isHomePage) {
                                    clearProjectReturnState();
                                    window.scrollTo({ top: 0, behavior: 'smooth' });
                                } else {
                                    clearProjectReturnState();
                                    runRouteTransition(() => {
                                        router.push('/');
                                    }, { direction: 'backward' });
                                }
                            }}
                            className="flex items-center hover:opacity-60 transition-opacity"
                            inert={isMenuOpen}
                            aria-label="Aki"
                        >
                            <img src="/favicon.svg" fetchPriority="low" alt="" width={28} height={28} className="w-7 h-7" />
                        </button>

                        <div className="hidden md:flex items-center gap-0.5">
                            {navItems.map((item) =>
                                isHomePage ? (
                                    <button
                                        key={item}
                                        onClick={() => scrollToSection(sectionIds[item])}
                                        className={`relative rounded-full px-3 py-1.5 text-[12px] tracking-wide uppercase transition-colors ${activeSection === sectionIds[item]
                                            ? 'text-foreground'
                                            : 'text-muted-foreground hover:text-foreground'
                                            }`}
                                    >
                                        {t(item)}
                                        {/* Append the highlight so translated text is never an insertBefore anchor. */}
                                        {activeSection === sectionIds[item] && (
                                            <Suspense fallback={null}><HeaderActivePill /></Suspense>
                                        )}
                                    </button>
                                ) : (
                                    <button
                                        key={item}
                                        onClick={() => {
                                            clearProjectReturnState();
                                            writeSessionValue(navigationStateKeys.navTargetSection, sectionIds[item]);
                                            runRouteTransition(() => {
                                                router.push('/');
                                            }, { direction: 'backward' });
                                        }}
                                        className="rounded-full px-3 py-1.5 text-[12px] tracking-wide uppercase transition-colors text-muted-foreground hover:text-foreground hover:bg-muted/60"
                                    >
                                        {t(item)}
                                    </button>
                                )
                            )}
                        </div>

                        <div className="flex items-center gap-0.5 sm:gap-1">
                            <div className="contents" inert={isMenuOpen}>
                                <LanguageToggle />
                                <ThemeToggle />
                            </div>
                            <button
                                ref={menuButton}
                                onClick={() => setIsMenuOpen(!isMenuOpen)}
                                className="md:hidden p-2.5 rounded-lg hover:bg-muted transition-colors"
                                aria-label="Toggle menu"
                                aria-expanded={isMenuOpen}
                                aria-controls="mobile-site-menu"
                            >
                                {isMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
                            </button>
                        </div>
                    </div>
                </nav>
            </header>

            {isMenuOpen ? (
                <div id="mobile-site-menu" className="mobile-nav-sheet md:hidden">
                    <button
                        type="button"
                        className="mobile-nav-sheet__backdrop"
                        tabIndex={-1}
                        aria-label="Close menu"
                        onClick={() => setIsMenuOpen(false)}
                    />
                    <nav
                        className="mobile-nav-sheet__scroll"
                        aria-label="Mobile navigation"
                        onClick={(event) => {
                            if (event.target === event.currentTarget) {
                                setIsMenuOpen(false);
                            }
                        }}
                    >
                        <div className="mobile-nav-sheet__panel">
                            {navItems.map((item) => (
                                <button
                                    key={item}
                                    type="button"
                                    onClick={() => {
                                        if (isHomePage) {
                                            scrollToSection(sectionIds[item]);
                                        } else {
                                            clearProjectReturnState();
                                            writeSessionValue(navigationStateKeys.navTargetSection, sectionIds[item]);
                                            runRouteTransition(() => {
                                                router.push('/');
                                            }, { direction: 'backward' });
                                            setIsMenuOpen(false);
                                        }
                                    }}
                                    className="block w-full rounded-xl px-3 py-3 text-left text-lg font-light tracking-wide text-foreground/90 hover:bg-muted/70 hover:text-foreground transition-colors"
                                >
                                    {t(item)}
                                </button>
                            ))}
                        </div>
                    </nav>
                </div>
            ) : null}
        </>
    );
}
