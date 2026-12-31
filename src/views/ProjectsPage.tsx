import ProjectsListClient from '@/components/projects/ProjectsListClient';
import type { HomeProject } from '@/lib/content/publicContent';
import type { AppLocale } from '@/i18n/locales';

export default function ProjectsPage({ rows, locale }: { rows: HomeProject[]; locale: AppLocale }) {
  // Sort once on the server so browser collation cannot change the first render.
  const counts = new Map<string, number>();
  for (const project of rows) {
    for (const tag of project.tags) counts.set(tag, (counts.get(tag) ?? 0) + 1);
  }
  const collator = new Intl.Collator(locale);
  const tagOptions = [...counts].sort((a, b) => b[1] - a[1] || collator.compare(a[0], b[0]));
  return <ProjectsListClient projects={rows} tagOptions={tagOptions} />;
}
