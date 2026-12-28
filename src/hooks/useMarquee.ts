import { useEffect, useRef, type DragEvent, type FocusEvent, type MouseEvent, type PointerEvent } from 'react';

const DRAG_THRESHOLD = 5; // px; less than this is still a click
const GLIDE_TIME = 0.4; // seconds; how slowly a flick loses speed
const MAX_GLIDE = 3000; // px per second

type Options = {
  reverse?: boolean;
  speed?: number; // px per second
  copies?: number; // how many times the track repeats its items
};

// Moved from JS, not CSS, so it can pause on hover and be dragged; the offset wraps after one copy of the items.
export function useMarquee({ reverse = false, speed = 45, copies = 2 }: Options = {}) {
  const boxRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const applyRef = useRef<() => void>(() => {});
  const syncRef = useRef<() => void>(() => {});
  const state = useRef({
    offset: 0,
    hover: false,
    focus: false,
    dragged: false,
    drag: null as null | { x: number; offset: number; id: number },
    recent: [] as { x: number; time: number }[], // the last 100 ms of the finger, for the speed on release
    glide: 0, // px per second left from a flick
    caught: false, // this press stopped a glide, so it is not a click
    visible: true,
  });

  useEffect(() => {
    const box = boxRef.current;
    const track = trackRef.current;
    if (!box || !track) return;
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const st = state.current;
    const measure = () => (track.scrollWidth + (parseFloat(getComputedStyle(track).columnGap) || 0)) / copies;
    let span = measure();
    const apply = () => {
      if (span > 0) st.offset = ((st.offset % span) - span) % span; // keep it in (-span, 0]
      track.style.transform = `translate3d(${st.offset}px,0,0)`;
    };
    if (reverse) st.offset = -span / 2;
    apply();

    const resize = new ResizeObserver(() => {
      span = measure();
      apply();
    });
    resize.observe(track);

    let raf = 0;
    let last = 0;
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (st.glide) {
        st.offset += st.glide * dt;
        st.glide *= Math.exp(-dt / GLIDE_TIME);
        if (Math.abs(st.glide) < speed) st.glide = 0;
        apply();
      } else if (motion.matches) {
        return; // with reduced motion only a flick moves the row
      } else if (!st.hover && !st.focus && !st.drag) {
        st.offset += (reverse ? speed : -speed) * dt;
        apply();
      }
      raf = requestAnimationFrame(tick);
    };
    const syncAnimation = () => {
      cancelAnimationFrame(raf);
      if (!st.visible || (motion.matches && !st.glide) || document.hidden) return;
      last = performance.now();
      raf = requestAnimationFrame(tick);
    };
    const io = new IntersectionObserver(([entry]) => {
      st.visible = entry.isIntersecting;
      syncAnimation();
    });
    io.observe(box);
    motion.addEventListener('change', syncAnimation);
    document.addEventListener('visibilitychange', syncAnimation);

    const onWheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
      e.preventDefault();
      st.offset -= e.deltaX;
      apply();
    };
    box.addEventListener('wheel', onWheel, { passive: false });
    applyRef.current = apply;
    syncRef.current = syncAnimation;

    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      resize.disconnect();
      motion.removeEventListener('change', syncAnimation);
      document.removeEventListener('visibilitychange', syncAnimation);
      box.removeEventListener('wheel', onWheel);
    };
  }, [reverse, speed, copies]);

  const boxProps = {
    onPointerEnter: (e: PointerEvent) => {
      if (e.pointerType === 'mouse') state.current.hover = true;
    },
    onPointerLeave: (e: PointerEvent) => {
      state.current.drag = null;
      if (e.pointerType === 'mouse') state.current.hover = false;
    },
    onPointerDown: (e: PointerEvent) => {
      const st = state.current;
      st.dragged = false;
      st.caught = st.glide !== 0;
      st.glide = 0;
      st.recent = [{ x: e.clientX, time: e.timeStamp }];
      st.drag = { x: e.clientX, offset: st.offset, id: e.pointerId };
    },
    onPointerMove: (e: PointerEvent) => {
      const st = state.current;
      if (!st.drag || st.drag.id !== e.pointerId) return;
      st.recent = [...st.recent.filter((p) => e.timeStamp - p.time < 100), { x: e.clientX, time: e.timeStamp }];
      const moved = e.clientX - st.drag.x;
      if (!st.dragged) {
        if (Math.abs(moved) < DRAG_THRESHOLD) return;
        // captured only now: capturing on press would take the click away from links inside
        st.dragged = true;
        e.currentTarget.setPointerCapture(e.pointerId);
      }
      st.offset = st.drag.offset + moved;
      applyRef.current();
    },
    onPointerUp: (e: PointerEvent) => {
      const st = state.current;
      const flicked = st.drag?.id === e.pointerId && st.dragged && e.pointerType !== 'mouse';
      st.drag = null;
      if (!flicked) return;
      // a finger that rested before lifting leaves no recent points, so the row stays where it was put
      const first = st.recent.find((p) => e.timeStamp - p.time < 100);
      const time = first ? (e.timeStamp - first.time) / 1000 : 0;
      if (!first || time <= 0) return;
      st.glide = Math.max(-MAX_GLIDE, Math.min(MAX_GLIDE, (e.clientX - first.x) / time));
      syncRef.current();
    },
    onPointerCancel: () => { state.current.drag = null; },
    onClickCapture: (e: MouseEvent) => {
      if (!state.current.dragged && !state.current.caught) return;
      state.current.dragged = false;
      state.current.caught = false;
      e.preventDefault();
      e.stopPropagation();
    },
    onDragStart: (e: DragEvent) => e.preventDefault(),
    // keyboard: stop and bring the focused item into view
    onFocus: (e: FocusEvent) => {
      const box = boxRef.current;
      const track = trackRef.current;
      if (!box || !track || !e.target.matches(':focus-visible')) return;
      state.current.focus = true;
      box.scrollLeft = 0; // the browser may have scrolled the clipped box itself
      const left = e.target.getBoundingClientRect().left - track.getBoundingClientRect().left;
      state.current.offset = box.clientWidth * 0.15 - left;
      applyRef.current();
    },
    onBlur: () => { state.current.focus = false; },
  };

  return { boxRef, trackRef, boxProps };
}
