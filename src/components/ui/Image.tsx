import { ImgHTMLAttributes } from 'react';
import { IMAGE_WIDTHS } from '@/lib/content/publicImages';

type ImageProps = ImgHTMLAttributes<HTMLImageElement> & {
  fill?: boolean;
  priority?: boolean;
  fetchPriority?: 'high' | 'low' | 'auto';
  quality?: number;
  unoptimized?: boolean;
};


// Appwrite "preview" returns a resized WebP (~15KB vs a ~250KB original); Unsplash takes a width
function resizedUrl(src: string, width: number, quality: number): string | null {
  if (src.startsWith('/media/')) return `${src}?w=${width}`;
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
  const combinedClassName = fill
    ? `absolute inset-0 w-full h-full object-cover ${className}`
    : className;

  let finalSrc = src;
  let srcSet: string | undefined;
  if (!unoptimized && typeof src === 'string' && sizes) {
    const variants = IMAGE_WIDTHS.map((w) => [w, resizedUrl(src, w, quality)] as const);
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
