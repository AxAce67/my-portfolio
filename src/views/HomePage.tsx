'use client';

import { lazy, Suspense, useState } from 'react';
import AboutSection from '@/components/home/AboutSection';
import SkillsSection from '@/components/home/SkillsSection';
import ProjectsSection from '@/components/home/ProjectsSection';
import ActiveProjectsSection from '@/components/home/ActiveProjectsSection';
import BlogSection from '@/components/home/BlogSection';
import MutualLinksSection from '@/components/home/MutualLinksSection';
import SponsorsSection from '@/components/home/SponsorsSection';
import ContentUnavailable from '@/components/projects/ContentUnavailable';
import type { HomeProject, HomeActiveProject, MutualLink } from '@/lib/content/publicContent';
import type { BlogPost } from '@/lib/blog';
import { navigationStateKeys, readSessionValue } from '@/lib/navigationState';
import { useHomeNavigationRestoration } from '@/hooks/useHomeNavigationRestoration';

const ContactSectionLazy = lazy(() => import('@/components/home/ContactSection'));

type Props = {
  initialTime: number;
  projects: HomeProject[] | null;
  activeProjects: HomeActiveProject[] | null;
  avatarUrl: string;
  mutualLinks: MutualLink[] | null;
  projectCount: number | null;
  posts: BlogPost[] | null;
};

// Data is loaded on the server (src/app/[locale]/page.tsx) so the first HTML
// already contains the projects, avatar and links.
export default function HomePage({ initialTime, projects, activeProjects, avatarUrl, mutualLinks, projectCount, posts }: Props) {
  const [returningProjectId] = useState(() => {
    return readSessionValue(navigationStateKeys.returnToProjects) === '1'
      ? readSessionValue(navigationStateKeys.homeFromProjectId)
      : null;
  });

  useHomeNavigationRestoration(returningProjectId, true);

  return (
    <>
      <AboutSection initialTime={initialTime} avatarUrl={avatarUrl} projectCount={projectCount} />
      <SkillsSection />
      {projects ? (
        <ProjectsSection projects={projects} returningProjectId={returningProjectId} />
      ) : <ContentUnavailable id="projects" />}
      {activeProjects ? (
        <ActiveProjectsSection activeProjects={activeProjects} />
      ) : <ContentUnavailable id="timeline" />}
      <BlogSection posts={posts} />
      {mutualLinks ? (
        <MutualLinksSection links={mutualLinks} />
      ) : <ContentUnavailable id="links" />}
      <SponsorsSection />
      <Suspense fallback={null}><ContactSectionLazy /></Suspense>
    </>
  );
}
