import { SwitchTrack } from '@/components/ui/SwitchTrack';
import { memo } from 'react';
import { GripVertical, Pencil, Trash2 } from 'lucide-react';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import type { AdminActiveProject } from '@/lib/content/adminContent';
import { DANGER_ICON_BUTTON_CLASS, ICON_BUTTON_CLASS, ROW_CLASS } from './adminUi';

const STAGE_COUNT = 5;

export type StageOption = { value: number; label: string; badgeClass: string };

export type RowLabels = { dragHandle: string; published: string; draft: string; edit: string; delete: string };

type ActiveProjectRowContentProps = {
  project: AdminActiveProject;
  stageOptions: readonly StageOption[];
  labels: RowLabels;
  dragHandleProps?: Record<string, unknown>;
  onEdit?: (id: string) => void;
  onDelete?: (id: string) => void;
  onStage?: (id: string, stage: number) => void;
  onTogglePublished?: (id: string) => void;
};

export function ActiveProjectRowContent({ project, stageOptions, labels, dragHandleProps, onEdit, onDelete, onStage, onTogglePublished }: ActiveProjectRowContentProps) {
  const currentStage = Math.max(0, Math.min(STAGE_COUNT - 1, project.stage));
  const lineInsetPercent = 50 / STAGE_COUNT;
  const lineTrackPercent = 100 - lineInsetPercent * 2;
  const progressWidthPercent = lineInsetPercent + (currentStage / (STAGE_COUNT - 1)) * lineTrackPercent;

  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
      <button
        type="button"
        {...dragHandleProps}
        title={labels.dragHandle}
        aria-label={labels.dragHandle}
        className="shrink-0 cursor-grab touch-none border-none bg-transparent p-1.5 text-muted-foreground active:cursor-grabbing"
        style={{ touchAction: 'none' }}
      >
        <GripVertical className="h-4 w-4" />
      </button>
      <button
        type="button"
        onClick={() => onEdit?.(project.id)}
        className="min-w-24 flex-1 truncate text-left text-sm font-medium underline-offset-4 hover:underline"
      >
        {project.name}
      </button>

      <div className="flex w-full flex-wrap items-center justify-between gap-2 sm:w-auto sm:gap-3">
        <span className={`hidden w-14 shrink-0 rounded-sm px-2 py-0.5 text-center font-mono text-[10px] sm:inline-block ${stageOptions[currentStage].badgeClass}`}>
          {stageOptions[currentStage].label}
        </span>

        {/* Each dot sets that stage directly. */}
        <div className="relative w-full sm:w-36 sm:shrink-0">
          <div className="absolute top-1/2 h-[2px] -translate-y-1/2 bg-border" style={{ left: `${lineInsetPercent}%`, right: `${lineInsetPercent}%` }} />
          <div className="absolute left-0 top-1/2 h-[2px] -translate-y-1/2 bg-foreground" style={{ width: `${progressWidthPercent}%` }} />
          <div className="relative flex justify-between">
            {stageOptions.map((stage, i) => (
              <button
                key={stage.value}
                type="button"
                title={stage.label}
                aria-label={stage.label}
                aria-pressed={i === currentStage}
                disabled={!onStage}
                onClick={() => onStage?.(project.id, stage.value)}
                className="flex h-10 w-1/5 sm:h-8 items-center justify-center rounded-full disabled:cursor-default"
              >
                <span
                  className={`flex h-[11px] w-[11px] items-center justify-center rounded-full border-2 transition-transform ${
                    i <= currentStage ? 'border-foreground bg-foreground' : 'border-border bg-background hover:border-foreground/50'
                  } ${onStage ? 'hover:scale-125' : ''}`}
                >
                  {i === currentStage && <span className="h-[4px] w-[4px] rounded-full bg-background" />}
                </span>
              </button>
            ))}
          </div>
        </div>

        <button
          type="button"
          role="switch"
          aria-checked={project.is_published}
          onClick={() => onTogglePublished?.(project.id)}
          className="inline-flex min-h-10 min-w-20 items-center gap-2 whitespace-nowrap text-xs text-muted-foreground"
        >
          <SwitchTrack on={project.is_published} size="sm" />
          {project.is_published ? labels.published : labels.draft}
        </button>

        <div className="flex items-center gap-1.5">
          <button type="button" title={labels.edit} aria-label={labels.edit} className={ICON_BUTTON_CLASS} onClick={() => onEdit?.(project.id)}>
            <Pencil className="h-3.5 w-3.5" />
          </button>
          <button type="button" title={labels.delete} aria-label={labels.delete} className={DANGER_ICON_BUTTON_CLASS} onClick={() => onDelete?.(project.id)}>
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}

type SortableRowProps = Omit<ActiveProjectRowContentProps, 'dragHandleProps'>;

export const SortableActiveProjectRow = memo(function SortableActiveProjectRow(props: SortableRowProps) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: props.project.id });
  return (
    <div ref={setNodeRef} style={{ transform: CSS.Transform.toString(transform), transition }} className={`${ROW_CLASS} ${isDragging ? 'opacity-30' : ''}`}>
      <ActiveProjectRowContent {...props} dragHandleProps={{ ...attributes, ...listeners }} />
    </div>
  );
});
