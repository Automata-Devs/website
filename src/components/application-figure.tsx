"use client";

import { animate, motion, useInView, useMotionValue, useReducedMotion, useScroll, useTransform, type MotionValue } from "motion/react";
import { useEffect, useId, useRef } from "react";
import { shapes } from "@/components/logo";

/** The star's flight. It writes the parts that are marked, one after another, and ends on the corner. */
const flightPath = [
  { d: "M20 420C-20 200 80 130 190 165" },
  { d: "M190 165L330 165", writes: true },
  { d: "M330 165C420 165 190 215 190 260" },
  { d: "M190 260L450 260", writes: true },
  { d: "M450 260C500 262 190 300 190 345" },
  { d: "M190 345L400 345", writes: true },
  { d: "M400 345C460 345 190 390 190 435" },
  { d: "M190 435L228 473L312 388", writes: true },
  { d: "M312 388C480 230 620 330 620 200C620 120 560 90 505 75" },
];
const route = flightPath.map(({ d }, i) => (i ? d.replace(/^M[-\d. ]+/, "") : d)).join("");
const written = flightPath.flatMap(({ d, writes }, i) => (writes ? [{ d, i }] : []));
const home = { x: 505, y: 75 };
/** Where the star sits in the logo, to move it from there. */
const inLogo = { x: 852.5, y: 459.5 };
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

/** An application that the star from the logo fills in, before it settles on the corner. The home page has the logo itself here. */
export function ApplicationFigure({ className }: { className?: string }) {
  const id = useId();
  const still = useReducedMotion();
  const svgRef = useRef<SVGSVGElement>(null);
  const routeRef = useRef<SVGPathElement>(null);
  const seen = useInView(svgRef, { once: true, amount: 0.4 });
  /** How far along the flight each part ends. */
  const ends = useRef(flightPath.map((_, i) => i + 1));
  const flight = useMotionValue(0);
  const { scrollY } = useScroll();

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
  const x = useTransform(flight, (t) => point(t).x - home.x);
  const y = useTransform(flight, (t) => point(t).y - home.y);
  const scale = useTransform(flight, [0, 0.06, 0.72, 1], [0, 0.62, 0.62, 1.5]);
  const halo = useTransform(scale, (s) => s * 1.4);
  const rotate = useTransform(() => flight.get() * 360 + (still ? 0 : Math.min(scrollY.get() / 5, 180)));
  const place = `translate(${home.x - inLogo.x} ${home.y - inLogo.y})`;

  return (
    <svg ref={svgRef} aria-hidden viewBox="60 -40 570 590" fill="currentColor" className={`overflow-visible ${className}`}>
      <path ref={routeRef} d={route} fill="none" />
      <mask id={id} maskUnits="userSpaceOnUse" x="-100" y="-150" width="900" height="800">
        <rect x="-100" y="-150" width="900" height="800" fill="#fff" />
        {written.map((part) => <Written key={part.i} {...part} flight={flight} ends={ends} />)}
        <g transform={place}><motion.path d={shapes.star} fill="#000" style={{ x, y, rotate, scale: halo }} /></g>
      </mask>
      <g className="fade-up" style={{ animationDuration: "1s", animationTimingFunction: "ease-out" }}>
        <path d={sheet} mask={`url(#${id})`} />
        <g transform={place}><motion.path d={shapes.star} style={{ x, y, rotate, scale }} /></g>
      </g>
    </svg>
  );
}
