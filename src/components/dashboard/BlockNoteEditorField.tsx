import { useEffect, useMemo, useState } from 'react';
import { useCreateBlockNote } from '@blocknote/react';
import { BlockNoteView, lightDefaultTheme, darkDefaultTheme } from '@blocknote/mantine';
import { useTranslations } from '@/hooks/useTranslations';
import { useTheme } from '@/components/providers/ThemeProvider';
import { uploadImage, UploadValidationError } from '@/lib/appwrite/upload';

type BlockNoteEditorFieldProps = {
  initialMarkdown?: string;
  initialContentJson?: unknown;
  onContentChange?: (payload: { contentJson: unknown; contentMd: string }) => void;
};

// BlockNote throws on an empty initialContent array; undefined gives a fresh document
function normalizeBlocks(input: unknown) {
  return Array.isArray(input) && input.length > 0 ? input : undefined;
}

// BlockNote sets its card theme variables inline on its root, so override the theme object to make it sit flush
const articleLightTheme = {
  ...lightDefaultTheme,
  colors: { ...lightDefaultTheme.colors, editor: { ...lightDefaultTheme.colors.editor, background: 'transparent' } },
  borderRadius: 0,
};
const articleDarkTheme = {
  ...darkDefaultTheme,
  colors: { ...darkDefaultTheme.colors, editor: { ...darkDefaultTheme.colors.editor, background: 'transparent' } },
  borderRadius: 0,
};

export default function BlockNoteEditorField({
  initialMarkdown,
  initialContentJson,
  onContentChange,
}: BlockNoteEditorFieldProps) {
  const t = useTranslations('Dashboard.editorForm');
  const { resolvedTheme } = useTheme();
  const initialBlocks = useMemo(() => normalizeBlocks(initialContentJson), [initialContentJson]);
  const [hydratedFromMarkdown, setHydratedFromMarkdown] = useState(false);

  const editor = useCreateBlockNote({
    domAttributes: { editor: { 'aria-label': t('bodyLabel') } },
    initialContent: initialBlocks,
    uploadFile: async (file) => {
      try {
        return await uploadImage(file);
      } catch (error) {
        if (error instanceof UploadValidationError && error.message === 'size') {
          throw new Error(t('uploadSizeError'), { cause: error });
        }
        if (error instanceof UploadValidationError && error.message === 'type') {
          throw new Error(t('uploadTypeError'), { cause: error });
        }
        throw new Error(t('uploadAuthError'), { cause: error });
      }
    },
  });

  useEffect(() => {
    if (initialBlocks) return;
    if (!initialMarkdown?.trim()) return;
    if (hydratedFromMarkdown) return;

    const blocks = editor.tryParseMarkdownToBlocks(initialMarkdown);
    if (blocks.length > 0) {
      editor.replaceBlocks(editor.document, blocks);
      onContentChange?.({ contentJson: editor.document, contentMd: editor.blocksToMarkdownLossy() });
    }
    setHydratedFromMarkdown(true);
  }, [editor, hydratedFromMarkdown, initialBlocks, initialMarkdown, onContentChange]);

  return (
    <div>
      <BlockNoteView
        className="project-editor-blocknote"
        editor={editor}
        onChange={() => {
          onContentChange?.({ contentJson: editor.document, contentMd: editor.blocksToMarkdownLossy() });
        }}
        theme={resolvedTheme === 'dark' ? articleDarkTheme : articleLightTheme}
      />
      <p className="text-[11px] font-mono text-muted-foreground mt-2">
        {t('editorTipPrefix')} <code>/</code> {t('editorTipSuffix')}
      </p>
    </div>
  );
}
