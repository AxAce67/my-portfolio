import { ID, Permission, Query, Role, type Models } from 'appwrite';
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
  const rows = await tablesDB.listRows<ProjectRow>({
    databaseId: DATABASE_ID,
    tableId: PROJECTS_TABLE_ID,
    queries: [
      Query.select(['title', 'status', 'is_published', 'thumbnail_url', 'kind', 'tags']),
      Query.orderDesc('$updatedAt'),
      Query.limit(100),
    ],
  });
  return rows.rows.map(toProjectSummary);
}

// Flip only the published flag (and with it who may read the row), from the
// dashboard list without opening the editor.
export async function setProjectPublished(id: string, isPublished: boolean): Promise<void> {
  await tablesDB.updateRow({
    databaseId: DATABASE_ID,
    tableId: PROJECTS_TABLE_ID,
    rowId: id,
    data: { is_published: isPublished },
    permissions: publicReadPermissions(isPublished),
  });
}

// Every tag used so far, for suggestions in the editor.
export async function listAdminTags(): Promise<string[]> {
  const rows = await tablesDB.listRows<ProjectRow>({
    databaseId: DATABASE_ID,
    tableId: PROJECTS_TABLE_ID,
    queries: [Query.select(['tags']), Query.limit(100)],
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

// The projects and active_projects tables use row security: the table grants
// read access only to admins, and a row becomes publicly readable only when
// it is published. Unpublished drafts therefore stay hidden from the public
// Appwrite API, not just from the site.
function publicReadPermissions(isPublished: boolean): string[] {
  return isPublished ? [Permission.read(Role.any())] : [];
}

function projectInputToData(input: ProjectInput) {
  return {
    title: input.title,
    description: input.description,
    content_md: input.content_md,
    content_json: JSON.stringify(input.content_json ?? []),
    status: input.status,
    is_published: input.is_published,
    kind: input.kind,
    // Only services link out; an empty field clears the column.
    service_url: input.kind === 'service' && input.service_url?.trim() ? input.service_url.trim() : null,
    tags: input.tags,
    ...(input.thumbnail_url !== undefined ? { thumbnail_url: input.thumbnail_url } : {}),
  };
}

export async function createProject(input: ProjectInput): Promise<string> {
  const row = await tablesDB.createRow({
    databaseId: DATABASE_ID,
    tableId: PROJECTS_TABLE_ID,
    rowId: ID.unique(),
    data: projectInputToData(input),
    permissions: publicReadPermissions(input.is_published),
  });
  return row.$id;
}

export async function updateProject(id: string, input: ProjectInput): Promise<void> {
  let orphanedFileIds: string[] = [];

  try {
    const existing = await tablesDB.getRow<ProjectRow>({ databaseId: DATABASE_ID, tableId: PROJECTS_TABLE_ID, rowId: id });

    const oldFileIds = new Set<string>();
    if (existing.thumbnail_url) {
      const fileId = extractFileIdFromUrl(existing.thumbnail_url);
      if (fileId) oldFileIds.add(fileId);
    }
    collectUploadedFileIds(parseContentJson(existing.content_json), oldFileIds);

    const newFileIds = new Set<string>();
    const resolvedThumbnailUrl = input.thumbnail_url !== undefined ? input.thumbnail_url : existing.thumbnail_url;
    if (resolvedThumbnailUrl) {
      const fileId = extractFileIdFromUrl(resolvedThumbnailUrl);
      if (fileId) newFileIds.add(fileId);
    }
    collectUploadedFileIds(input.content_json, newFileIds);

    // Anything referenced before the edit but not after — a removed inline
    // image, or the thumbnail being replaced — is now an orphan.
    orphanedFileIds = Array.from(oldFileIds).filter((fileId) => !newFileIds.has(fileId));
  } catch {
    // Saving can continue even when the old row cannot be inspected.
  }

  await tablesDB.updateRow({
    databaseId: DATABASE_ID,
    tableId: PROJECTS_TABLE_ID,
    rowId: id,
    data: projectInputToData(input),
    permissions: publicReadPermissions(input.is_published),
  });

  // Delete files only after the row update succeeds. Deleting them first
  // could leave the published row pointing at missing assets when saving
  // fails midway through.
  await Promise.all(
    orphanedFileIds.map((fileId) =>
      storage.deleteFile({ bucketId: ASSETS_BUCKET_ID, fileId }).catch(() => {})
    )
  );
}

function extractFileIdFromUrl(url: string): string | null {
  // Only our own bucket: mutual-link banners may point at other sites.
  const endpoint = process.env.NEXT_PUBLIC_APPWRITE_ENDPOINT?.replace(/\/+$/, '');
  if (endpoint && !url.startsWith(`${endpoint}/`)) return null;
  const match = url.match(new RegExp(`/buckets/${ASSETS_BUCKET_ID}/files/([^/]+)/`));
  return match ? match[1] : null;
}

// Walks BlockNote's block tree (including nested children) collecting every
// uploaded-file URL — covers image/file/video/audio blocks, which all store
// their URL at `props.url`.
function collectUploadedFileIds(node: unknown, ids: Set<string>) {
  if (Array.isArray(node)) {
    node.forEach((item) => collectUploadedFileIds(item, ids));
    return;
  }
  if (!node || typeof node !== 'object') return;

  const block = node as { props?: { url?: unknown }; children?: unknown };
  if (typeof block.props?.url === 'string') {
    const fileId = extractFileIdFromUrl(block.props.url);
    if (fileId) ids.add(fileId);
  }
  if (block.children) collectUploadedFileIds(block.children, ids);
}

async function deleteProjectAssets(row: ProjectRow): Promise<void> {
  const fileIds = new Set<string>();
  if (row.thumbnail_url) {
    const fileId = extractFileIdFromUrl(row.thumbnail_url);
    if (fileId) fileIds.add(fileId);
  }
  collectUploadedFileIds(parseContentJson(row.content_json), fileIds);

  await Promise.all(
    Array.from(fileIds).map((fileId) => storage.deleteFile({ bucketId: ASSETS_BUCKET_ID, fileId }).catch(() => {}))
  );
}

export async function deleteProject(id: string): Promise<void> {
  let row: ProjectRow | null = null;
  try {
    row = await tablesDB.getRow<ProjectRow>({ databaseId: DATABASE_ID, tableId: PROJECTS_TABLE_ID, rowId: id });
  } catch {
    // Still attempt the row deletion when the existing row cannot be read.
  }
  await tablesDB.deleteRow({ databaseId: DATABASE_ID, tableId: PROJECTS_TABLE_ID, rowId: id });
  if (row) await deleteProjectAssets(row);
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
  const rows = await tablesDB.listRows<ActiveProjectRow>({
    databaseId: DATABASE_ID,
    tableId: ACTIVE_PROJECTS_TABLE_ID,
    queries: [Query.orderAsc('display_order'), Query.orderDesc('$updatedAt'), Query.limit(100)],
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
  let oldFileId: string | null = null;
  try {
    const existing = await tablesDB.getRow<Models.Row & { avatar_url: string | null }>({
      databaseId: DATABASE_ID,
      tableId: SITE_SETTINGS_TABLE_ID,
      rowId: 'main',
    });
    if (existing.avatar_url && existing.avatar_url !== avatarUrl) {
      oldFileId = extractFileIdFromUrl(existing.avatar_url);
    }
  } catch {
    // Saving can continue even when the old setting cannot be inspected.
  }

  await tablesDB.updateRow({
    databaseId: DATABASE_ID,
    tableId: SITE_SETTINGS_TABLE_ID,
    rowId: 'main',
    data: { avatar_url: avatarUrl },
  });
  if (oldFileId) {
    await storage.deleteFile({ bucketId: ASSETS_BUCKET_ID, fileId: oldFileId }).catch(() => {});
  }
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
  const rows = await tablesDB.listRows<MutualLinkRow>({
    databaseId: DATABASE_ID,
    tableId: MUTUAL_LINKS_TABLE_ID,
    queries: [Query.orderAsc('display_order'), Query.orderDesc('$updatedAt'), Query.limit(100)],
  });
  return rows.rows.map(toMutualLink);
}

export async function createMutualLink(input: MutualLinkInput): Promise<string> {
  const row = await tablesDB.createRow({
    databaseId: DATABASE_ID,
    tableId: MUTUAL_LINKS_TABLE_ID,
    rowId: ID.unique(),
    data: input,
  });
  return row.$id;
}

export async function updateMutualLink(id: string, input: MutualLinkInput): Promise<void> {
  let oldFileId: string | null = null;
  if (input.banner_url !== undefined) {
    try {
      const existing = await tablesDB.getRow<MutualLinkRow>({ databaseId: DATABASE_ID, tableId: MUTUAL_LINKS_TABLE_ID, rowId: id });
      if (existing.banner_url && existing.banner_url !== input.banner_url) {
        oldFileId = extractFileIdFromUrl(existing.banner_url);
      }
    } catch {
      // Saving can continue even when the old row cannot be inspected.
    }
  }

  await tablesDB.updateRow({
    databaseId: DATABASE_ID,
    tableId: MUTUAL_LINKS_TABLE_ID,
    rowId: id,
    data: input,
  });
  if (oldFileId) {
    await storage.deleteFile({ bucketId: ASSETS_BUCKET_ID, fileId: oldFileId }).catch(() => {});
  }
}

export async function deleteMutualLink(id: string): Promise<void> {
  let fileId: string | null = null;
  try {
    const row = await tablesDB.getRow<MutualLinkRow>({ databaseId: DATABASE_ID, tableId: MUTUAL_LINKS_TABLE_ID, rowId: id });
    if (row.banner_url) {
      fileId = extractFileIdFromUrl(row.banner_url);
    }
  } catch {
    // Still attempt the row deletion when the existing row cannot be read.
  }
  await tablesDB.deleteRow({ databaseId: DATABASE_ID, tableId: MUTUAL_LINKS_TABLE_ID, rowId: id });
  if (fileId) {
    await storage.deleteFile({ bucketId: ASSETS_BUCKET_ID, fileId }).catch(() => {});
  }
}

/**
 * Remove an image that was uploaded for a form the admin then closed without
 * saving (or replaced before saving). Best effort, like the other cleanups.
 */
export async function discardUploadedImage(url: string | null): Promise<void> {
  const fileId = url ? extractFileIdFromUrl(url) : null;
  if (fileId) await storage.deleteFile({ bucketId: ASSETS_BUCKET_ID, fileId }).catch(() => {});
}

// Contact form inbox. Rows are created only by /api/contact with a server key;
// the table grants read, update and delete to label:admin and nothing else.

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
  const rows = await tablesDB.listRows<ContactMessageRow>({
    databaseId: DATABASE_ID,
    tableId: CONTACT_MESSAGES_TABLE_ID,
    queries: [Query.orderDesc('$createdAt'), Query.limit(500)],
  });
  return rows.rows.map(toContactMessage);
}

export async function setContactMessageStatus(id: string, status: ContactMessageStatus): Promise<void> {
  await tablesDB.updateRow({ databaseId: DATABASE_ID, tableId: CONTACT_MESSAGES_TABLE_ID, rowId: id, data: { status } });
}

export async function deleteContactMessage(id: string): Promise<void> {
  await tablesDB.deleteRow({ databaseId: DATABASE_ID, tableId: CONTACT_MESSAGES_TABLE_ID, rowId: id });
}
