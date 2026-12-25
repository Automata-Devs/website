"use client";

import { animate, motion, useInView, useMotionValue, useReducedMotion, useTransform, type MotionValue } from "motion/react";
import { useEffect, useId, useRef } from "react";

/** The way of the pencil's tip. It writes the parts that are marked, one after another, and rests on the sheet. */
const flightPath = [
  { d: "M20 420C-20 200 80 130 190 165" },
  { d: "M190 165L330 165", writes: true },
  { d: "M330 165C420 165 190 215 190 260" },
  { d: "M190 260L450 260", writes: true },
  { d: "M450 260C500 262 190 300 190 345" },
  { d: "M190 345L400 345", writes: true },
  { d: "M400 345C460 345 190 390 190 435" },
  { d: "M190 435L228 473L312 388", writes: true },
  { d: "M312 388C400 290 560 330 530 420C510 480 450 470 425 445" },
];
const route = flightPath.map(({ d }, i) => (i ? d.replace(/^M[-\d. ]+/, "") : d)).join("");
const written = flightPath.flatMap(({ d, writes }, i) => (writes ? [{ d, i }] : []));
const home = { x: 425, y: 445 };
/** Points down, with its tip at 0 0. */
const pencil = "M-34 -74L-7 -12Q0 2 7 -12L34 -74V-226H-34ZM-34 -246H34V-268A22 22 0 0 0 12 -290H-12A22 22 0 0 0 -34 -268Z";
/** Three soft corners and one hard one, like our icons. */
const sheet = "M204 40H436A84 84 0 0 1 520 124V456A84 84 0 0 1 436 540H130A10 10 0 0 1 120 530V124A84 84 0 0 1 204 40Z";

function Written({ d, i, flight, ends }: { d: string; i: number; flight: MotionValue<number>; ends: React.RefObject<number[]> }) {
  const drawn = useTransform(flight, (t) => {
    const [from, to] = [ends.current[i - 1], ends.current[i]];
    return Math.min(1, Math.max(0, (t * ends.current[ends.current.length - 1] - from) / (to - from)));
  });
  const opacity = useTransform(drawn, (n) => (n > 0 ? 1 : 0));
  return <motion.path d={d} fill="none" stroke="#000" strokeWidth={40} style={{ pathLength: drawn, opacity }} />;
}

/** An application that a pencil fills in, before it comes to rest. The home page has the logo itself here. */
export function ApplicationFigure({ className }: { className?: string }) {
  const id = useId();
  const still = useReducedMotion();
  const svgRef = useRef<SVGSVGElement>(null);
  const routeRef = useRef<SVGPathElement>(null);
  const seen = useInView(svgRef, { once: true, amount: 0.4 });
  /** How far along the flight each part ends. */
  const ends = useRef(flightPath.map((_, i) => i + 1));
  const flight = useMotionValue(0);

  useEffect(() => {
    let sum = 0;
    ends.current = flightPath.map(({ d }) => {
      const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
      path.setAttribute("d", d);
      return (sum += path.getTotalLength());
    });
    if (still) {
      flight.jump(1);
      return;
    }
    if (!seen) return;
    const run = animate(flight, 1, { delay: 0.9, duration: 3.2, ease: [0.45, 0.05, 0.3, 1] });
    return () => run.stop();
  }, [still, seen, flight]);

  const point = (t: number) => routeRef.current?.getPointAtLength(t * ends.current[ends.current.length - 1]) ?? home;
  const x = useTransform(flight, (t) => point(t).x);
  const y = useTransform(flight, (t) => point(t).y);
  const scale = useTransform(flight, [0, 0.06, 0.85, 1], [0, 0.8, 0.8, 1.2]);
  // Rocks a little while it writes.
  const rotate = useTransform(flight, (t) => 40 + 7 * Math.sin(t * 50) * (1 - t));
  // Turns around the tip.
  const place = { x, y, rotate, scale, originX: 0.5, originY: 1 };

  return (
    <svg ref={svgRef} aria-hidden viewBox="100 20 590 540" fill="currentColor" className={`overflow-visible ${className}`}>
      <path ref={routeRef} d={route} fill="none" />
      <mask id={id} maskUnits="userSpaceOnUse" x="-100" y="-150" width="900" height="800">
        <rect x="-100" y="-150" width="900" height="800" fill="#fff" />
        {written.map((part) => <Written key={part.i} {...part} flight={flight} ends={ends} />)}
        <motion.path d={pencil} fill="#000" stroke="#000" strokeWidth={34} strokeLinejoin="round" style={place} />
      </mask>
      <g className="fade-up" style={{ animationDuration: "1s", animationTimingFunction: "ease-out" }}>
        <path d={sheet} mask={`url(#${id})`} />
        <motion.path d={pencil} style={place} />
      </g>
    </svg>
  );
}
