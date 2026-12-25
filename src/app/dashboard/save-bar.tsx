"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Icon } from "@/components/icon";
import { Button } from "@/components/ui/button";

/**
 * The only way to save settings. It comes up when something was changed, and shakes when someone tries to leave without saving.
 * Its button sends the form with the ID `form`.
 */
export function SaveBar({ form, open, saving, onUndo }: { form: string; open: boolean; saving: boolean; onUndo: () => void }) {
  const bar = useRef<HTMLDivElement>(null);
  const [warned, setWarned] = useState(false);
  if (warned && !open) setWarned(false);

  const warn = useCallback((delay = 0) => {
    setWarned(true);
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches) bar.current?.animate({ transform: [0, -10, 10, -8, 8, -4, 4, 0].map((x) => `translateX(${x}px)`) }, { duration: 500, delay });
  }, []);

  useEffect(() => {
    if (!open) return;
    const { href } = location;
    const { state } = history;
    const click = (e: MouseEvent) => {
      const link = (e.target as Element).closest("a");
      if (!link || link.target || link.href === href || e.ctrlKey || e.metaKey || e.shiftKey) return;
      e.preventDefault();
      // The menu of a small screen closes first, because it lies over the bar.
      warn(link.closest("dialog") ? 300 : 0);
    };
    // The browser's back button. Next.js must not hear of it, because it would show the other section.
    const back = (e: PopStateEvent) => {
      if (location.href === href) return;
      e.stopImmediatePropagation();
      history.pushState(state, "", href);
      // The browser scrolls to where the other section was.
      const y = scrollY;
      requestAnimationFrame(() => scrollTo(0, y));
      warn();
    };
    // Closing or reloading the page: only the browser itself can ask then.
    const unload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      warn();
    };
    addEventListener("click", click, true);
    addEventListener("popstate", back, true);
    addEventListener("beforeunload", unload);
    return () => {
      removeEventListener("click", click, true);
      removeEventListener("popstate", back, true);
      removeEventListener("beforeunload", unload);
    };
  }, [open, warn]);

  const text = warned ? "Save or undo your changes before you leave." : "You have unsaved changes.";
  return (
    <>
      <p role="status" className="sr-only">{open && text}</p>
      <div inert={!open} data-open={open || undefined} className="save-bar pointer-events-none fixed inset-x-0 bottom-0 z-30 translate-y-full p-4 transition-[translate,visibility] duration-450 ease-glide not-data-open:invisible data-open:translate-y-0 side:left-76">
        <div ref={bar} className="ink pointer-events-auto mx-auto flex max-w-3xl flex-wrap items-center justify-between gap-x-6 gap-y-2 rounded-panel border border-border p-3 pl-5">
          <p className="flex items-center gap-3 font-bold"><Icon name={warned ? "error" : "edit"} />{text}</p>
          <div className="ml-auto flex items-center gap-5">
            <button type="button" disabled={saving} onClick={onUndo} className="text-link cursor-pointer disabled:opacity-50">Undo</button>
            <Button type="submit" form={form} disabled={saving}>{saving ? "Saving…" : "Save changes"}</Button>
          </div>
        </div>
      </div>
    </>
  );
}
