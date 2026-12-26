import { cache } from 'react';
import { Query, type Models } from 'appwrite';
import { listRows } from '@/lib/appwrite/listRows';
import {
  tablesDB,
  DATABASE_ID,
  PROJECTS_TABLE_ID,
  ACTIVE_PROJECTS_TABLE_ID,
  SITE_SETTINGS_TABLE_ID,
  MUTUAL_LINKS_TABLE_ID,
} from '@/lib/appwrite/client';
import type { AppLocale } from '@/i18n/locales';
import {
  localizeBody, localizeText, parseTranslations, searchLocales, type ContentLocale,
} from '@/lib/content/translations';
import { publicBlockImages, publicImageUrl, publicMarkdownImages } from '@/lib/content/publicImages';

type ProjectRow = Models.Row & {
  title: string | null;
  description: string | null;
  content_md: string | null;
  content_json: string | null;
  thumbnail_url: string | null;
  is_published: boolean | null;
  status: string | null;
  tags: string[] | null;
  kind: string | null;
  service_url: string | null;
  translations: string | null;
  content_md_en: string | null;
  content_json_en: string | null;
};

export type ProjectKind = 'project' | 'service';

function toKind(value: string | null | undefined): ProjectKind {
  return value === 'service' ? 'service' : 'project';
}

type ActiveProjectRow = Models.Row & {
  name: string | null;
  stage: number | null;
};

export type ProjectDetailRecord = {
  id: string;
  title: string | null;
  description: string | null;
  content_md: string | null;
  content_json: unknown;
  /** The language the body is written in, which can differ from the page's. */
  content_locale: ContentLocale;
  search_locales: ContentLocale[];
  created_at: string | null;
  updated_at: string | null;
  is_published: boolean | null;
  thumbnail_url: string | null;
  tags: string[];
  kind: ProjectKind;
  status: string | null;
  service_url: string | null;
};

export type ProjectDetailResult =
  | { status: 'ok'; project: ProjectDetailRecord }
  | { status: 'not_found'; project: null }
  | { status: 'unavailable'; project: null };

export type HomeProject = {
  id: string;
  title: string;
  description: string;
  thumbnail_url: string | null;
  created_at: string | null;
  updated_at: string | null;
  tags: string[];
  kind: ProjectKind;
  status: string | null;
};

export type HomeActiveProject = {
  id: string;
  name: string;
  stage: number;
};

export function parseContentJson(raw: string | null): unknown {
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

async function fetchPublishedProjectsWithTags(locale: AppLocale, limit?: number) {
  const rows = await listRows<ProjectRow>({
    databaseId: DATABASE_ID,
    tableId: PROJECTS_TABLE_ID,
    queries: [
      Query.equal('is_published', true),
      // lists skip the article bodies to keep the response small
      Query.select(['title', 'description', 'thumbnail_url', 'tags', 'kind', 'status', 'translations']),
      Query.orderDesc('$updatedAt'),
    ],
    limit,
  });

  const projects: HomeProject[] = rows.rows.map((row) => {
    const text = localizeText({ ...row, translations: parseTranslations(row.translations) }, locale);
    return {
      id: row.$id,
      title: text.title ?? 'Untitled',
      description: text.description ?? '',
      thumbnail_url: row.thumbnail_url ? publicImageUrl(row.thumbnail_url) : null,
      created_at: row.$createdAt ?? null,
      updated_at: row.$updatedAt ?? null,
      tags: row.tags ?? [],
      kind: toKind(row.kind),
      status: row.status ?? null,
    };
  });
  return { projects, total: rows.total };
}

async function fetchPublishedActiveProjects(): Promise<HomeActiveProject[]> {
  const rows = await listRows<ActiveProjectRow>({
    databaseId: DATABASE_ID,
    tableId: ACTIVE_PROJECTS_TABLE_ID,
    queries: [
      Query.equal('is_published', true),
      Query.orderAsc('display_order'),
      Query.orderAsc('$createdAt'),
    ],
  });

  return rows.rows.map((row) => ({
    id: row.$id,
    name: row.name ?? '',
    stage: row.stage ?? 0,
  }));
}

export async function getHomePageData(locale: AppLocale) {
  const [projects, activeProjects] = await Promise.allSettled([
    fetchPublishedProjectsWithTags(locale, 8),
    fetchPublishedActiveProjects(),
  ]);

  if (projects.status === 'rejected') {
    console.error('[publicContent] Failed to load home projects', projects.reason);
  }

  if (activeProjects.status === 'rejected') {
    console.error('[publicContent] Failed to load active projects', activeProjects.reason);
  }

  return {
    projects: projects.status === 'fulfilled' ? projects.value.projects : null,
    projectCount: projects.status === 'fulfilled' ? projects.value.total : null,
    activeProjects: activeProjects.status === 'fulfilled' ? activeProjects.value : null,
  };
}

export async function getProjectsListData(locale: AppLocale) {
  return (await fetchPublishedProjectsWithTags(locale)).projects;
}

/** Every published article with the languages it is offered to search engines in. */
export async function getProjectSitemapData() {
  const { rows } = await listRows<ProjectRow>({
    databaseId: DATABASE_ID,
    tableId: PROJECTS_TABLE_ID,
    queries: [
      Query.equal('is_published', true),
      Query.select(['content_md_en', 'thumbnail_url']),
      Query.orderDesc('$updatedAt'),
    ],
  });
  return rows.map((row) => ({
    id: row.$id,
    updated_at: row.$updatedAt ?? row.$createdAt ?? null,
    locales: searchLocales(row),
    image: row.thumbnail_url ? publicImageUrl(row.thumbnail_url) : null,
  }));
}

async function getCachedProjectDetail(id: string): Promise<ProjectRow | null> {
  try {
    const row = await tablesDB.getRow<ProjectRow>({
      databaseId: DATABASE_ID,
      tableId: PROJECTS_TABLE_ID,
      rowId: id,
    });
    return row.is_published ? row : null;
  } catch (error) {
    const code = (error as { code?: number })?.code;
    if (code === 404 || code === 400) return null;
    throw error;
  }
}

// generateMetadata and the page ask for the same project in one request
export const getProjectById = cache(async (id: string, locale: AppLocale): Promise<ProjectDetailResult> => {
  try {
    const row = await getCachedProjectDetail(id);
    if (!row) {
      return { status: 'not_found', project: null };
    }

    const project: ProjectDetailRecord = {
      id: row.$id,
      ...localizeText({ ...row, translations: parseTranslations(row.translations) }, locale),
      ...localizeBody({
        content_md: publicMarkdownImages(row.content_md),
        content_json: publicBlockImages(parseContentJson(row.content_json)),
        content_md_en: publicMarkdownImages(row.content_md_en),
        content_json_en: publicBlockImages(parseContentJson(row.content_json_en)),
      }, locale),
      search_locales: searchLocales(row),
      created_at: row.$createdAt ?? null,
      updated_at: row.$updatedAt ?? null,
      is_published: row.is_published ?? null,
      thumbnail_url: row.thumbnail_url ? publicImageUrl(row.thumbnail_url) : null,
      tags: row.tags ?? [],
      kind: toKind(row.kind),
      status: row.status ?? null,
      service_url: row.service_url ?? null,
    };

    return { status: 'ok', project };
  } catch (error) {
    console.error('[publicContent] Failed to load project detail', error);
    return { status: 'unavailable', project: null };
  }
});

export const DEFAULT_AVATAR_URL = '/images/profile/akiz-profile.jpg';

export async function getSiteSettings(): Promise<{ avatarUrl: string | null }> {
  try {
    const row = await tablesDB.getRow<Models.Row & { avatar_url: string | null }>({
      databaseId: DATABASE_ID,
      tableId: SITE_SETTINGS_TABLE_ID,
      rowId: 'main',
    });
    return { avatarUrl: row.avatar_url ? publicImageUrl(row.avatar_url) : null };
  } catch (error) {
    console.error('[publicContent] Failed to load site settings', error);
    return { avatarUrl: null };
  }
}

export type MutualLink = {
  id: string;
  name: string;
  url: string;
  description: string;
  banner_url: string | null;
};

type MutualLinkRow = Models.Row & {
  name: string | null;
  url: string | null;
  description: string | null;
  banner_url: string | null;
  display_order: number | null;
};

export async function getMutualLinks(): Promise<MutualLink[] | null> {
  try {
    const rows = await listRows<MutualLinkRow>({
      databaseId: DATABASE_ID,
      tableId: MUTUAL_LINKS_TABLE_ID,
      queries: [Query.orderAsc('display_order'), Query.orderAsc('$createdAt')],
    });
    // rendered as plain <a href>: drop anything but http(s) so javascript:/data: never becomes clickable
    return rows.rows.filter((row) => /^https?:\/\//i.test(row.url ?? '')).map((row) => ({
      id: row.$id,
      name: row.name ?? '',
      url: row.url ?? '',
      description: row.description ?? '',
      banner_url: row.banner_url ?? null,
    }));
  } catch (error) {
    console.error('[publicContent] Failed to load mutual links', error);
    return null;
  }
}
