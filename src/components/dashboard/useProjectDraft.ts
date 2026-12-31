import { useEffect, useRef, useState } from 'react';
import type { ProjectTranslations } from '@/lib/content/translations';
import type { ProjectKind, ProjectStatus } from '@/lib/content/adminContent';

export type DraftState = {
  title: string;
  description: string;
  content_md: string;
  content_json: unknown;
  // absent in drafts saved before translations existed
  translations?: ProjectTranslations;
  content_md_en?: string;
  content_json_en?: unknown;
  status: ProjectStatus;
  is_published: boolean;
  kind?: ProjectKind;
  service_url?: string;
  tags?: string[];
};

function draftStorageKey(draftKey: string) {
  return `portfolio-admin-draft:${draftKey}`;
}

export function useProjectDraft(
  draftKey: string,
  draft: DraftState,
  thumbnailFile: File | null,
  onDirtyChange?: (dirty: boolean) => void,
) {
  const [dirty, setDirty] = useState(false);
  const [pendingDraft, setPendingDraft] = useState<DraftState | null>(null);
  const isDirtyRef = useRef(false);
  const draftTimer = useRef<number | undefined>(undefined);
  const flushDraft = useRef<(() => void) | null>(null);
  const previousDraft = useRef(draft);

  useEffect(() => {
    const raw = localStorage.getItem(draftStorageKey(draftKey));
    if (raw) {
      try {
        setPendingDraft(JSON.parse(raw));
      } catch {
        localStorage.removeItem(draftStorageKey(draftKey));
      }
    }
  }, [draftKey]);

  useEffect(() => {
    if (previousDraft.current === draft && !thumbnailFile) return;
    previousDraft.current = draft;
    if (pendingDraft) return;
    isDirtyRef.current = true;
    setDirty(true);
    onDirtyChange?.(true);

    flushDraft.current = () => {
      window.clearTimeout(draftTimer.current);
      localStorage.setItem(draftStorageKey(draftKey), JSON.stringify(draft));
      flushDraft.current = null;
    };
    draftTimer.current = window.setTimeout(flushDraft.current, 800);
    return () => window.clearTimeout(draftTimer.current);
  }, [draft, draftKey, thumbnailFile, pendingDraft, onDirtyChange]);

  useEffect(() => {
    function handleBeforeUnload(event: BeforeUnloadEvent) {
      if (!isDirtyRef.current) return;
      event.preventDefault();
      event.returnValue = '';
    }
    const flush = () => flushDraft.current?.();
    window.addEventListener('beforeunload', handleBeforeUnload);
    window.addEventListener('pagehide', flush);
    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
      window.removeEventListener('pagehide', flush);
      flush();
    };
  }, []);

  function discardDraft() {
    localStorage.removeItem(draftStorageKey(draftKey));
    setPendingDraft(null);
  }

  function markSaved() {
    window.clearTimeout(draftTimer.current);
    flushDraft.current = null;
    localStorage.removeItem(draftStorageKey(draftKey));
    isDirtyRef.current = false;
    setDirty(false);
    onDirtyChange?.(false);
  }

  return { dirty, pendingDraft, dismissDraft: () => setPendingDraft(null), discardDraft, markSaved };
}
