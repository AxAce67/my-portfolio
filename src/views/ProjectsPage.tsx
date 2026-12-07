import ProjectsListClient, { type ProjectListItem } from '@/components/projects/ProjectsListClient';
import type { HomeProject } from '@/lib/content/publicContent';

export default function ProjectsPage({ rows }: { rows: HomeProject[] }) {
  const projects: ProjectListItem[] = rows.map((row) => ({
    id: row.id,
    title: row.title,
    description: row.description,
    thumbnailUrl: row.thumbnail_url,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    tags: row.tags,
    kind: row.kind,
    status: row.status,
  }));

  return <ProjectsListClient projects={projects} />;
}
