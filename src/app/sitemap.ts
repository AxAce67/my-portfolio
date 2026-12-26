import type { MetadataRoute } from 'next';
import { locales, type AppLocale } from '@/i18n/locales';
import { getProjectSitemapData } from '@/lib/content/publicContent';
import { buildLocaleUrl, getSiteUrl } from '@/lib/seo';

// Without this the sitemap is generated once at build time and never lists
// projects published afterwards.
export const revalidate = 3600;

const staticRoutes = [
  { path: '', priority: 1, changeFrequency: 'weekly' },
  { path: '/projects', priority: 0.85, changeFrequency: 'weekly' },
  { path: '/blog', priority: 0.7, changeFrequency: 'weekly' },
  { path: '/servers', priority: 0.65, changeFrequency: 'weekly' },
  { path: '/radar', priority: 0.55, changeFrequency: 'daily' },
  { path: '/terms', priority: 0.2, changeFrequency: 'yearly' },
  { path: '/license', priority: 0.2, changeFrequency: 'yearly' },
] as const;

function localizedUrl(locale: AppLocale, path: string) {
  return buildLocaleUrl(locale, path);
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const staticEntries = locales.flatMap((locale) =>
    staticRoutes.map((route) => ({
      url: localizedUrl(locale, route.path),
      changeFrequency: route.changeFrequency,
      priority: route.priority,
    })),
  );

  const projects = await getProjectSitemapData();
  const projectEntries = projects.flatMap((project) => {
    const lastModified = project.updated_at ?? undefined;

    return project.locales.map((locale) => ({
      url: localizedUrl(locale, `/projects/${project.id}`),
      lastModified,
      changeFrequency: 'monthly' as const,
      priority: 0.75,
      // the address goes into the XML as it is, so one with a query is left out
      images: project.image?.startsWith('/media/') ? [getSiteUrl() + project.image] : undefined,
    }));
  });

  return [...staticEntries, ...projectEntries];
}
