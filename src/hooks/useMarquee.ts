import { useEffect, useRef, type DragEvent, type FocusEvent, type MouseEvent, type PointerEvent } from 'react';

const DRAG_THRESHOLD = 5; // px; less than this is still a click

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
  const state = useRef({
    offset: 0,
    hover: false,
    focus: false,
    dragged: false,
    drag: null as null | { x: number; offset: number; id: number },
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
      if (!st.hover && !st.focus && !st.drag) {
        st.offset += (reverse ? speed : -speed) * dt;
        apply();
      }
      raf = requestAnimationFrame(tick);
    };
    const syncAnimation = () => {
      cancelAnimationFrame(raf);
      if (!st.visible || motion.matches || document.hidden) return;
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
      state.current.dragged = false;
      state.current.drag = { x: e.clientX, offset: state.current.offset, id: e.pointerId };
    },
    onPointerMove: (e: PointerEvent) => {
      const st = state.current;
      if (!st.drag || st.drag.id !== e.pointerId) return;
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
    onPointerUp: () => { state.current.drag = null; },
    onPointerCancel: () => { state.current.drag = null; },
    onClickCapture: (e: MouseEvent) => {
      if (!state.current.dragged) return;
      state.current.dragged = false;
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
