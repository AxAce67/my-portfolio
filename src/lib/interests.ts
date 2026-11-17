// The four "interests" tiles on the home page. `image` is the tile's background
// (null shows the colour gradient instead); replace it with your own photo by
// uploading to the portfolio-assets bucket and pasting the file id here.
import { Gamepad2, Plane, Server, Sparkles, type LucideIcon } from 'lucide-react';

export type Interest = {
  id: 'aviation' | 'servers' | 'ai' | 'games';
  image: string | null;
  gradient: string;
  icon: LucideIcon;
  href: string | null;
};

const asset = (id: string) =>
  `https://appwrite.aki.sh/v1/storage/buckets/portfolio-assets/files/${id}/view?project=6a9bd040001ebc6fe4bd`;

export const interests: Interest[] = [
  { id: 'aviation', image: asset('6adf5b70ac8dc7ece5b5'), gradient: 'from-sky-700 via-sky-900 to-slate-950', icon: Plane, href: '/radar' },
  { id: 'servers', image: asset('6afb2ab4c0a704d7543b'), gradient: 'from-emerald-700 via-teal-900 to-slate-950', icon: Server, href: '/servers' },
  { id: 'ai', image: null, gradient: 'from-violet-600 via-indigo-800 to-slate-950', icon: Sparkles, href: null },
  { id: 'games', image: null, gradient: 'from-emerald-600 via-green-800 to-stone-950', icon: Gamepad2, href: null },
];
