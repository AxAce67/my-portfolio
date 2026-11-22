'use client';

import { TransitionLink } from '@/components/ui/TransitionLink';

interface Props {
    href: string;
    className?: string;
    children: React.ReactNode;
    direction?: 'forward' | 'backward';
    variant?: 'default' | 'document';
    onClick?: () => void;
}

export function FadeLink({ href, className, children, direction = 'forward', variant = 'default', onClick }: Props) {
    return (
        <TransitionLink href={href} className={className} direction={direction} variant={variant} onClick={onClick}>
            {children}
        </TransitionLink>
    );
}
