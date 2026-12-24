"use client";

import { motion, useReducedMotion, useScroll, useTransform } from "motion/react";
import { shapes, viewBox } from "@/components/logo";

const ease = [0.22, 1, 0.36, 1] as const;

/** The logo puts itself together: the A lands, the orbit is drawn around it, then the star lights up. */
export function AnimatedLogo({ className }: { className?: string }) {
  const still = useReducedMotion();
  const { scrollY } = useScroll();
  const turn = useTransform(scrollY, [0, 900], [0, still ? 0 : 180]);
  const step = (delay: number, duration: number) => (still ? { duration: 0 } : { delay, duration, ease });

  return (
    <svg role="img" aria-label="Automata Devs logo" viewBox={viewBox} fill="currentColor" className={`overflow-visible ${className}`}>
      <mask id="orbit" maskUnits="userSpaceOnUse" x="200" y="350" width="850" height="560">
        <motion.path
          d="M880 519C960 508 1000 540 940 595C850 680 690 725 560 765C450 798 310 830 290 785C278 750 310 720 355 690"
          fill="none"
          stroke="#fff"
          strokeWidth="125"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={step(0.45, 1.3)}
        />
      </mask>
      <motion.g initial={{ y: 60, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={step(0, 0.8)}>
        <path d={shapes.a} />
        <path d={shapes.leg} />
      </motion.g>
      <path d={shapes.orbit} mask="url(#orbit)" />
      <motion.g style={{ rotate: turn }}>
        <motion.path
          d={shapes.star}
          initial={{ scale: 0, rotate: -180 }}
          animate={{ scale: 1, rotate: 0 }}
          transition={still ? { duration: 0 } : { delay: 1.35, type: "spring", stiffness: 170, damping: 13 }}
        />
      </motion.g>
    </svg>
  );
}
