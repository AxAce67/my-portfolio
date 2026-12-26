import type { Metadata } from 'next';
import { defaultLocale, locales, type AppLocale } from '@/i18n/locales';
import type { ProjectDetailRecord } from '@/lib/content/publicContent';
import { getMessages } from '@/i18n/messages';
import { DEFAULT_OG_IMAGE_PATH, buildLocaleUrl, getLocaleSeo, getOpenGraphLocale, getSiteUrl } from '@/lib/seo';

type PageKind = 'home' | 'projects' | 'projectDetail' | 'blog' | 'servers' | 'radar' | 'terms' | 'license' | 'admin';

const routePaths: Record<PageKind, string> = {
  home: '/',
  projects: '/projects',
  projectDetail: '/projects',
  blog: '/blog',
  servers: '/servers',
  radar: '/radar',
  terms: '/terms',
  license: '/license',
  admin: '/admin/projects',
};

function getAlternateLanguages(path: string, available: readonly AppLocale[] = locales) {
  const languages = Object.fromEntries(available.map((locale) => [locale, buildLocaleUrl(locale, path)]));
  return {
    ...languages,
    'x-default': buildLocaleUrl(defaultLocale, path),
  };
}

function getRouteCopy(locale: AppLocale, kind: PageKind) {
  const seo = getLocaleSeo(locale);
  const messages = getMessages(locale);

  switch (kind) {
    case 'projects':
      return { title: seo.projectsTitle, description: seo.projectsDescription };
    case 'projectDetail':
      return { title: `Project | ${seo.siteName}`, description: seo.projectsDescription };
    case 'blog':
      return { title: `${messages.Blog.heading} | ${seo.siteName}`, description: messages.Blog.description };
    case 'servers':
      return { title: `${messages.Servers.heading} | ${seo.siteName}`, description: messages.Servers.description };
    case 'radar':
      return { title: `${messages.Radar.heading} | ${seo.siteName}`, description: messages.Radar.description };
    case 'terms':
      return { title: `${messages.Terms.title} | ${seo.siteName}`, description: messages.Terms.description };
    case 'license':
      return { title: `${messages.License.title} | ${seo.siteName}`, description: messages.License.description };
    case 'admin':
      return { title: `Admin | ${seo.siteName}`, description: seo.homeDescription };
    case 'home':
    default:
      return { title: seo.homeTitle, description: seo.homeDescription };
  }
}

export function createPageMetadata(locale: AppLocale, kind: PageKind, path = routePaths[kind]): Metadata {
  const seo = getLocaleSeo(locale);
  const { title, description } = getRouteCopy(locale, kind);
  const canonical = buildLocaleUrl(locale, path);
  const imageUrl = `${getSiteUrl()}${DEFAULT_OG_IMAGE_PATH}`;
  // Published articles get their own metadata. This fallback also covers outages.
  const noindex = kind === 'admin' || kind === 'projectDetail';

  return {
    metadataBase: new URL(getSiteUrl()),
    title,
    description,
    alternates: {
      canonical,
      languages: getAlternateLanguages(path),
    },
    robots: noindex
      ? {
          index: false,
          follow: false,
        }
      : {
          index: true,
          follow: true,
        },
    openGraph: {
      title,
      description,
      url: canonical,
      siteName: seo.siteName,
      locale: getOpenGraphLocale(locale),
      type: kind === 'projectDetail' ? 'article' : 'website',
      images: [
        {
          url: imageUrl,
          width: 1200,
          height: 630,
          alt: seo.siteName,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [imageUrl],
    },
  };
}

function toAbsoluteUrl(url: string | null | undefined) {
  if (!url) return `${getSiteUrl()}${DEFAULT_OG_IMAGE_PATH}`;

  try {
    return new URL(url, getSiteUrl()).toString();
  } catch {
    return `${getSiteUrl()}${DEFAULT_OG_IMAGE_PATH}`;
  }
}

export function createProjectMetadata(locale: AppLocale, project: ProjectDetailRecord, path: string): Metadata {
  const seo = getLocaleSeo(locale);
  const title = project.title?.trim() ? `${project.title.trim()} | ${seo.siteName}` : `Project | ${seo.siteName}`;
  const description = project.description?.trim() || seo.projectsDescription;
  const canonical = buildLocaleUrl(locale, path);
  const imageUrl = toAbsoluteUrl(project.thumbnail_url);
  // A page whose body is in another language would repeat that language's page in search results.
  const searchable = project.search_locales.some((available) => available === locale);

  return {
    metadataBase: new URL(getSiteUrl()),
    title,
    description,
    alternates: {
      canonical,
      languages: getAlternateLanguages(path, project.search_locales),
    },
    robots: {
      index: searchable,
      follow: true,
    },
    keywords: project.tags.length > 0 ? project.tags : undefined,
    openGraph: {
      title,
      description,
      url: canonical,
      siteName: seo.siteName,
      locale: getOpenGraphLocale(locale),
      type: 'article',
      publishedTime: project.created_at ?? undefined,
      modifiedTime: project.updated_at ?? undefined,
      tags: project.tags.length > 0 ? project.tags : undefined,
      images: [
        {
          url: imageUrl,
          alt: project.title?.trim() || seo.siteName,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [imageUrl],
    },
  };
}
