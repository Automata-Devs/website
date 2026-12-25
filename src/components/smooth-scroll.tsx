"use client";

import { useEffect } from "react";

/** Smooths the mouse wheel. Phones and people who prefer less motion never download it. */
export function SmoothScroll() {
  useEffect(() => {
    if (!matchMedia("(pointer: fine) and (prefers-reduced-motion: no-preference)").matches) return;
    let gone = false;
    let stop = () => {};
    import("lenis").then(({ default: Lenis }) => {
      if (gone) return;
      const lenis = new Lenis({ lerp: 0.12, autoRaf: true });
      stop = () => lenis.destroy();
    }).catch(() => {}); // Normal scrolling works without it.
    return () => { gone = true; stop(); };
  }, []);
  return null;
}
