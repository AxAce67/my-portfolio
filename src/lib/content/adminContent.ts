import { ID, Permission, Query, Role, type Models } from 'appwrite';
import { assetIds, referencedImages, saveWithImages } from './assetVisibility';
import { listRows } from '@/lib/appwrite/listRows';
import {
  tablesDB,
  storage,
  DATABASE_ID,
  PROJECTS_TABLE_ID,
  ACTIVE_PROJECTS_TABLE_ID,
  SITE_SETTINGS_TABLE_ID,
  MUTUAL_LINKS_TABLE_ID,
  CONTACT_MESSAGES_TABLE_ID,
  ASSETS_BUCKET_ID,
} from '@/lib/appwrite/client';
import { parseContentJson } from '@/lib/content/publicContent';
import { parseTranslations, type ProjectTranslations } from '@/lib/content/translations';

export type ProjectStatus = 'idea' | 'design' | 'development' | 'running' | 'completed' | 'on_hold';
export type ProjectKind = 'project' | 'service';

type ProjectRow = Models.Row & {
  title: string | null;
  description: string | null;
  content_md: string | null;
  content_json: string | null;
  thumbnail_url: string | null;
  is_published: boolean | null;
  status: ProjectStatus | null;
  tags: string[] | null;
  kind: ProjectKind | null;
  service_url: string | null;
  translations: string | null;
  content_md_en: string | null;
  content_json_en: string | null;
};

type ActiveProjectRow = Models.Row & {
  name: string | null;
  stage: number | null;
  display_order: number | null;
  is_published: boolean | null;
};

export type AdminProjectSummary = {
  id: string;
  title: string;
  status: ProjectStatus;
  is_published: boolean;
  thumbnail_url: string | null;
  kind: ProjectKind;
  tags: string[];
  updated_at: string;
};

export type AdminProjectDetail = {
  id: string;
  title: string;
  description: string;
  content_md: string;
  content_json: unknown;
  translations: ProjectTranslations;
  content_md_en: string;
  content_json_en: unknown;
  status: ProjectStatus;
  is_published: boolean;
  thumbnail_url: string | null;
  kind: ProjectKind;
  service_url: string | null;
  tags: string[];
  created_at: string;
  updated_at: string;
};

export type ProjectInput = {
  title: string;
  description: string;
  content_md: string;
  content_json: unknown;
  translations: ProjectTranslations;
  content_md_en: string;
  content_json_en: unknown;
  status: ProjectStatus;
  is_published: boolean;
  thumbnail_url?: string | null;
  kind: ProjectKind;
  service_url: string | null;
  tags: string[];
};

export type AdminActiveProject = {
  id: string;
  name: string;
  stage: number;
  display_order: number;
  is_published: boolean;
  updated_at: string;
};

export type ActiveProjectInput = {
  name: string;
  stage: number;
  display_order: number;
  is_published: boolean;
};

function toProjectSummary(row: ProjectRow): AdminProjectSummary {
  return {
    id: row.$id,
    title: row.title ?? 'Untitled',
    status: row.status ?? 'idea',
    is_published: row.is_published ?? false,
    thumbnail_url: row.thumbnail_url ?? null,
    kind: row.kind ?? 'project',
    tags: row.tags ?? [],
    updated_at: row.$updatedAt,
  };
}

export async function listAdminProjects(): Promise<AdminProjectSummary[]> {
  const rows = await listRows<ProjectRow>({
    databaseId: DATABASE_ID,
    tableId: PROJECTS_TABLE_ID,
    queries: [
      Query.select(['title', 'status', 'is_published', 'thumbnail_url', 'kind', 'tags']),
      Query.orderDesc('$updatedAt'),
    ],
  });
  return rows.rows.map(toProjectSummary);
}

export async function setProjectPublished(id: string, isPublished: boolean): Promise<void> {
  const tableId = PROJECTS_TABLE_ID;
  const row = await tablesDB.getRow<ProjectRow>({ databaseId: DATABASE_ID, tableId, rowId: id });
  await saveWithImages({ table: tableId, id }, row, row, isPublished, () =>
    tablesDB.updateRow({
      databaseId: DATABASE_ID, tableId, rowId: id,
      data: { is_published: isPublished }, permissions: publicReadPermissions(isPublished),
    }));
}

export async function listAdminTags(): Promise<string[]> {
  const rows = await listRows<ProjectRow>({
    databaseId: DATABASE_ID,
    tableId: PROJECTS_TABLE_ID,
    queries: [Query.select(['tags'])],
  });
  const tags = new Set(rows.rows.flatMap((row) => row.tags ?? []));
  return [...tags].sort((a, b) => a.localeCompare(b));
}

export async function getAdminProjectById(id: string): Promise<AdminProjectDetail | null> {
  try {
    const row = await tablesDB.getRow<ProjectRow>({ databaseId: DATABASE_ID, tableId: PROJECTS_TABLE_ID, rowId: id });
    return {
      id: row.$id,
      title: row.title ?? '',
      description: row.description ?? '',
      content_md: row.content_md ?? '',
      content_json: parseContentJson(row.content_json),
      translations: parseTranslations(row.translations),
      content_md_en: row.content_md_en ?? '',
      content_json_en: parseContentJson(row.content_json_en),
      status: row.status ?? 'idea',
      is_published: row.is_published ?? false,
      thumbnail_url: row.thumbnail_url ?? null,
      kind: row.kind ?? 'project',
      service_url: row.service_url ?? null,
      tags: row.tags ?? [],
      created_at: row.$createdAt,
      updated_at: row.$updatedAt,
    };
  } catch (error) {
    const code = (error as { code?: number })?.code;
    if (code === 404 || code === 400) return null;
    throw error;
  }
}

// drafts must not be readable through the public Appwrite API, only published rows get read("any")
function publicReadPermissions(isPublished: boolean): string[] {
  return isPublished ? [Permission.read(Role.any())] : [];
}

function projectInputToData(input: ProjectInput) {
  return {
    title: input.title,
    description: input.description,
    content_md: input.content_md,
    content_json: JSON.stringify(input.content_json ?? []),
    // An empty body still holds one empty block; saved as no body, the page falls back to Japanese.
    translations: JSON.stringify(input.translations),
    content_md_en: input.content_md_en.trim() ? input.content_md_en : '',
    content_json_en: input.content_md_en.trim() ? JSON.stringify(input.content_json_en ?? []) : '',
    status: input.status,
    is_published: input.is_published,
    kind: input.kind,
    service_url: input.kind === 'service' && input.service_url?.trim() ? input.service_url.trim() : null,
    tags: input.tags,
    ...(input.thumbnail_url !== undefined ? { thumbnail_url: input.thumbnail_url } : {}),
  };
}

// Only thumbnails and uploaded media blocks are eligible for automatic deletion.
// Markdown, inline links and other references still protect these files from cleanup.
function ownedImages(row: ProjectRow) {
  const ids = assetIds(row.thumbnail_url);
  function visit(blocks: unknown) {
    if (!Array.isArray(blocks)) return;
    for (const block of blocks) {
      for (const id of assetIds(block?.props?.url)) ids.add(id);
      visit(block?.children);
    }
  }
  visit(parseContentJson(row.content_json));
  visit(parseContentJson(row.content_json_en));
  return ids;
}

async function saveProject(input: ProjectInput, existing?: ProjectRow) {
  const tableId = PROJECTS_TABLE_ID;
  const rowId = existing?.$id ?? ID.unique();
  const data = projectInputToData(input);
  const options = {
    databaseId: DATABASE_ID, tableId, rowId, data,
    permissions: publicReadPermissions(input.is_published),
  };
  const next = { ...existing, ...data };
  const saved = await saveWithImages({ table: tableId, id: rowId }, existing, next, input.is_published,
    () => existing ? tablesDB.updateRow(options) : tablesDB.createRow(options));
  if (existing) {
    const kept = assetIds(next);
    await removeUnusedAssets([...ownedImages(existing)].filter(id => !kept.has(id)));
  }
  return saved.$id;
}

export function createProject(input: ProjectInput): Promise<string> {
  return saveProject(input);
}

export async function updateProject(id: string, input: ProjectInput): Promise<void> {
  const row = await tablesDB.getRow<ProjectRow>({ databaseId: DATABASE_ID, tableId: PROJECTS_TABLE_ID, rowId: id });
  await saveProject(input, row);
}

// Recheck after saving. A file shared with a draft is still in use.
async function removeUnusedAssets(ids: Iterable<string>) {
  const candidates = new Set(ids);
  if (!candidates.size) return;
  try {
    const { all } = await referencedImages();
    for (const id of all) candidates.delete(id);
    await Promise.all([...candidates].map(fileId => storage.deleteFile({ bucketId: ASSETS_BUCKET_ID, fileId })));
  } catch (error) {
    console.warn('[assets] Cleanup incomplete', error);
  }
}

export async function deleteProject(id: string): Promise<void> {
  const tableId = PROJECTS_TABLE_ID;
  const row = await tablesDB.getRow<ProjectRow>({ databaseId: DATABASE_ID, tableId, rowId: id });
  await saveWithImages({ table: tableId, id }, row, null, false,
    () => tablesDB.deleteRow({ databaseId: DATABASE_ID, tableId, rowId: id }));
  await removeUnusedAssets(ownedImages(row));
}

function toActiveProject(row: ActiveProjectRow): AdminActiveProject {
  return {
    id: row.$id,
    name: row.name ?? '',
    stage: row.stage ?? 0,
    display_order: row.display_order ?? 0,
    is_published: row.is_published ?? false,
    updated_at: row.$updatedAt,
  };
}

export async function listAdminActiveProjects(): Promise<AdminActiveProject[]> {
  const rows = await listRows<ActiveProjectRow>({
    databaseId: DATABASE_ID,
    tableId: ACTIVE_PROJECTS_TABLE_ID,
    queries: [Query.orderAsc('display_order'), Query.orderDesc('$updatedAt')],
  });
  return rows.rows.map(toActiveProject);
}

export async function createActiveProject(input: ActiveProjectInput): Promise<string> {
  const row = await tablesDB.createRow({
    databaseId: DATABASE_ID,
    tableId: ACTIVE_PROJECTS_TABLE_ID,
    rowId: ID.unique(),
    data: input,
    permissions: publicReadPermissions(input.is_published),
  });
  return row.$id;
}

export async function updateActiveProject(id: string, input: ActiveProjectInput): Promise<void> {
  await tablesDB.updateRow({
    databaseId: DATABASE_ID,
    tableId: ACTIVE_PROJECTS_TABLE_ID,
    rowId: id,
    data: input,
    permissions: publicReadPermissions(input.is_published),
  });
}

export async function deleteActiveProject(id: string): Promise<void> {
  await tablesDB.deleteRow({ databaseId: DATABASE_ID, tableId: ACTIVE_PROJECTS_TABLE_ID, rowId: id });
}

export async function getAdminSiteSettings(): Promise<{ avatarUrl: string | null }> {
  const row = await tablesDB.getRow<Models.Row & { avatar_url: string | null }>({
    databaseId: DATABASE_ID,
    tableId: SITE_SETTINGS_TABLE_ID,
    rowId: 'main',
  });
  return { avatarUrl: row.avatar_url || null };
}

export async function updateSiteAvatar(avatarUrl: string): Promise<void> {
  const tableId = SITE_SETTINGS_TABLE_ID;
  const existing = await getAdminSiteSettings();
  await saveWithImages({ table: tableId, id: 'main' }, existing, avatarUrl, true,
    () => tablesDB.updateRow({ databaseId: DATABASE_ID, tableId, rowId: 'main', data: { avatar_url: avatarUrl } }));
  if (existing.avatarUrl !== avatarUrl) await removeUnusedAssets(assetIds(existing));
}

type MutualLinkRow = Models.Row & {
  name: string | null;
  url: string | null;
  description: string | null;
  banner_url: string | null;
  display_order: number | null;
};

export type AdminMutualLink = {
  id: string;
  name: string;
  url: string;
  description: string;
  banner_url: string | null;
  display_order: number;
};

export type MutualLinkInput = {
  name: string;
  url: string;
  description: string;
  banner_url: string | null;
  display_order: number;
};

function toMutualLink(row: MutualLinkRow): AdminMutualLink {
  return {
    id: row.$id,
    name: row.name ?? '',
    url: row.url ?? '',
    description: row.description ?? '',
    banner_url: row.banner_url ?? null,
    display_order: row.display_order ?? 0,
  };
}

export async function listAdminMutualLinks(): Promise<AdminMutualLink[]> {
  const rows = await listRows<MutualLinkRow>({
    databaseId: DATABASE_ID,
    tableId: MUTUAL_LINKS_TABLE_ID,
    queries: [Query.orderAsc('display_order'), Query.orderDesc('$updatedAt')],
  });
  return rows.rows.map(toMutualLink);
}

export async function createMutualLink(input: MutualLinkInput): Promise<string> {
  const tableId = MUTUAL_LINKS_TABLE_ID;
  const id = ID.unique();
  const row = await saveWithImages({ table: tableId, id }, null, input, true,
    () => tablesDB.createRow({ databaseId: DATABASE_ID, tableId, rowId: id, data: input }));
  return row.$id;
}

async function changeMutualLink(id: string, input: MutualLinkInput | null) {
  const tableId = MUTUAL_LINKS_TABLE_ID;
  const options = { databaseId: DATABASE_ID, tableId, rowId: id };
  const row = await tablesDB.getRow<MutualLinkRow>(options);
  await saveWithImages({ table: tableId, id }, row, input, Boolean(input), async () => {
    if (input) await tablesDB.updateRow({ ...options, data: input });
    else await tablesDB.deleteRow(options);
  });
  if (row.banner_url !== input?.banner_url) await removeUnusedAssets(assetIds(row.banner_url));
}

export function updateMutualLink(id: string, input: MutualLinkInput): Promise<void> {
  return changeMutualLink(id, input);
}

export function deleteMutualLink(id: string): Promise<void> {
  return changeMutualLink(id, null);
}

export async function discardUploadedImage(url: string | null): Promise<void> {
  await removeUnusedAssets(assetIds(url));
}

export type ContactMessageStatus = 'new' | 'read' | 'replied';

type ContactMessageRow = Models.Row & {
  name: string | null;
  email: string | null;
  subject: string | null;
  message: string | null;
  status: ContactMessageStatus | null;
  locale: string | null;
};

export type AdminContactMessage = {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  status: ContactMessageStatus;
  locale: string;
  createdAt: string;
};

function toContactMessage(row: ContactMessageRow): AdminContactMessage {
  return {
    id: row.$id,
    name: row.name ?? '',
    email: row.email ?? '',
    subject: row.subject ?? '',
    message: row.message ?? '',
    status: row.status ?? 'new',
    locale: row.locale ?? '',
    createdAt: row.$createdAt,
  };
}

export async function listContactMessages(): Promise<AdminContactMessage[]> {
  const rows = await listRows<ContactMessageRow>({
    databaseId: DATABASE_ID,
    tableId: CONTACT_MESSAGES_TABLE_ID,
    queries: [Query.orderDesc('$createdAt')],
  });
  return rows.rows.map(toContactMessage);
}

export async function setContactMessageStatus(id: string, status: ContactMessageStatus): Promise<void> {
  await tablesDB.updateRow({ databaseId: DATABASE_ID, tableId: CONTACT_MESSAGES_TABLE_ID, rowId: id, data: { status } });
}

export async function deleteContactMessage(id: string): Promise<void> {
  await tablesDB.deleteRow({ databaseId: DATABASE_ID, tableId: CONTACT_MESSAGES_TABLE_ID, rowId: id });
}
