// (Class names are written out in full: Tailwind only finds literal strings.)
// The four "interests" tiles in the About section. Each tile is a light card
// with its own colour rising from the bottom edge, like the number cards.
import { Code2, Gamepad2, Plane, Server, Sparkles, type LucideIcon } from 'lucide-react';

export type Interest = {
  id: 'aviation' | 'servers' | 'web' | 'ai' | 'games';
  /** rgb of the tile's colour, for the slide's glow */
  rgb: string;
  icon: LucideIcon;
  tint: string;
  glow: string;
  /** background photo (Unsplash, loaded from their CDN) shown under a dark filter */
  photo: string;
  href: string | null;
};

// Unsplash photos (Unsplash License). Swap the id to change a picture.
// aviation: Josue Isai Ramos Figueroa · servers: Tyler · web: Gabriel Heinzer
// ai: Takashi Miyazaki · games: Chuck Fortner (until a Minecraft screenshot)
const unsplash = (id: string) => `https://images.unsplash.com/photo-${id}?w=1200&q=70&auto=format&fit=crop`;

export const interests: Interest[] = [
  { id: 'aviation', photo: unsplash('1520437358207-323b43b50729'), rgb: '14,165,233', icon: Plane, tint: 'text-sky-500', glow: 'bg-[radial-gradient(120%_100%_at_50%_125%,rgba(14,165,233,0.16),transparent_62%)] hover:bg-[radial-gradient(120%_100%_at_50%_115%,rgba(14,165,233,0.26),transparent_66%)]', href: '/radar' },
  { id: 'servers', photo: unsplash('1680992046626-418f7e910589'), rgb: '16,185,129', icon: Server, tint: 'text-emerald-500', glow: 'bg-[radial-gradient(120%_100%_at_50%_125%,rgba(16,185,129,0.16),transparent_62%)] hover:bg-[radial-gradient(120%_100%_at_50%_115%,rgba(16,185,129,0.26),transparent_66%)]', href: '/servers' },
  { id: 'web', photo: unsplash('1627398242454-45a1465c2479'), rgb: '236,72,153', icon: Code2, tint: 'text-pink-500', glow: 'bg-[radial-gradient(120%_100%_at_50%_125%,rgba(236,72,153,0.16),transparent_62%)] hover:bg-[radial-gradient(120%_100%_at_50%_115%,rgba(236,72,153,0.26),transparent_66%)]', href: '/projects' },
  { id: 'ai', photo: unsplash('1618386230353-3631c1365be2'), rgb: '139,92,246', icon: Sparkles, tint: 'text-violet-500', glow: 'bg-[radial-gradient(120%_100%_at_50%_125%,rgba(139,92,246,0.16),transparent_62%)] hover:bg-[radial-gradient(120%_100%_at_50%_115%,rgba(139,92,246,0.26),transparent_66%)]', href: null },
  { id: 'games', photo: unsplash('1616588589676-62b3bd4ff6d2'), rgb: '249,115,22', icon: Gamepad2, tint: 'text-orange-500', glow: 'bg-[radial-gradient(120%_100%_at_50%_125%,rgba(249,115,22,0.16),transparent_62%)] hover:bg-[radial-gradient(120%_100%_at_50%_115%,rgba(249,115,22,0.26),transparent_66%)]', href: null },
];
