import { useVisiblePolling } from '@/hooks/useVisiblePolling';
import { useTranslations } from '@/hooks/useTranslations';
import { useLocale } from '@/hooks/useLocale';
import { useCallback, useEffect, useRef, useLayoutEffect, useMemo, useState } from 'react';
import { buildRecentDayKeys, type MomentumResponse } from '@/lib/githubMomentum';

type CachedGitHubMomentum = {
  cachedAt: number;
  payload: MomentumResponse;
};

const GITHUB_MOMENTUM_CACHE_KEY = 'aki:github-momentum:v1';
const REFRESH_MS = 5 * 60 * 1000;
const GITHUB_MOMENTUM_STALE_MS = 24 * 60 * 60 * 1000;

function isValidMomentumPayload(payload: MomentumResponse | null | undefined): payload is MomentumResponse {
  return Boolean(payload?.ok && typeof payload.username === 'string' &&
    Number.isFinite(Date.parse(payload.updatedAt)) && Number.isInteger(payload.weeklyCommits) &&
    Number.isInteger(payload.streakDays) && Array.isArray(payload.daily) && payload.daily.length === 7 &&
    payload.daily.every(day => day && Number.isFinite(Date.parse(day.date + 'T00:00:00Z')) && Number.isInteger(day.commits)));
}

function readCachedMomentum(): CachedGitHubMomentum | null {
  if (typeof window === 'undefined') return null;

  try {
    const cached = JSON.parse(window.localStorage.getItem(GITHUB_MOMENTUM_CACHE_KEY) ?? 'null') as CachedGitHubMomentum | null;
    if (!cached || !Number.isFinite(cached.cachedAt)) return null;
    const age = Date.now() - cached.cachedAt;
    if (age < 0 || age > GITHUB_MOMENTUM_STALE_MS) return null;
    return isValidMomentumPayload(cached.payload) ? cached : null;
  } catch {
    return null;
  }
}

function writeCachedMomentum(payload: MomentumResponse) {
  if (typeof window === 'undefined' || !isValidMomentumPayload(payload)) return;

  try {
    window.localStorage.setItem(
      GITHUB_MOMENTUM_CACHE_KEY,
      JSON.stringify({
        cachedAt: Date.now(),
        payload,
      } satisfies CachedGitHubMomentum),
    );
  } catch {
    // Storage can be unavailable in private mode or quota-constrained browsers.
  }
}

export function useGitHubMomentum(initialTime: number) {
  const t = useTranslations('About');
  const locale = useLocale();
  const fallbackDays = useMemo(
    () => buildRecentDayKeys(new Date(initialTime)).map(date => ({ date, commits: 0 })),
    [initialTime],
  );
  const [momentum, setMomentum] = useState<MomentumResponse | null>(null);
  const [failed, setFailed] = useState(false);

  useLayoutEffect(() => {
    const cached = readCachedMomentum();
    if (cached) setMomentum(cached.payload);
  }, []);

  const request = useRef<AbortController | null>(null);
  useEffect(() => () => request.current?.abort(), []);

  const fetchMomentum = useCallback(async () => {
    // A reload or another tab may have filled the cache since the last poll.
    const cached = readCachedMomentum();
    if (cached && Date.now() - cached.cachedAt < REFRESH_MS &&
        Date.now() - Date.parse(cached.payload.updatedAt) < REFRESH_MS) {
      setMomentum(cached.payload);
      setFailed(false);
      return;
    }
    const controller = new AbortController();
    request.current = controller;
    try {
      const response = await fetch('/api/github/momentum', {
        signal: AbortSignal.any([controller.signal, AbortSignal.timeout(25_000)]),
      });
      const payload = (await response.json()) as MomentumResponse;
      if (!response.ok || !isValidMomentumPayload(payload)) {
        throw new Error('Failed to fetch momentum from server API');
      }
      if (controller.signal.aborted) return;
      writeCachedMomentum(payload);
      setMomentum(payload);
      setFailed(false);
    } catch {
      // Keep the last successful result visible during an outage.
      if (!controller.signal.aborted) setFailed(true);
    }
  }, []);
  useVisiblePolling(fetchMomentum, REFRESH_MS);

  const weekday = new Intl.DateTimeFormat(locale, { weekday: 'short', timeZone: 'UTC' });
  const daySummaries = (momentum?.daily ?? fallbackDays).map(({ date, commits }) => ({
    key: date,
    shortLabel: weekday.format(new Date(`${date}T00:00:00Z`)),
    commits,
  }));
  const placeholder = failed ? '—' : '…';
  const weeklyValueLabel = momentum ? momentum.weeklyCommits.toString() : placeholder;
  const streakValueLabel = momentum ? `${momentum.streakDays}${t('momentum.daySuffix')}` : placeholder;
  const updatedDateLabel = momentum?.updatedAt
    ? new Intl.DateTimeFormat(locale, { month: '2-digit', day: '2-digit' }).format(new Date(momentum.updatedAt))
    : '--';

  return {
    days: daySummaries,
    username: momentum?.username || 'AxAce67',
    weeklyLabel: weeklyValueLabel,
    streakLabel: streakValueLabel,
    footer: failed ? t('momentum.unavailable') : `${t('momentum.updated')}: ${updatedDateLabel} · ${t('momentum.note')}`,
  };
}
