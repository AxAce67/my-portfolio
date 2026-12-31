'use client';

import { ArrowUpRight } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useTranslations } from '@/hooks/useTranslations';

// corrected against ntp-jp.aki.sh/time; the sample with the shortest round trip gives the best offset
const TIME_URL = 'https://ntp-jp.aki.sh/time';
const SERVER_LABEL = 'ntp-jp.aki.sh';
const SAMPLES = 3;

type Sync = { offsetMs: number; accuracyMs: number };

async function measure(signal: AbortSignal): Promise<Sync | null> {
  let best: Sync | null = null;
  for (let i = 0; i < SAMPLES; i++) {
    const startedAt = performance.now();
    const sentAt = Date.now();
    const response = await fetch(TIME_URL, { cache: 'no-store', signal });
    const serverSeconds = Number(await response.text());
    const roundTrip = performance.now() - startedAt;
    if (!response.ok || !Number.isFinite(serverSeconds)) continue;
    const offsetMs = serverSeconds * 1000 - (sentAt + roundTrip / 2);
    if (!best || roundTrip / 2 < best.accuracyMs) best = { offsetMs, accuracyMs: roundTrip / 2 };
  }
  return best;
}

const clock = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Asia/Tokyo',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hour12: false,
});

export function NtpClock() {
  const t = useTranslations('Footer');
  const [sync, setSync] = useState<Sync | null>(null);
  const [now, setNow] = useState(0);

  const marker = useRef<HTMLSpanElement>(null);
  const [nearFooter, setNearFooter] = useState(false);

  useEffect(() => {
    const el = marker.current;
    if (!el) return;
    const observer = new IntersectionObserver(([entry]) => setNearFooter(entry.isIntersecting), {
      rootMargin: '400px 0px',
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!nearFooter || sync) return;
    const controller = new AbortController();
    measure(AbortSignal.any([controller.signal, AbortSignal.timeout(8000)]))
      .then(result => {
        if (!controller.signal.aborted && result) setSync(result);
      })
      .catch(() => {});
    return () => controller.abort();
  }, [nearFooter, sync]);

  useEffect(() => {
    if (!sync || !nearFooter) return;
    let timeoutId = 0;
    const tick = () => {
      const corrected = Date.now() + sync.offsetMs;
      setNow(corrected);
      timeoutId = window.setTimeout(tick, 1000 - (corrected % 1000));
    };
    tick();
    return () => window.clearTimeout(timeoutId);
  }, [sync, nearFooter]);

  // Keep the observed element mounted when the first time sample arrives.
  if (!sync || !now) return <span ref={marker} className="inline-flex size-px" aria-hidden="true" />;

  const offset = Math.round(-sync.offsetMs);
  const offsetLabel = `${offset >= 0 ? '+' : ''}${offset} ms`;

  return (
    <span ref={marker} className="inline-flex">
      <a
        href={`https://${SERVER_LABEL}`}
        target="_blank"
        rel="noopener noreferrer"
        className="group relative inline-flex items-center gap-2 font-mono text-xs text-muted-foreground transition-colors hover:text-foreground"
      >
        <span className="relative flex size-1.5" aria-hidden="true">
          <span className="absolute inset-0 rounded-full bg-emerald-500 opacity-60 motion-safe:animate-ping" />
          <span className="relative size-1.5 rounded-full bg-emerald-500" />
        </span>
        <span className="tabular-nums text-foreground">{clock.format(now)} JST</span>
        {/* bottom padding bridges the gap so the pointer can reach the bubble */}
        <span className="pointer-events-none absolute bottom-full left-0 z-20 translate-y-1 pb-2 opacity-0 transition-all duration-200 group-hover:pointer-events-auto group-hover:translate-y-0 group-hover:opacity-100 group-focus-visible:translate-y-0 group-focus-visible:opacity-100">
          <span className="flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-border bg-card px-2.5 py-1.5 text-[11px] text-muted-foreground shadow-lg transition-colors hover:border-border-hover hover:text-foreground">
            {t('ntpSynced', { server: SERVER_LABEL })} · {offsetLabel}
            <ArrowUpRight aria-hidden="true" className="size-3" />
          </span>
        </span>
      </a>
    </span>
  );
}
