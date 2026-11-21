'use client';

import { useTheme } from '@/components/providers/ThemeProvider';
import { useEffect, useState, type MouseEvent } from 'react';
import { flushSync } from 'react-dom';
import { Sun, Moon } from 'lucide-react';

export function ThemeToggle() {
    const { resolvedTheme, setTheme } = useTheme();
    const [mounted, setMounted] = useState(false);

    useEffect(() => setMounted(true), []);

    const toggleTheme = (event: MouseEvent<HTMLButtonElement>) => {
        const newTheme = resolvedTheme === 'dark' ? 'light' : 'dark';
        const root = document.documentElement;
        const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

        if (!document.startViewTransition || reduceMotion) {
            setTheme(newTheme);
            return;
        }

        // The new theme grows as a circle from the middle of this button until
        // it reaches the farthest corner (the vt-circle-expand keyframes in
        // globals.css read these three variables).
        const rect = event.currentTarget.getBoundingClientRect();
        const x = rect.left + rect.width / 2;
        const y = rect.top + rect.height / 2;
        const radius = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));
        root.style.setProperty('--vt-x', `${x}px`);
        root.style.setProperty('--vt-y', `${y}px`);
        root.style.setProperty('--vt-r', `${radius}px`);
        root.classList.add('theme-transition');

        const transition = document.startViewTransition(() => {
            // Swap the class here too: the provider does it in an effect, which
            // may run after the browser takes the "new" snapshot.
            root.classList.remove('light', 'dark');
            root.classList.add(newTheme);
            flushSync(() => setTheme(newTheme));
        });
        void transition.finished.finally(() => root.classList.remove('theme-transition'));
    };

    return (
        <button
            onClick={toggleTheme}
            className="inline-flex w-9 h-9 items-center justify-center rounded-lg text-muted-foreground hover:text-foreground transition-colors"
            aria-label="Toggle theme"
            disabled={!mounted}
        >
            {mounted && resolvedTheme === 'dark' ? (
                <Sun className="w-4 h-4" strokeWidth={1.5} />
            ) : (
                <Moon className="w-4 h-4" strokeWidth={1.5} />
            )}
        </button>
    );
}
