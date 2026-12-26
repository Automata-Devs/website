"use client";

import { useEffect } from "react";

/** The page, or a box that scrolls on its own (a list, the chat, a dropdown, the menu, a text field). */
type Bar = {
  el: Element;
  page: boolean;
  track: HTMLDivElement;
  pill: HTMLDivElement;
  last: number; // scroll position at the last frame, to feel the speed
  x: number; // where a box's track is moved to
  y: number;
  stretch: number;
  idle: number;
  drag: { y: number; top: number } | null;
};

/**
 * Every scrollbar on the site is this one: a slim ink pill with a cream edge that follows the scroll exactly,
 * stretches with the speed and springs back, slides in from the edge while things move, widens under the
 * pointer, can be dragged (with a finger too), and slides away when everything rests.
 * Keyboard, wheel and screen readers scroll as always; this only draws and drags.
 */
export function Scrollbar() {
  useEffect(() => {
    const root = document.documentElement;
    const still = matchMedia("(prefers-reduced-motion: reduce)");
    const bars = new Map<Element, Bar>();
    const moving = new Set<Bar>();
    let frame = 0;

    const scrolls = (el: Element) => {
      if (el.scrollHeight <= el.clientHeight + 1) return false;
      const y = getComputedStyle(el).overflowY;
      return y === "auto" || y === "scroll";
    };
    /** The nearest thing that scrolls from here up; the page if nothing closer does. */
    const find = (node: EventTarget | null): Element => {
      for (let el = node instanceof Element ? node : null; el && el !== document.body && el !== root; el = el.parentElement) {
        if (scrolls(el)) return el;
      }
      return root;
    };

    const measure = (bar: Bar) => {
      const { el, page } = bar;
      const box = page ? { top: 0, right: innerWidth, height: innerHeight } : el.getBoundingClientRect();
      const top = page ? scrollY : el.scrollTop;
      const full = el.scrollHeight;
      const view = page ? innerHeight : el.clientHeight;
      const length = Math.max(page ? 40 : 24, (view / full) * box.height);
      const room = box.height - length;
      const scroll = full - view;
      return { box, top, length, room, scroll };
    };

    const draw = (bar: Bar) => {
      const m = measure(bar);
      const { track, pill } = bar;
      if (m.scroll <= 1 || !bar.el.isConnected) {
        track.hidden = true;
        return false;
      }
      track.hidden = false;
      if (!bar.page) {
        // A box moves with the page, so its track goes where the box is now. Where the track really sits is
        // measured, so it also lands right inside the menu, which counts from its own corner.
        const at = bar.track.getBoundingClientRect();
        bar.x += m.box.right - at.right;
        bar.y += m.box.top - at.top;
        track.style.transform = `translate(${bar.x}px, ${bar.y}px)`;
        track.style.height = `${m.box.height}px`;
      }
      // The faster it goes, the longer it gets; it springs back on its own.
      const speed = Math.abs(m.top - bar.last);
      bar.last = m.top;
      bar.stretch = still.matches || bar.drag ? 1 : Math.max(1 + Math.min(speed / 120, 0.4), 1 + (bar.stretch - 1) * 0.82);
      if (bar.stretch < 1.004) bar.stretch = 1;
      const y = m.scroll > 0 ? (m.top / m.scroll) * m.room : 0;
      pill.style.height = `${m.length}px`;
      pill.style.transformOrigin = y > m.room / 2 ? "bottom" : "top";
      pill.style.transform = `translateY(${y}px) scaleY(${bar.stretch})`;
      return bar.stretch !== 1;
    };

    const tick = () => {
      frame = 0;
      for (const bar of moving) if (!draw(bar)) moving.delete(bar);
      if (moving.size) frame = requestAnimationFrame(tick);
    };
    const wake = (bar: Bar) => {
      bar.track.dataset.awake = "";
      clearTimeout(bar.idle);
      bar.idle = window.setTimeout(() => {
        if (bar.drag) return;
        delete bar.track.dataset.awake;
        if (!bar.el.isConnected) forget(bar);
      }, 1100);
      redraw(bar);
    };
    const redraw = (bar: Bar) => {
      moving.add(bar);
      if (!frame) frame = requestAnimationFrame(tick);
    };

    const make = (el: Element): Bar => {
      const old = bars.get(el);
      if (old) return old;
      const track = document.createElement("div");
      const pill = document.createElement("div");
      track.className = "scrollbar";
      track.ariaHidden = "true";
      track.append(pill);
      // A dialog sits above everything else, so its bar has to live inside it.
      (el.closest("dialog") ?? document.body).append(track);
      const bar: Bar = { el, page: el === root, track, pill, last: 0, x: 0, y: 0, stretch: 1, idle: 0, drag: null };
      if (bar.page) track.dataset.page = "";
      bar.last = measure(bar).top;
      track.addEventListener("pointerdown", (e) => down(bar, e));
      pill.addEventListener("pointermove", (e) => move(bar, e));
      pill.addEventListener("pointerup", () => up(bar));
      pill.addEventListener("pointercancel", () => up(bar));
      bars.set(el, bar);
      return bar;
    };
    const forget = (bar: Bar) => {
      bar.track.remove();
      bars.delete(bar.el);
      moving.delete(bar);
    };

    const go = (bar: Bar, top: number, smooth: boolean) => {
      const m = measure(bar);
      const to = (Math.min(Math.max(top, 0), m.room) / m.room) * m.scroll;
      (bar.page ? window : bar.el).scrollTo({ top: to, behavior: smooth && !still.matches ? "smooth" : "instant" });
    };
    const down = (bar: Bar, e: PointerEvent) => {
      if (e.button !== 0) return;
      e.preventDefault();
      e.stopPropagation();
      const m = measure(bar);
      if (e.target !== bar.pill) {
        // A click on the track takes it there, with the pill centred under the pointer.
        const offset = bar.track.getBoundingClientRect().top;
        go(bar, e.clientY - offset - m.length / 2, true);
        return;
      }
      bar.drag = { y: e.clientY, top: m.scroll > 0 ? (m.top / m.scroll) * m.room : 0 };
      bar.track.dataset.drag = "";
      bar.pill.setPointerCapture(e.pointerId);
    };
    const move = (bar: Bar, e: PointerEvent) => {
      if (bar.drag) go(bar, bar.drag.top + e.clientY - bar.drag.y, false);
    };
    const up = (bar: Bar) => {
      bar.drag = null;
      delete bar.track.dataset.drag;
      wake(bar);
    };

    const onScroll = (e: Event) => {
      const el = e.target === document ? root : (e.target as Element);
      wake(make(el));
      // Boxes that are showing move with the page, so they follow along.
      if (el === root) for (const bar of bars.values()) if (!bar.page && bar.track.dataset.awake !== undefined) wake(bar);
    };
    // With a mouse, a box shows its bar as soon as the pointer is over it, so people see it scrolls.
    const onOver = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      const el = find(e.target);
      if (el !== root) wake(make(el));
    };
    const onResize = () => bars.forEach(redraw);

    const page = make(root);
    const grow = new ResizeObserver(() => redraw(page));
    grow.observe(document.body);
    addEventListener("scroll", onScroll, { capture: true, passive: true });
    addEventListener("pointerover", onOver, { passive: true });
    addEventListener("resize", onResize);
    root.dataset.scrollbar = "";
    draw(page);
    return () => {
      delete root.dataset.scrollbar;
      grow.disconnect();
      removeEventListener("scroll", onScroll, { capture: true });
      removeEventListener("pointerover", onOver);
      removeEventListener("resize", onResize);
      cancelAnimationFrame(frame);
      bars.forEach((bar) => {
        clearTimeout(bar.idle);
        bar.track.remove();
      });
    };
  }, []);

  return null;
}
