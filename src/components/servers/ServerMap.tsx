'use client';

import { useMemo } from 'react';
import { WORLD_DOTS } from '@/lib/worldDots';
import { serverCities, type ServerCity, type ServerStatus } from '@/lib/selfHostedServers';

type Entry = { id: string; name: string; city: ServerCity; status: ServerStatus };

type Props = {
  servers: Entry[];
  statusLabels: Record<ServerStatus, string>;
};

// One grid cell = 10 SVG units. Each cell spans 360 / cols degrees.
const CELL = 10;
const DEG = 360 / WORLD_DOTS.cols;
const WIDTH = WORLD_DOTS.cols * CELL;
const HEIGHT = WORLD_DOTS.rows * CELL;

const toXY = (lat: number, lon: number) => ({
  x: ((lon + 180) / DEG) * CELL,
  y: ((WORLD_DOTS.latTop - lat) / DEG) * CELL,
});

// Tokyo and Osaka are 4-12px apart on the map (phone to desktop), so their 24px tap
// targets would overlap: nudge the pins apart a little on screen (px).
const PIN_NUDGE_X: Partial<Record<ServerCity, number>> = { tokyo: 10, osaka: -10 };

// Tokyo and Osaka sit next to each other, so their labels go to opposite sides.
const LABEL_SIDE: Record<ServerCity, 'left' | 'right'> = {
  tokyo: 'right',
  osaka: 'left',
  singapore: 'right',
  stockholm: 'right',
  bishkek: 'right',
  phoenix: 'right',
};

const DOT_CLASS: Record<'up' | 'partial' | 'down', string> = {
  up: 'bg-emerald-500',
  partial: 'bg-amber-500',
  down: 'bg-red-500',
};

const STATUS_DOT: Record<ServerStatus, string> = {
  online: 'bg-emerald-500',
  offline: 'bg-red-500',
  maintenance: 'bg-amber-500',
};

export function ServerMap({ servers, statusLabels }: Props) {
  // land dots, computed once
  const dots = useMemo(() => {
    const out: { x: number; y: number }[] = [];
    WORLD_DOTS.data.forEach((row, r) => {
      const bits = [...row].map((h) => parseInt(h, 16).toString(2).padStart(4, '0')).join('');
      for (let c = 0; c < WORLD_DOTS.cols; c += 1) {
        if (bits[c] === '1') out.push({ x: c * CELL + CELL / 2, y: r * CELL + CELL / 2 });
      }
    });
    return out;
  }, []);

  const cities = useMemo(() => {
    const groups = new Map<ServerCity, Entry[]>();
    for (const server of servers) groups.set(server.city, [...(groups.get(server.city) ?? []), server]);
    return [...groups.entries()].map(([city, list]) => {
      const up = list.filter((s) => s.status === 'online').length;
      const health: 'up' | 'partial' | 'down' = up === list.length ? 'up' : up === 0 ? 'down' : 'partial';
      const { x, y } = toXY(serverCities[city].lat, serverCities[city].lon);
      return { city, list, health, left: (x / WIDTH) * 100, top: (y / HEIGHT) * 100 };
    });
  }, [servers]);

  return (
    <div className="relative">
      <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} className="block h-auto w-full text-foreground" aria-hidden="true">
        {dots.map((d, i) => (
          <circle key={i} cx={d.x} cy={d.y} r={1.9} fill="currentColor" fillOpacity={0.16} />
        ))}
      </svg>

      {cities.map(({ city, list, health, left, top }) => {
        const side = LABEL_SIDE[city];
        return (
          <div
            key={city}
            className="group absolute z-10 -translate-x-1/2 -translate-y-1/2 hover:z-20 focus-within:z-20"
            style={{ left: `calc(${left}% + ${PIN_NUDGE_X[city] ?? 0}px)`, top: `${top}%` }}
          >
            <button
              type="button"
              // 24px to tap; the drawn pin stays 16px (inset-1 below)
              className="relative flex size-6 items-center justify-center rounded-full outline-none"
              aria-label={`${serverCities[city].name}: ${list.map((s) => `${s.name} ${statusLabels[s.status]}`).join(', ')}`}
            >
              {health === 'up' && (
                <span className={`absolute inset-1 rounded-full ${DOT_CLASS[health]} opacity-50 motion-safe:animate-ping [animation-duration:2.4s]`} />
              )}
              <span className={`relative size-2.5 rounded-full ${DOT_CLASS[health]} ring-[3px] ring-card`} />
            </button>

            {/* city · count, always visible */}
            <span
              className={`pointer-events-none absolute top-1/2 hidden -translate-y-1/2 whitespace-nowrap font-mono text-[11px] tracking-wide text-muted-foreground sm:block ${
                side === 'right' ? 'left-full ml-1.5' : 'right-full mr-1.5'
              }`}
            >
              {serverCities[city].name}
              <span className="text-muted-foreground/60"> · {list.length}</span>
            </span>

            {/* the servers there, on hover or keyboard focus */}
            <div className="pointer-events-none absolute bottom-full left-1/2 mb-3 -translate-x-1/2 translate-y-1 opacity-0 transition-all duration-200 group-hover:translate-y-0 group-hover:opacity-100 group-focus-within:translate-y-0 group-focus-within:opacity-100">
              <ul className="space-y-1 whitespace-nowrap rounded-lg border border-border bg-card px-3 py-2 text-[12px] shadow-lg">
                {list.map((s) => (
                  <li key={s.id} className="flex items-center gap-2">
                    <span className={`size-1.5 rounded-full ${STATUS_DOT[s.status]}`} />
                    <span className="text-foreground">{s.name}</span>
                    <span className="font-mono text-[11px] text-muted-foreground">{statusLabels[s.status]}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        );
      })}

      {/* phones: the map is too small for labels, so list the cities below it */}
      <ul className="mt-4 flex flex-wrap gap-x-4 gap-y-2 font-mono text-[11px] text-muted-foreground sm:hidden">
        {cities.map(({ city, list, health }) => (
          <li key={city} className="inline-flex items-center gap-1.5">
            <span className={`size-1.5 rounded-full ${DOT_CLASS[health]}`} />
            {serverCities[city].name}
            <span className="text-muted-foreground/60">· {list.length}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
