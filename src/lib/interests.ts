// (Class names are written out in full: Tailwind only finds literal strings.)
// The four "interests" tiles in the About section. Each tile is a light card
// with its own colour rising from the bottom edge, like the number cards.
import { Gamepad2, Plane, Server, Sparkles, type LucideIcon } from 'lucide-react';

export type Interest = {
  id: 'aviation' | 'servers' | 'ai' | 'games';
  icon: LucideIcon;
  tint: string;
  glow: string;
  href: string | null;
};

export const interests: Interest[] = [
  { id: 'aviation', icon: Plane, tint: 'text-sky-500', glow: 'bg-[radial-gradient(120%_100%_at_50%_125%,rgba(14,165,233,0.16),transparent_62%)] hover:bg-[radial-gradient(120%_100%_at_50%_115%,rgba(14,165,233,0.26),transparent_66%)]', href: '/radar' },
  { id: 'servers', icon: Server, tint: 'text-emerald-500', glow: 'bg-[radial-gradient(120%_100%_at_50%_125%,rgba(16,185,129,0.16),transparent_62%)] hover:bg-[radial-gradient(120%_100%_at_50%_115%,rgba(16,185,129,0.26),transparent_66%)]', href: '/servers' },
  { id: 'ai', icon: Sparkles, tint: 'text-violet-500', glow: 'bg-[radial-gradient(120%_100%_at_50%_125%,rgba(139,92,246,0.16),transparent_62%)] hover:bg-[radial-gradient(120%_100%_at_50%_115%,rgba(139,92,246,0.26),transparent_66%)]', href: null },
  { id: 'games', icon: Gamepad2, tint: 'text-orange-500', glow: 'bg-[radial-gradient(120%_100%_at_50%_125%,rgba(249,115,22,0.16),transparent_62%)] hover:bg-[radial-gradient(120%_100%_at_50%_115%,rgba(249,115,22,0.26),transparent_66%)]', href: null },
];
