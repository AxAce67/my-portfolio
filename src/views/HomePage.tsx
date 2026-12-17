'use client';

import { useState } from 'react';
import HomePageSections from '@/components/home/HomePageSections';
import type { HomeProject, HomeActiveProject, MutualLink } from '@/lib/content/publicContent';
import type { BlogPost } from '@/lib/blog';
import { navigationStateKeys, readSessionValue } from '@/lib/navigationState';
import { useHomeNavigationRestoration } from '@/hooks/useHomeNavigationRestoration';

type Props = {
  projects: HomeProject[] | null;
  activeProjects: HomeActiveProject[] | null;
  avatarUrl: string;
  mutualLinks: MutualLink[] | null;
  projectCount: number | null;
  posts: BlogPost[] | null;
};

// Data is loaded on the server (src/app/[locale]/page.tsx) so the first HTML
// already contains the projects, avatar and links.
export default function HomePage({ projects, activeProjects, avatarUrl, mutualLinks, projectCount, posts }: Props) {
  const [returningProjectId] = useState(() => {
    return readSessionValue(navigationStateKeys.returnToProjects) === '1'
      ? readSessionValue(navigationStateKeys.homeFromProjectId)
      : null;
  });

  useHomeNavigationRestoration(returningProjectId, true);

  return (
    <>
      <HomePageSections
        initialCompletedProjects={projects}
        initialActiveProjects={activeProjects}
        avatarUrl={avatarUrl}
        mutualLinks={mutualLinks}
        projectCount={projectCount}
        posts={posts}
        returningProjectId={returningProjectId}
      />
    </>
  );
}
