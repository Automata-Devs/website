"use client";

import { useEffect, useRef } from "react";

/**
 * The page's own scrollbar: a slim pill that glides after the page, widens under the pointer, can be dragged,
 * and fades away when the page stands still. On phones it shows while scrolling and can be dragged with a finger.
 * Keyboard and screen readers scroll the page as always, so this stays out of their way.
 */
export function Scrollbar() {
  const track = useRef<HTMLDivElement>(null);
  const thumb = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const bar = track.current!;
    const pill = thumb.current!;
    const root = document.documentElement;
    const still = matchMedia("(prefers-reduced-motion: reduce)");
    let shown = 0; // where the pill is drawn, in px from the top
    let frame = 0;
    let idle = 0;
    let drag: { y: number; top: number } | null = null;

    const size = () => {
      const view = innerHeight;
      const full = root.scrollHeight;
      const height = Math.max(40, (view / full) * view);
      return { view, full, height, room: view - height, scroll: full - view };
    };
    const target = () => {
      const s = size();
      return s.scroll > 0 ? (scrollY / s.scroll) * s.room : 0;
    };
    const draw = () => {
      const s = size();
      bar.hidden = s.scroll <= 1;
      pill.style.height = `${s.height}px`;
      const goal = target();
      // The pill eases after the page; it lands at once when motion is turned down or while dragging.
      shown = still.matches || drag ? goal : shown + (goal - shown) * 0.22;
      if (Math.abs(goal - shown) < 0.3) shown = goal;
      // While it catches up, the pill stretches towards where it is going, and springs back as it lands.
      const gap = goal - shown;
      pill.style.transformOrigin = gap < 0 ? "bottom" : "top";
      pill.style.scale = `1 ${1 + Math.min(Math.abs(gap) / s.height, 0.45)}`;
      pill.style.translate = `0 ${shown}px`;
      frame = shown === goal ? 0 : requestAnimationFrame(draw);
    };
    const wake = () => {
      bar.dataset.awake = "";
      clearTimeout(idle);
      idle = window.setTimeout(() => !drag && delete bar.dataset.awake, 1100);
      if (!frame) frame = requestAnimationFrame(draw);
    };

    const down = (e: PointerEvent) => {
      if (e.button !== 0) return;
      e.preventDefault();
      const s = size();
      if (e.target !== pill) {
        // A click on the track takes the page there, with the pill centred under the pointer.
        const top = Math.min(Math.max(e.clientY - s.height / 2, 0), s.room);
        scrollTo({ top: (top / s.room) * s.scroll, behavior: still.matches ? "instant" : "smooth" });
        return;
      }
      drag = { y: e.clientY, top: target() };
      bar.dataset.drag = "";
      pill.setPointerCapture(e.pointerId);
    };
    const move = (e: PointerEvent) => {
      if (!drag) return;
      const s = size();
      const top = Math.min(Math.max(drag.top + e.clientY - drag.y, 0), s.room);
      scrollTo({ top: (top / s.room) * s.scroll, behavior: "instant" });
    };
    const up = () => {
      drag = null;
      delete bar.dataset.drag;
      wake();
    };

    const grow = new ResizeObserver(wake);
    grow.observe(document.body);
    addEventListener("scroll", wake, { passive: true });
    addEventListener("resize", wake);
    bar.addEventListener("pointerdown", down);
    pill.addEventListener("pointermove", move);
    pill.addEventListener("pointerup", up);
    pill.addEventListener("pointercancel", up);
    root.dataset.scrollbar = "";
    shown = target();
    draw();
    return () => {
      delete root.dataset.scrollbar;
      grow.disconnect();
      removeEventListener("scroll", wake);
      removeEventListener("resize", wake);
      bar.removeEventListener("pointerdown", down);
      cancelAnimationFrame(frame);
      clearTimeout(idle);
    };
  }, []);

  return (
    <div ref={track} aria-hidden className="page-scrollbar">
      <div ref={thumb} />
    </div>
  );
}
