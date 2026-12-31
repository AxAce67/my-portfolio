import { useTranslations } from '@/hooks/useTranslations';
import { useEffect, useRef, useState } from 'react';
import { Github } from '@/components/ui/brandIcons';
import { TiltCard } from '@/components/ui/TiltCard';

type GitHubDaySummary = {
  key: string;
  shortLabel: string;
  commits: number;
};

// drawn at the measured pixel width so the line is not stretched
function MomentumLine({ days }: { days: GitHubDaySummary[] }) {
  const boxRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const el = boxRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const height = 132;
  const top = 22; // room for the value above the highest point
  const bottom = height - 6;
  const inset = width / (days.length * 2); // centre each point over its label column
  const max = Math.max(1, ...days.map((day) => day.commits));
  const points = days.map((day, i) => ({
    x: inset + (i * (width - inset * 2)) / Math.max(1, days.length - 1),
    y: bottom - (day.commits / max) * (bottom - top),
    day,
  }));
  const line = points.map((pt, i) => `${i ? 'L' : 'M'}${pt.x.toFixed(1)},${pt.y.toFixed(1)}`).join(' ');
  const area = `${line} L${points[points.length - 1]?.x.toFixed(1)},${bottom} L${points[0]?.x.toFixed(1)},${bottom} Z`;
  const lastIndex = days.length - 1;

  return (
    <div>
      <div ref={boxRef} className="relative h-[132px] text-foreground" role="img" aria-label={days.map((d) => `${d.shortLabel} ${d.commits}`).join(', ')}>
        {width > 0 && (
          <svg width={width} height={height} className="absolute inset-0 overflow-visible">
            <defs>
              <linearGradient id="momentum-fill" x1="0" x2="0" y1="0" y2="1">
                <stop offset="0" stopColor="currentColor" stopOpacity="0.14" />
                <stop offset="1" stopColor="currentColor" stopOpacity="0" />
              </linearGradient>
            </defs>
            <line x1={points[0].x} x2={points[lastIndex].x} y1={bottom} y2={bottom} stroke="currentColor" strokeOpacity="0.12" strokeDasharray="2 4" />
            <path d={area} fill="url(#momentum-fill)" />
            <path d={line} fill="none" stroke="currentColor" strokeOpacity="0.85" strokeWidth="1.5" strokeLinejoin="round" strokeLinecap="round" />
            {points.map((pt) => (
              <g key={pt.day.key}>
                <circle cx={pt.x} cy={pt.y} r="3.25" strokeWidth="1.5" stroke="currentColor" style={{ fill: 'var(--card)' }} />
                <text x={pt.x} y={pt.y - 10} textAnchor="middle" className="fill-muted-foreground font-mono text-[11px] tabular-nums">
                  {pt.day.commits}
                </text>
              </g>
            ))}
          </svg>
        )}
      </div>
      <div className="mt-2 grid grid-cols-7">
        {days.map((day, i) => (
          <div key={day.key} className="text-center leading-tight">
            <p className={`text-[12px] ${i === lastIndex ? 'font-semibold text-foreground' : 'text-muted-foreground'}`}>{day.shortLabel}</p>
            <p className="text-[10px] font-mono tabular-nums text-muted-foreground/70">{day.key.slice(5).replace('-', '/')}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function MomentumCard({
  days,
  username,
  weeklyLabel,
  streakLabel,
  footer,
}: {
  days: GitHubDaySummary[];
  username: string;
  weeklyLabel: string;
  streakLabel: string;
  footer: string;
}) {
  const t = useTranslations('About');

  return (
    <TiltCard className="bento-card about-card-motion relative overflow-hidden">
      <div className="relative flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Github className="w-4 h-4 text-muted-foreground" strokeWidth={1.5} />
          <span className="text-xs font-mono text-muted-foreground uppercase tracking-wider">{t('momentum.label')}</span>
        </div>
        <a
          href={`https://github.com/${username}`}
          target="_blank"
          rel="noreferrer noopener"
          className="text-[12px] font-mono text-muted-foreground hover:text-foreground hover:border-border-hover px-2 py-1 rounded-md border border-border transition-colors"
        >
          @{username}
        </a>
      </div>

      <div className="relative mt-5 grid gap-6 md:grid-cols-[minmax(0,15rem)_minmax(0,1fr)] md:gap-10">
        <div className="flex flex-col">
          <div className="grid grid-cols-2 gap-6 md:gap-4">
            <div>
              <p className="text-4xl font-bold tracking-tight tabular-nums">{weeklyLabel}</p>
              <p className="mt-1 text-[12px] text-muted-foreground">{t('momentum.weeklyCommits')}</p>
            </div>
            <div>
              <p className="text-4xl font-bold tracking-tight tabular-nums">{streakLabel}</p>
              <p className="mt-1 text-[12px] text-muted-foreground">{t('momentum.streak')}</p>
            </div>
          </div>
          <p className="mt-5 text-[12px] leading-relaxed text-muted-foreground md:mt-auto">{t('momentum.description')}</p>
          <p className="mt-1 text-[11px] font-mono text-muted-foreground/80">{footer}</p>
        </div>

        <MomentumLine days={days} />
      </div>
    </TiltCard>
  );
}
