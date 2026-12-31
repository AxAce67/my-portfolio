'use client';

import type { ReactNode, PointerEvent } from 'react';

type TiltCardProps = {
    children: ReactNode;
    className?: string;
    maxTilt?: number;
    scale?: number;
    perspective?: number;
};

export function TiltCard({
    children,
    className = '',
    maxTilt = 6,
    scale = 1.01,
    perspective = 800,
}: TiltCardProps) {
    const restingTransform = `perspective(${perspective}px) rotateX(0deg) rotateY(0deg) scale3d(1,1,1)`;
    const restingTransition = 'transform 0.4s cubic-bezier(0.03, 0.98, 0.52, 0.99)';

    function handlePointerMove(event: PointerEvent<HTMLDivElement>) {
        if (event.pointerType !== 'mouse' || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
        const card = event.currentTarget;
        const rect = card.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        const rotateX = (1 - 2 * (event.clientY - rect.top) / rect.height) * maxTilt;
        const rotateY = (2 * (event.clientX - rect.left) / rect.width - 1) * maxTilt;
        card.style.transition = 'transform 0.1s ease-out';
        card.style.transform = `perspective(${perspective}px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) scale3d(${scale},${scale},${scale})`;
    }

    function handlePointerLeave(event: PointerEvent<HTMLDivElement>) {
        event.currentTarget.style.transition = restingTransition;
        event.currentTarget.style.transform = restingTransform;
    }

    return (
        <div
            className={className}
            style={{ transform: restingTransform, transition: restingTransition }}
            onPointerMove={handlePointerMove}
            onPointerLeave={handlePointerLeave}
            onPointerCancel={handlePointerLeave}
        >
            {children}
        </div>
    );
}
