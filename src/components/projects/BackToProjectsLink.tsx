'use client';

import { Link, useRouter } from '@/i18n/routing';
import { useLayoutEffect, useState } from 'react';
import { canUseSharedElementTransitions, isPlainLeftClick, runRouteTransition, runViewTransition, shouldUseMobileRouteTransitions } from '@/lib/viewTransitions';
import { navigationStateKeys, readSessionValue, removeSessionValue, writeSessionValue } from '@/lib/navigationState';

type Props = {
  homeHref: string;
  archiveHref: string;
  className?: string;
  homeLabel: string;
  archiveLabel: string;
};

export default function BackToProjectsLink({ homeHref, archiveHref, className, homeLabel, archiveLabel }: Props) {
  const router = useRouter();
  const [isArchive, setIsArchive] = useState(false);
  useLayoutEffect(() => {
    setIsArchive(readSessionValue(navigationStateKeys.projectsReferrer) === 'archive');
  }, []);
  const targetHref = isArchive ? archiveHref : homeHref;

  return (
    <Link
      href={targetHref}
      prefetch
      className={className}
      onClick={(e: React.MouseEvent<HTMLAnchorElement>) => {
        if (!isPlainLeftClick(e)) {
          return;
        }

        removeSessionValue(navigationStateKeys.projectsReferrer);
        writeSessionValue(navigationStateKeys.returnToProjects, '1');
        if (shouldUseMobileRouteTransitions()) {
          e.preventDefault();
          runRouteTransition(() => {
            // the destination restores its own scroll; Next's scroll-to-top would land after it in production
            router.push(targetHref, { scroll: false });
          }, { direction: 'backward' });
          return;
        }

        if (canUseSharedElementTransitions()) {
          e.preventDefault();
          runViewTransition(() => {
            router.push(targetHref, { scroll: false });
          });
        }
      }}
    >
      {isArchive ? archiveLabel : homeLabel}
    </Link>
  );
}
