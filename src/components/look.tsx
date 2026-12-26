"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { useMe } from "@/lib/live";

/** The signed-in person's look and motion, once the Worker has answered. The settings page previews a change itself. */
export function Look() {
  const path = usePathname();
  const { look, motion } = useMe();
  useEffect(() => {
    if (path === "/settings" || !look) return;
    const root = document.documentElement;
    root.classList.toggle("ink", look === "ink");
    root.classList.toggle("reduce-motion", motion === "less");
  }, [look, motion, path]);
  return null;
}
