import { useCallback, useEffect, useRef, useState } from 'react';
import { KeyboardSensor, PointerSensor, useSensor, useSensors, type DragEndEvent, type DragStartEvent } from '@dnd-kit/core';
import { arrayMove, sortableKeyboardCoordinates } from '@dnd-kit/sortable';
import { toast } from 'sonner';

type OrderedRow = { id: string; display_order: number };

export function useOrderedRows<T extends OrderedRow>(
  fetchRows: () => Promise<T[]>,
  saveOrder: (id: string, index: number) => Promise<void>,
  failureMessage: string,
) {
  const [rows, setRows] = useState<T[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [dragId, setDragId] = useState<string | null>(null);
  const saving = useRef(false);
  const request = useRef(0);
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const load = useCallback(async () => {
    const id = ++request.current;
    setLoading(true);
    try {
      const next = await fetchRows();
      if (id === request.current) {
        setRows(next);
        setFailed(false);
      }
    } catch {
      if (id === request.current) setFailed(true);
    } finally {
      if (id === request.current) setLoading(false);
    }
  }, [fetchRows]);

  useEffect(() => {
    void load();
  }, [load]);

  async function onDragEnd({ active, over }: DragEndEvent) {
    setDragId(null);
    if (!over || active.id === over.id || saving.current) return;
    const from = rows.findIndex(row => row.id === active.id);
    const to = rows.findIndex(row => row.id === over.id);
    if (from < 0 || to < 0) return;

    const reordered = arrayMove(rows, from, to);
    const next = reordered.map((row, index) =>
      row.display_order === index ? row : { ...row, display_order: index });
    setRows(next);
    saving.current = true;
    try {
      // Wait for every write before reading back a partially saved order.
      const results = await Promise.allSettled(reordered.map((row, index) =>
        row.display_order === index ? undefined : saveOrder(row.id, index)));
      if (results.some(result => result.status === 'rejected')) {
        toast.error(failureMessage);
        await load();
      }
    } finally {
      saving.current = false;
    }
  }

  const drag = {
    sensors,
    onDragStart: ({ active }: DragStartEvent) => setDragId(String(active.id)),
    onDragCancel: () => setDragId(null),
    onDragEnd,
  };
  return { rows, setRows, loading, failed, load, drag, activeRow: rows.find(row => row.id === dragId) };
}
