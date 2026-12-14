import localFont from 'next/font/local';

// Geist is Latin only; the unicode-range keeps its narrow CJK punctuation off Japanese text (written out twice: next/font needs literals)

export const geistSans = localFont({
  src: '../../node_modules/@fontsource-variable/geist/files/geist-latin-wght-normal.woff2',
  weight: '100 900',
  style: 'normal',
  display: 'swap',
  preload: false,
  variable: '--font-geist-sans',
  declarations: [{ prop: 'unicode-range', value: 'U+0000-024F, U+1E00-1EFF, U+2000-206F, U+20AC, U+2122, U+2190-22FF, U+FEFF, U+FFFD' }],
  adjustFontFallback: 'Arial',
});

export const geistMono = localFont({
  src: '../../node_modules/@fontsource-variable/geist-mono/files/geist-mono-latin-wght-normal.woff2',
  weight: '100 900',
  style: 'normal',
  display: 'swap',
  preload: false,
  variable: '--font-geist-mono',
  declarations: [{ prop: 'unicode-range', value: 'U+0000-024F, U+1E00-1EFF, U+2000-206F, U+20AC, U+2122, U+2190-22FF, U+FEFF, U+FFFD' }],
  adjustFontFallback: false,
});
