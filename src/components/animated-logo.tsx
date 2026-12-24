"use client";

import { useEffect, useId, useRef } from "react";
import { animate, motion, useInView, useMotionValue, useReducedMotion, useScroll, useTransform } from "motion/react";
import { shapes, viewBox } from "@/components/logo";

/** A plain, complete A. Its edges line up with the A in the logo, so only the parts the logo leaves out ever change. */
const fullA =
  "M565.8 414.8L687 415C692.7 416.5 697.9 423.1 711 445.8L810.3 618.4L941 833.7L804.2 833.9C799 832 795 829 793 825.8L738.3 728L511 728L452 834L324 834L370 753.8L555 424.9C558.5 419.6 560.5 417.6 565.8 414.8ZM626.5 516L549 658L706 658Z";

/** Where the star flies: behind the A to the left, then in front of it along the middle of the orbit, then home. */
const behind = "M905 500C860 420 480 480 352 690";
const front =
  "C325 708 311 724 300 739C284 762 288 794 331 794C380 797 440 783 490 769C545 754 595 741 640 726C690 709 735 690 780 671C810 658 838 645 862 630C882 618 900 607 916 593C938 575 958 560 957 543C954 524 920 519 884 520";
const home = { x: 852.5, y: 459.5 };
const route = `${behind}${front}C866 512 853 490 ${home.x} ${home.y}`;
const orbitLine = `M352 690${front}`;

/** A full A fades in. The star comes around it and draws the orbit, then the A opens up into the logo. */
export function AnimatedLogo({ className }: { className?: string }) {
  const id = useId();
  const still = useReducedMotion();
  const svgRef = useRef<SVGSVGElement>(null);
  const seen = useInView(svgRef, { once: true, amount: 0.4 });
  const routeRef = useRef<SVGPathElement>(null);
  const lengths = useRef({ behind: 0, front: 1, all: 1 });
  const flight = useMotionValue(0);
  const form = useMotionValue(0);
  const { scrollY } = useScroll();

  useEffect(() => {
    const measure = (d: string) => {
      const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
      path.setAttribute("d", d);
      return path.getTotalLength();
    };
    lengths.current = { behind: measure(behind), front: measure(orbitLine), all: measure(route) };
    if (still) {
      flight.jump(1);
      form.jump(1);
      return;
    }
    if (!seen) return;
    const runs = [
      animate(flight, 1, { delay: 1, duration: 2.1, ease: [0.45, 0.05, 0.3, 1] }),
      animate(form, 1, { delay: 2.25, duration: 1.5, ease: [0.5, 0, 0.2, 1] }),
    ];
    return () => runs.forEach((run) => run.stop());
  }, [still, seen, flight, form]);

  const point = (t: number) => routeRef.current?.getPointAtLength(t * lengths.current.all) ?? home;
  const x = useTransform(flight, (t) => point(t).x - home.x);
  const y = useTransform(flight, (t) => point(t).y - home.y);
  const drawn = useTransform(flight, (t) => {
    const { behind, front, all } = lengths.current;
    return Math.min(1, Math.max(0, (t * all - behind) / front));
  });
  const scale = useTransform(flight, [0, 0.08, 0.35, 0.85, 1], [0, 0.45, 0.45, 0.75, 1]);
  const rotate = useTransform(() => flight.get() * 360 + (still ? 0 : Math.min(scrollY.get() / 5, 180)));
  // Clears a little space around the star while it is in front of the A.
  const halo = useTransform([drawn, scale], ([d, s]: number[]) => (d > 0 ? s * 1.4 : 0));
  const orbitWidth = useTransform([drawn, form], ([d, f]: number[]) => (d > 0 ? 9 + f * 116 : 0));
  const gapWidth = useTransform([drawn, form], ([d, f]: number[]) => (d > 0 ? 27 + f * 223 : 0));

  const line = { d: orbitLine, fill: "none", strokeLinecap: "round" } as const;
  const area = { maskUnits: "userSpaceOnUse", x: 150, y: 300, width: 950, height: 650 } as const;

  return (
    <svg ref={svgRef} data-wait={seen ? undefined : ""} role="img" aria-label="Automata Devs logo" viewBox={viewBox} fill="currentColor" className={`overflow-visible ${className}`}>
      <path ref={routeRef} d={route} fill="none" />
      <mask id={`${id}orbit`} {...area}>
        <motion.path {...line} stroke="#fff" style={{ pathLength: drawn, strokeWidth: orbitWidth }} />
      </mask>
      <mask id={`${id}gap`} {...area}>
        <rect x="150" y="300" width="950" height="650" fill="#fff" />
        <motion.path {...line} stroke="#000" style={{ pathLength: drawn, strokeWidth: gapWidth }} />
      </mask>
      <mask id={`${id}star`} {...area}>
        <rect x="150" y="300" width="950" height="650" fill="#fff" />
        <motion.path d={shapes.star} fill="#000" style={{ x, y, rotate, scale: halo }} />
      </mask>
      <g className="fade-up" style={{ animationDuration: "1s", animationTimingFunction: "ease-out" }}>
        <motion.path d={shapes.star} style={{ x, y, rotate, scale }} />
        <g mask={`url(#${id}star)`}>
          <path d={fullA} fillRule="evenodd" mask={`url(#${id}gap)`} />
          <path d={shapes.a + shapes.leg} />
        </g>
        <path d={shapes.orbit} mask={`url(#${id}orbit)`} />
      </g>
    </svg>
  );
}
