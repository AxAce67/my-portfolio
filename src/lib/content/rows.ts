import type { Models } from 'appwrite';
import type { ProjectStatusValue } from '@/lib/projectStatus';

export const PROJECT_KINDS = ['project', 'service'] as const;
export type ProjectKind = (typeof PROJECT_KINDS)[number];

export type ProjectRow = Models.Row & {
  title: string | null;
  description: string | null;
  content_md: string | null;
  content_json: string | null;
  thumbnail_url: string | null;
  is_published: boolean | null;
  status: ProjectStatusValue | null;
  tags: string[] | null;
  kind: ProjectKind | null;
  service_url: string | null;
  translations: string | null;
  content_md_en: string | null;
  content_json_en: string | null;
};

export type ActiveProjectRow = Models.Row & {
  name: string | null;
  stage: number | null;
  display_order: number | null;
  is_published: boolean | null;
};

export type MutualLinkRow = Models.Row & {
  name: string | null;
  url: string | null;
  description: string | null;
  banner_url: string | null;
  display_order: number | null;
};
