"use client";

import { AnimatePresence, domMax, LazyMotion, MotionConfig, useAnimationControls } from "motion/react";
import * as m from "motion/react-m";
import { useCallback, useEffect, useState } from "react";
import { Icon } from "@/components/icon";
import { Ring } from "@/components/loading";
import { Button } from "@/components/ui/button";

/**
 * The only way to save settings: a pill that springs up when something was changed, shrinks while it saves,
 * and shakes when someone tries to leave without saving. Its button sends the form with the ID `form`.
 * `keeps` says which addresses are still among the same settings, so going there is not leaving. `className` moves it clear of a menu.
 */
export function SaveBar({ form, count, saving, keeps, className = "", onUndo }: { form: string; count: number; saving: boolean; keeps?: (place: URL | Location) => boolean; className?: string; onUndo: () => void }) {
  const open = count > 0;
  const shake = useAnimationControls();
  const [warned, setWarned] = useState(0);
  if (warned && !open) setWarned(0);

  const warn = useCallback((delay = 0) => {
    setWarned((n) => n + 1);
    shake.start({ x: [0, -12, 12, -9, 9, -5, 5, 0], transition: { duration: 0.5, delay } });
  }, [shake]);

  // It calms down again after a while. Every new try to leave starts the wait over.
  useEffect(() => {
    if (!warned) return;
    const calm = setTimeout(() => setWarned(0), 4000);
    return () => clearTimeout(calm);
  }, [warned]);

  useEffect(() => {
    if (!open) return;
    let { href } = location;
    let { state } = history;
    const click = (e: MouseEvent) => {
      const link = (e.target as Element).closest("a");
      if (!link || link.target || link.href === href || e.ctrlKey || e.metaKey || e.shiftKey || keeps?.(new URL(link.href))) return;
      e.preventDefault();
      // The menu of a small screen closes first, because it lies over the bar.
      warn(link.closest("dialog") ? 0.3 : 0);
    };
    // The browser's back button. Next.js must not hear of it, because it would show the other section.
    const back = (e: PopStateEvent) => {
      if (location.href === href) return;
      if (keeps?.(location)) {
        ({ href } = location);
        ({ state } = history);
        return;
      }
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
  }, [open, warn, keeps]);

  const text = saving ? "Saving…" : warned ? "Save or undo first" : `${count} unsaved ${count === 1 ? "change" : "changes"}`;
  return (
    <LazyMotion features={domMax} strict>
      <MotionConfig reducedMotion="user" transition={{ type: "spring", bounce: 0.25, visualDuration: 0.35 }}>
        <p role="status" className="sr-only">{open && (warned && !saving ? "You have unsaved changes. Save or undo them before you leave." : text)}</p>
        <AnimatePresence>
          {open && (
            <m.div key="bar" layoutRoot initial={{ y: 96, scale: 0.8, opacity: 0 }} animate={{ y: 0, scale: 1, opacity: 1 }} exit={{ y: 96, scale: 0.8, opacity: 0 }} className={`save-bar pointer-events-none fixed inset-x-0 bottom-0 z-30 flex justify-center p-4 side:pb-6 ${className}`}>
              <m.div animate={shake} className="flex max-w-full">
                <m.div layout animate={{ backgroundColor: warned && !saving ? "#c62828" : "#1c1d20" }} style={{ borderRadius: 32 }} className="ink pointer-events-auto max-w-full overflow-hidden p-2">
                  <AnimatePresence mode="popLayout" initial={false}>
                    <m.div key={saving ? "saving" : "edit"} layout="position" initial={{ opacity: 0, filter: "blur(6px)" }} animate={{ opacity: 1, filter: "blur(0px)" }} exit={{ opacity: 0, filter: "blur(6px)" }} className="flex min-h-11 items-center gap-2 pl-3">
                      {saving ? <Ring className="size-5" /> : <Icon name={warned ? "error" : "edit"} className="size-5" />}
                      <p aria-hidden className={`min-w-0 leading-tight font-bold ${saving ? "pr-4" : "sm:pr-8"}`}>{text}</p>
                      {!saving && (
                        <>
                          <button type="button" onClick={onUndo} className="min-h-11 shrink-0 cursor-pointer rounded-full px-3 text-base sm:px-4 font-bold transition-colors duration-200 -outline-offset-3 hover:bg-foreground/15">Undo</button>
                          <Button type="submit" form={form} className="-outline-offset-6 focus-visible:outline-background">Save</Button>
                        </>
                      )}
                    </m.div>
                  </AnimatePresence>
                </m.div>
              </m.div>
            </m.div>
          )}
        </AnimatePresence>
      </MotionConfig>
    </LazyMotion>
  );
}
