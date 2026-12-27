"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { setClock } from "@/lib/clock";
import { useMe } from "@/lib/live";

const dark = () => matchMedia("(prefers-color-scheme: dark)").matches;

/** The signed-in person's look, once the Worker has answered. The settings page previews a change itself. */
export function Look() {
  const path = usePathname();
  const { look, motion, size, space, links, clock, contrast, width } = useMe();
  useEffect(() => {
    if (path === "/settings" || !look) return;
    const root = document.documentElement;
    const paint = () => {
      root.classList.toggle("ink", look === "ink" || (look === "device" && dark()));
      root.classList.toggle("reduce-motion", motion === "less");
      root.classList.toggle("large-text", size === "large");
      root.classList.toggle("compact", space === "compact");
      root.classList.toggle("underline-hover", links === "hover");
      root.classList.toggle("high-contrast", contrast === "high");
      root.classList.toggle("wide", width === "wide");
      setClock(clock);
    };
    paint();
    if (look !== "device") return;
    const media = matchMedia("(prefers-color-scheme: dark)");
    media.addEventListener("change", paint);
    return () => media.removeEventListener("change", paint);
  }, [look, motion, size, space, links, clock, contrast, width, path]);
  return null;
}
