import type { Metadata } from 'next';
import { getValidLocale } from '@/i18n/locales';
import { createPageMetadata } from '@/lib/metadata';
import { createProjectsCollectionJsonLd, serializeJsonLd } from '@/lib/structuredData';
import ContentUnavailable from '@/components/projects/ContentUnavailable';
import ProjectsPage from '@/views/ProjectsPage';
import { getProjectsListData } from '@/lib/content/publicContent';

type Props = {
  params: Promise<{ locale: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  return createPageMetadata(getValidLocale(locale), 'projects');
}

export default async function Page({ params }: Props) {
  const { locale } = await params;
  const appLocale = getValidLocale(locale);
  const rows = await getProjectsListData(appLocale).catch((error) => {
    console.error('[projects] Could not load archive', error);
    return null;
  });
  if (!rows) return <ContentUnavailable />;

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(createProjectsCollectionJsonLd(appLocale)) }}
      />
      <ProjectsPage locale={appLocale} rows={rows} />
    </>
  );
}
