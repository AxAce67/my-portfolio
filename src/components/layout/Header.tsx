'use client';

import { useState, useEffect } from 'react';
import { useTranslations } from '@/hooks/useTranslations';
import { Menu, X } from 'lucide-react';
import { motion } from 'framer-motion';
import { ThemeToggle } from '@/components/ui/ThemeToggle';
import { LanguageToggle } from '@/components/ui/LanguageToggle';
import { isAppLocale, usePathname, useRouter } from '@/i18n/routing';
import { runRouteTransition } from '@/lib/viewTransitions';
import { clearProjectReturnState, navigationStateKeys, writeSessionValue } from '@/lib/navigationState';

const navItems = ['about', 'skills', 'projects', 'timeline', 'links', 'contact'] as const;

const sectionIds: Record<string, string> = {
    about: 'about',
    skills: 'skills',
    technologies: 'skills',
    projects: 'projects',
    timeline: 'timeline',
    links: 'links',
    contact: 'contact',
};

export function Header() {
    const t = useTranslations('Navigation');
    const pathname = usePathname();
    const router = useRouter();
    // Strip trailing slashes before checking — a malformed nav target like
    // "/ja/#projects" used to leave the pathname as "/ja/", which silently
    // broke home-page detection until a hard reload.
    const normalizedPathname = pathname.replace(/\/+$/, '') || '/';
    const isHomePage = normalizedPathname === '/' || isAppLocale(normalizedPathname.slice(1));
    const [isMenuOpen, setIsMenuOpen] = useState(false);
    const [activeSection, setActiveSection] = useState('');
    const [scrolled, setScrolled] = useState(false);
    // Every page starts with the flat header and turns into the floating pill once scrolled.
    const shouldShowSolidHeader = scrolled;

    useEffect(() => {
        setIsMenuOpen(false);
    }, [pathname]);

    useEffect(() => {
        if (!isMenuOpen) {
            document.body.style.removeProperty('overflow');
            document.body.style.removeProperty('position');
            document.body.style.removeProperty('top');
            document.body.style.removeProperty('width');
            document.body.style.removeProperty('touch-action');
            document.documentElement.style.removeProperty('overflow');
            document.documentElement.style.removeProperty('touch-action');
            return;
        }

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
        document.body.style.touchAction = 'none';
        document.documentElement.style.overflow = 'hidden';
        document.documentElement.style.touchAction = 'none';
        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape') setIsMenuOpen(false);
        };
        window.addEventListener('keydown', handleKeyDown);

        return () => {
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

        const handleScroll = () => {
            setScrolled(window.scrollY > 20);
            
            if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 50) {
                setActiveSection('contact');
            }
        };

        const visibleSections = new Map<string, number>();

        const observer = new IntersectionObserver(
            (entries) => {
                entries.forEach((entry) => {
                    const id = (entry.target as HTMLElement).id;
                    if (entry.isIntersecting) {
                        visibleSections.set(id, entry.boundingClientRect.top);
                    } else {
                        visibleSections.delete(id);
                    }
                });

                if (window.scrollY < 40) {
                    setActiveSection('');
                    return;
                }

                if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 50) {
                    setActiveSection('contact');
                    return;
                }

                const nextSection = Array.from(visibleSections.entries())
                    .sort((left, right) => Math.abs(left[1]) - Math.abs(right[1]))[0]?.[0] ?? '';
                setActiveSection(nextSection);
            },
            {
                rootMargin: '-20% 0px -55% 0px',
                threshold: [0, 0.2, 0.5, 1],
            }
        );

        const currentSections = new Set<Element>();
        
        const updateObservedSections = () => {
            const sections = Array.from(document.querySelectorAll<HTMLElement>('section[id]'));
            sections.forEach((section) => {
                if (!currentSections.has(section)) {
                    observer.observe(section);
                    currentSections.add(section);
                }
            });
        };

        const mutationObserver = new MutationObserver(() => {
            updateObservedSections();
        });

        mutationObserver.observe(document.body, { childList: true, subtree: true });
        updateObservedSections();

        window.addEventListener('scroll', handleScroll, { passive: true });
        handleScroll();

        return () => {
            window.removeEventListener('scroll', handleScroll);
            observer.disconnect();
            mutationObserver.disconnect();
        };
    }, [isHomePage]);

    const scrollToSection = (sectionId: string) => {
        const element = document.getElementById(sectionId);
        if (element) {
            element.scrollIntoView({ behavior: 'smooth' });
            setIsMenuOpen(false);
        }
    };

    return (
        <>
            <header
                // above the phone menu sheet (z 90) while it is open, so the × stays tappable
                className={`site-header fixed left-0 right-0 ${isMenuOpen ? 'z-[100]' : 'z-50'} px-3 ${shouldShowSolidHeader ? 'is-scrolled' : ''}`}
            >
                <nav className={`site-header-bar mx-auto ${shouldShowSolidHeader ? 'backdrop-blur-xl backdrop-saturate-150' : ''}`}>
                    <div className="flex h-14 items-center justify-between pl-4 pr-1.5 sm:pl-5 sm:pr-2">
                        {/* Logo */}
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
                            aria-label="Aki"
                        >
                            <img src="/favicon.svg" alt="" width={28} height={28} className="w-7 h-7" />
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
                                        {/* the section you are in: a soft pill that slides between items */}
                                        {activeSection === sectionIds[item] && (
                                            <motion.span
                                                layoutId="header-active-pill"
                                                className="absolute inset-0 -z-10 rounded-full bg-foreground/[0.08] ring-1 ring-foreground/[0.06]"
                                                transition={{ type: 'spring', stiffness: 420, damping: 36 }}
                                            />
                                        )}
                                        {t(item)}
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
                            <LanguageToggle />
                            <ThemeToggle />
                            <button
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
