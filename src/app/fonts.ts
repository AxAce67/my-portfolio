import localFont from 'next/font/local';

// Geist covers Latin only. The unicode-range keeps it off CJK characters,
// including the few CJK punctuation marks Geist has (a narrow "。" next to
// Japanese letters looks wrong), so those fall through to the device's
// Japanese font. next/font preloads the files and adds a size-matched
// fallback, so swapping in Geist doesn't reflow the page (layout shift).
// (next/font needs literal option values, so the range is written out twice)

export const geistSans = localFont({
  src: '../../node_modules/@fontsource-variable/geist/files/geist-latin-wght-normal.woff2',
  weight: '100 900',
  style: 'normal',
  display: 'swap',
  variable: '--font-geist-sans',
  declarations: [{ prop: 'unicode-range', value: 'U+0000-024F, U+1E00-1EFF, U+2000-206F, U+20AC, U+2122, U+2190-22FF, U+FEFF, U+FFFD' }],
  adjustFontFallback: 'Arial',
});

export const geistMono = localFont({
  src: '../../node_modules/@fontsource-variable/geist-mono/files/geist-mono-latin-wght-normal.woff2',
  weight: '100 900',
  style: 'normal',
  display: 'swap',
  variable: '--font-geist-mono',
  declarations: [{ prop: 'unicode-range', value: 'U+0000-024F, U+1E00-1EFF, U+2000-206F, U+20AC, U+2122, U+2190-22FF, U+FEFF, U+FFFD' }],
  // no metric-matched monospace fallback is offered; mono text is short labels
  adjustFontFallback: false,
});
