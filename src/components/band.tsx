"use client";

import { motion, useReducedMotion, useScroll, useTransform } from "motion/react";
import { useRef } from "react";

/** A dark section that opens from a rounded panel to the full width while it scrolls in. The inset stays inside the page margin, so it never cuts off text. */
export function Band({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLElement>(null);
  const still = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "start 35%"] });
  const clipPath = useTransform(scrollYProgress, (p) => {
    const rest = still ? 0 : 1 - p;
    return `inset(0 ${rest * 4}% 0 ${rest * 4}% round ${rest * 4}rem ${rest * 4}rem 0 0)`;
  });
  return (
    <motion.section ref={ref} style={{ clipPath }} className="ink overflow-hidden border-b">
      {children}
    </motion.section>
  );
}
