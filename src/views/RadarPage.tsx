'use client';

import { useEffect, useState } from 'react';
import { ExternalLink } from 'lucide-react';
import { useTranslations } from '@/hooks/useTranslations';
import { navigationStateKeys, readSessionValue, writeSessionValue } from '@/lib/navigationState';
import { TransitionLink } from '@/components/ui/TransitionLink';

// tar1090 has no default centre configured, so first-time visitors would get
// its built-in fallback (somewhere over New York). Open it over Tokyo Bay
// instead: wide enough to show the Kanto area, without pinpointing the receiver.
const RADAR_URL = 'https://tar1090.aki.sh/tar1090/?lat=35.5&lon=139.8&zoom=8';

export default function RadarPage() {
  const t = useTranslations('Radar');
  const serversT = useTranslations('Servers');
  const [backLabel, setBackLabel] = useState<string | null>(null);

  useEffect(() => {
    const hash = readSessionValue(navigationStateKeys.homeReferrerHash);
    if (hash === 'about') setBackLabel(serversT('backAbout'));
    else if (hash === 'timeline') setBackLabel(serversT('backTimeline'));
  }, [serversT]);

  return (
    <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-20">
      <div className="mb-8">
        <TransitionLink
          href="/"
          direction="backward"
          className="back-link"
          onClick={() => {
            // Only when the reader came from the home page (it saved a scroll
            // position). Opened from a direct link, home starts at the top.
            if (readSessionValue(navigationStateKeys.homeScrollY) !== null) {
              writeSessionValue(navigationStateKeys.returnToProjects, '1');
            }
          }}
        >
          {backLabel ?? serversT('backHome')}
        </TransitionLink>

        <div className="mt-5 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight">{t('heading')}</h1>
            <p className="mt-2 max-w-2xl text-sm text-muted-foreground leading-relaxed">
              {t('description')}
            </p>
          </div>
          <a
            href={RADAR_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1.5 text-[12px] font-mono text-muted-foreground transition-colors hover:text-foreground"
          >
            <span>{t('openExternal')}</span>
            <ExternalLink className="h-3.5 w-3.5" strokeWidth={2} />
          </a>
        </div>
      </div>

      <div className="bento-card bento-card--static overflow-hidden p-0">
        <iframe
          title={t('iframeTitle')}
          src={RADAR_URL}
          className="h-[70vh] min-h-[520px] w-full bg-background sm:min-h-[620px]"
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
          allowFullScreen
        />
      </div>

      <p className="mt-3 text-xs text-muted-foreground">
        {t('fallback')}{' '}
        <a href={RADAR_URL} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4 hover:text-foreground">
          {t('openExternal')}
        </a>
      </p>
    </section>
  );
}
