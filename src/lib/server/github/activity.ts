import type { MomentumResponse } from '@/lib/githubMomentum';

const DAY_MS = 24 * 60 * 60 * 1000;

export function shiftDay(day: string, days: number) {
  return new Date(Date.parse(`${day}T00:00:00Z`) + days * DAY_MS).toISOString().slice(0, 10);
}

// Counts back from today. A day without commits ends the streak, except today, which is not over yet.
// Days before the ones in dailyMap come from loadEarlier, which adds the active days up to the given one.
export async function computeStreak(
  dayKeys: string[],
  dailyMap: Map<string, number>,
  loadEarlier?: (until: string) => Promise<{ activeDays: string[]; from: string }>,
) {
  const active = new Set(dayKeys.filter((day) => (dailyMap.get(day) ?? 0) > 0));
  const today = dayKeys[dayKeys.length - 1];
  let knownFrom = dayKeys[0];
  let day = active.has(today) ? today : shiftDay(today, -1);
  let streak = 0;
  for (;;) {
    if (day < knownFrom) {
      if (!loadEarlier) return streak;
      const earlier = await loadEarlier(day);
      earlier.activeDays.forEach((activeDay) => active.add(activeDay));
      knownFrom = earlier.from;
    }
    if (!active.has(day)) return streak;
    streak += 1;
    day = shiftDay(day, -1);
  }
}

export function toMomentumResponse(
  username: string,
  source: 'graphql' | 'events',
  dayKeys: string[],
  dailyMap: Map<string, number>,
  streakDays: number,
): MomentumResponse {
  const commitsPerDay = dayKeys.map((day) => dailyMap.get(day) ?? 0);
  return {
    ok: true,
    username,
    weeklyCommits: commitsPerDay.reduce((sum, count) => sum + count, 0),
    streakDays,
    daily: dayKeys.map((day, index) => ({ date: day, commits: commitsPerDay[index] })),
    updatedAt: new Date().toISOString(),
    source,
  };
}
