import { ImgHTMLAttributes } from 'react';

type ImageProps = ImgHTMLAttributes<HTMLImageElement> & {
  fill?: boolean;
  priority?: boolean;
  fetchPriority?: 'high' | 'low' | 'auto';
  quality?: number;
  unoptimized?: boolean;
};

const WIDTHS = [480, 800, 1200, 1600];

// Image hosts that can resize on request. Thumbnails are stored as Appwrite
// "view" URLs (the original upload, often a 250KB PNG); its "preview" endpoint
// returns the same file resized and as WebP (~15KB at 800px). Unsplash takes a
// width parameter. Anything else is left as is.
function resizedUrl(src: string, width: number, quality: number): string | null {
  try {
    const url = new URL(src);
    if (url.hostname === 'appwrite.aki.sh' && /\/storage\/buckets\/[^/]+\/files\/[^/]+\/(view|preview)$/.test(url.pathname)) {
      url.pathname = url.pathname.replace(/\/view$/, '/preview');
      url.searchParams.set('width', String(width));
      url.searchParams.set('output', 'webp');
      url.searchParams.set('quality', String(quality));
      return url.toString();
    }
    if (url.hostname === 'images.unsplash.com') {
      url.searchParams.set('w', String(width));
      url.searchParams.set('q', String(quality));
      url.searchParams.set('auto', 'format');
      return url.toString();
    }
  } catch {
    // relative or malformed: leave it alone
  }
  return null;
}

export default function Image({ fill, priority, fetchPriority, quality = 78, unoptimized, className = '', style, src, alt, sizes, ...props }: ImageProps) {
  // Translate Next.js 'fill' layout to absolute positioning
  const combinedClassName = fill
    ? `absolute inset-0 w-full h-full object-cover ${className}`
    : className;

  // Responsive variants when the host can resize and the caller says how wide
  // the image is shown (sizes); otherwise the original is used.
  let finalSrc = src;
  let srcSet: string | undefined;
  if (!unoptimized && typeof src === 'string' && sizes) {
    const variants = WIDTHS.map((w) => [w, resizedUrl(src, w, quality)] as const);
    if (variants.every(([, u]) => u)) {
      srcSet = variants.map(([w, u]) => `${u} ${w}w`).join(', ');
      finalSrc = variants[1][1] ?? src; // 800w for browsers that ignore srcset
    }
  }

  return (
    <img
      src={finalSrc}
      srcSet={srcSet}
      sizes={srcSet ? sizes : undefined}
      alt={alt}
      className={combinedClassName}
      loading={priority ? 'eager' : 'lazy'}
      fetchPriority={fetchPriority || (priority ? 'high' : 'auto')}
      style={style}
      {...props}
    />
  );
}
