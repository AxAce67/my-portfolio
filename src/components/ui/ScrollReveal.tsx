import { motion, useReducedMotion } from 'framer-motion';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';

type Props = {
    children: ReactNode;
    className?: string;
    delay?: number;
    direction?: 'up' | 'down' | 'left' | 'right' | 'none' | 'scale';
    duration?: number;
    once?: boolean;
};

const directionOffset = {
    up: { y: 32, x: 0, scale: 1 },
    down: { y: -32, x: 0, scale: 1 },
    left: { y: 0, x: -32, scale: 1 },
    right: { y: 0, x: 32, scale: 1 },
    none: { y: 0, x: 0, scale: 1 },
    scale: { y: 0, x: 0, scale: 0.95 },
};

function useLightweightMotion() {
    const [isLightweight, setIsLightweight] = useState(false);

    useEffect(() => {
        const mediaQuery = window.matchMedia('(hover: none) and (pointer: coarse)');
        const update = () => setIsLightweight(mediaQuery.matches);
        update();
        mediaQuery.addEventListener?.('change', update);
        return () => mediaQuery.removeEventListener?.('change', update);
    }, []);

    return isLightweight;
}

// Reveal state shared by ScrollReveal and StaggerContainer.
//  - 'static': as rendered on the server - fully visible. Content that is on
//    screen when the page first appears stays this way, so it paints (and
//    counts for FCP/LCP) without waiting for JavaScript.
//  - 'hidden': set right after mount for content that is still off screen, so
//    the change is never seen; it fades in when scrolled to.
//  - 'shown': revealed.
type RevealMode = 'static' | 'hidden' | 'shown';

function useRevealMode(ref: React.RefObject<HTMLElement | null>, rootMargin: string, once: boolean, disabled: boolean): RevealMode {
    const [mode, setMode] = useState<RevealMode>('static');

    useLayoutEffect(() => {
        const el = ref.current;
        if (!el || disabled) return;
        const r = el.getBoundingClientRect();
        if (r.bottom <= 0 || r.top >= window.innerHeight) setMode('hidden');
    }, [ref, disabled]);

    useEffect(() => {
        const el = ref.current;
        if (!el || disabled || mode !== 'hidden') return;
        const observer = new IntersectionObserver(
            ([entry]) => {
                if (entry.isIntersecting) {
                    setMode('shown');
                    if (once) observer.disconnect();
                } else if (!once) {
                    setMode('hidden');
                }
            },
            { rootMargin },
        );
        observer.observe(el);
        return () => observer.disconnect();
    }, [ref, rootMargin, once, disabled, mode]);

    return mode;
}

export function ScrollReveal({
    children,
    className = '',
    delay = 0,
    direction = 'up',
    duration = 0.6,
    once = true,
}: Props) {
    const offset = directionOffset[direction];
    const prefersReducedMotion = useReducedMotion();
    const useCompactMotion = useLightweightMotion();
    const ref = useRef<HTMLDivElement>(null);
    const mode = useRevealMode(ref, useCompactMotion ? '-24px 0px' : '-60px 0px', once, Boolean(prefersReducedMotion));

    if (prefersReducedMotion) {
        return <div className={className}>{children}</div>;
    }

    const motionOffset = useCompactMotion
        ? { y: offset.y * 0.45, x: offset.x * 0.45, scale: direction === 'scale' ? 0.985 : offset.scale }
        : offset;
    const motionDuration = useCompactMotion ? Math.min(duration, 0.38) : duration;
    const hidden = mode === 'hidden';

    return (
        <motion.div
            ref={ref}
            initial={false}
            animate={hidden
                ? { opacity: 0, y: motionOffset.y, x: motionOffset.x, scale: motionOffset.scale }
                : { opacity: 1, y: 0, x: 0, scale: 1 }
            }
            transition={hidden
                ? { duration: 0 }
                : { duration: motionDuration, delay, ease: [0.25, 0.1, 0.25, 1] }
            }
            className={className}
        >
            {children}
        </motion.div>
    );
}

export function StaggerContainer({
    children,
    className = '',
    staggerDelay = 0.1,
    forceVisible = false,
}: {
    children: ReactNode;
    className?: string;
    staggerDelay?: number;
    forceVisible?: boolean;
}) {
    const prefersReducedMotion = useReducedMotion();
    const useCompactMotion = useLightweightMotion();
    const ref = useRef<HTMLDivElement>(null);
    const mode = useRevealMode(ref, useCompactMotion ? '-24px' : '-80px', true, Boolean(prefersReducedMotion || forceVisible));

    if (prefersReducedMotion || forceVisible) {
        return <div className={className}>{children}</div>;
    }

    return (
        <motion.div
            ref={ref}
            initial={false}
            animate={mode === 'hidden' ? 'hidden' : 'visible'}
            variants={{
                hidden: {},
                visible: {
                    transition: {
                        staggerChildren: useCompactMotion ? Math.min(staggerDelay, 0.05) : staggerDelay,
                    },
                },
            }}
            className={className}
        >
            {children}
        </motion.div>
    );
}

export function StaggerItem({
    children,
    className = '',
    forceVisible = false,
}: {
    children: ReactNode;
    className?: string;
    forceVisible?: boolean;
}) {
    const prefersReducedMotion = useReducedMotion();
    const useCompactMotion = useLightweightMotion();

    if (prefersReducedMotion) {
        return <div className={className}>{children}</div>;
    }

    if (forceVisible) {
        return <div className={className}>{children}</div>;
    }

    return (
        <motion.div
            variants={{
                // hiding happens off screen, so it is instant
                hidden: { opacity: 0, y: useCompactMotion ? 12 : 30, transition: { duration: 0 } },
                visible: {
                    opacity: 1,
                    y: 0,
                    transition: { duration: useCompactMotion ? 0.32 : 0.5, ease: [0.25, 0.1, 0.25, 1] },
                },
            }}
            className={className}
        >
            {children}
        </motion.div>
    );
}
