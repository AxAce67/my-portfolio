'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { toast } from 'sonner';
import '@blocknote/core/fonts/inter.css';
import '@blocknote/mantine/style.css';
import { useTranslations } from '@/hooks/useTranslations';
import { useLocale } from '@/hooks/useLocale';
import { TransitionLink } from '@/components/ui/TransitionLink';
import ContentUnavailable from '@/components/projects/ContentUnavailable';
import ProjectEditorForm from '@/components/dashboard/ProjectEditorForm';
import { getAdminProjectById, updateProject, type AdminProjectDetail, type ProjectInput } from '@/lib/content/adminContent';

export default function EditProjectPage() {
  const params = useParams<{ id: string }>();
  const id = params?.id;
  const t = useTranslations('Dashboard.editor');
  const tForm = useTranslations('Dashboard.editorForm');
  const tToast = useTranslations('Dashboard.toast');
  const locale = useLocale();
  const router = useRouter();

  const [project, setProject] = useState<AdminProjectDetail | null>(null);
  const [failed, setFailed] = useState(false);
  const [loading, setLoading] = useState(true);
  const [isDirty, setIsDirty] = useState(false);

  useEffect(() => {
    if (!id) return;
    let cancelled = false;
    getAdminProjectById(id).then((data) => {
      if (cancelled) return;
      if (!data) {
        router.replace(`/${locale}/admin/projects`);
        return;
      }
      setProject(data);
      setLoading(false);
    }).catch(() => {
      if (!cancelled) setFailed(true);
    });
    return () => { cancelled = true; };
  }, [id, locale, router]);

  async function handleSubmit(input: ProjectInput) {
    if (!id) return;
    try {
      await updateProject(id, input);
      toast.success(tToast('project_updated'));
    } catch (error) {
      toast.error(tToast('project_update_failed'));
      throw error;
    }
  }

  function handleBackClick(event: React.MouseEvent) {
    if (isDirty && !window.confirm(tForm('unsavedWarning'))) {
      event.preventDefault();
    }
  }

  if (failed) return <ContentUnavailable />;
  if (loading || !project || project.id !== id) {
    return <div className="min-h-screen flex items-center justify-center">Loading…</div>;
  }

  return (
    <section className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pt-20 sm:pt-24 pb-10 sm:pb-20">
      <div className="mb-4 sm:mb-6 flex items-center justify-between gap-3">
        <TransitionLink
          href={`/${locale}/admin/projects`}
          onClick={handleBackClick}
          className="back-link"
          direction="backward"
        >
          {t('backToDashboard')}
        </TransitionLink>
        <span className="text-[11px] font-mono uppercase tracking-wider text-muted-foreground">{t('editTitle')}</span>
      </div>
      <ProjectEditorForm
        key={id}
        draftKey={id ?? 'unknown'}
        submitLabel={t('saveChanges')}
        onSubmit={handleSubmit}
        onDirtyChange={setIsDirty}
        previewHref={`/${locale}/admin/projects/${id}/preview`}
        initialValues={{
          title: project.title,
          description: project.description,
          content_md: project.content_md,
          content_json: project.content_json,
          translations: project.translations,
          content_md_en: project.content_md_en,
          content_json_en: project.content_json_en,
          status: project.status,
          is_published: project.is_published,
          thumbnail_url: project.thumbnail_url,
          kind: project.kind,
          service_url: project.service_url,
          tags: project.tags,
          created_at: project.created_at,
          updated_at: project.updated_at,
        }}
      />
    </section>
  );
}
