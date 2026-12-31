import { useEffect } from 'react';

// Never overlap automatic refreshes. Resume only if a refresh was missed while hidden.
export function useVisiblePolling(refresh: () => Promise<void>, intervalMs: number) {
  useEffect(() => {
    let timer: number | undefined;
    let next = 0;
    let pending = false;
    let stopped = false;

    function schedule() {
      window.clearTimeout(timer);
      if (stopped || pending || document.hidden) return;
      const remaining = next - Date.now();
      if (remaining > 0) {
        timer = window.setTimeout(schedule, remaining);
        return;
      }
      pending = true;
      next = Date.now() + intervalMs;
      void refresh().finally(() => {
        pending = false;
        schedule();
      });
    }

    schedule();
    document.addEventListener('visibilitychange', schedule);
    return () => {
      stopped = true;
      window.clearTimeout(timer);
      document.removeEventListener('visibilitychange', schedule);
    };
  }, [refresh, intervalMs]);
}
