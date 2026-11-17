// The four "interests" tiles on the home page. `image` is the tile's background
// (null shows the colour gradient instead); replace it with your own photo by
// uploading to the portfolio-assets bucket and pasting the file id here.
export type Interest = {
  id: 'aviation' | 'servers' | 'ai' | 'games';
  image: string | null;
  gradient: string;
  href: string | null;
};

const asset = (id: string) =>
  `https://appwrite.aki.sh/v1/storage/buckets/portfolio-assets/files/${id}/view?project=6a9bd040001ebc6fe4bd`;

export const interests: Interest[] = [
  { id: 'aviation', image: asset('6adf5b70ac8dc7ece5b5'), gradient: 'from-sky-500 to-indigo-600', href: '/radar' },
  { id: 'servers', image: asset('6afb2ab4c0a704d7543b'), gradient: 'from-emerald-500 to-teal-700', href: '/servers' },
  { id: 'ai', image: null, gradient: 'from-violet-500 via-fuchsia-500 to-rose-400', href: null },
  { id: 'games', image: null, gradient: 'from-lime-600 via-emerald-700 to-amber-800', href: null },
];
