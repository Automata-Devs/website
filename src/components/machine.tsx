"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { cams, lift, outline, round, TAU, type Cam } from "@/lib/cams";
import { projects, type Project } from "@/lib/site";

type Slug = Project["slug"];

// The drawing is 240 by 340 per project. Figures stand on the deck, cams turn in the box below it.
const deck = 180;
const axle = 262;
const pulley = 22;
/** Where everything stands before anyone turns the crank, and without JavaScript. */
const start = 1.1;

const paths = Object.fromEntries(Object.entries(cams).map(([slug, list]) => [slug, outline(list[0])]));
const lowest = { "team-chat": 17, keykeep: 28, cogwright: 38, refract: 34 };
/** A rod rides on its cam, so its drawing starts at the axle and moves up by the lift. */
const rise = (cam: Cam, angle: number) => `translate(0 ${round(-lift(cam, angle))})`;
const turn = (angle: number) => `rotate(${round((angle * 360) / TAU)})`;
const knock = (angle: number) => round((Math.atan((lift(cams.cogwright[0], angle) - lowest.cogwright) / 94) * 360) / TAU);
const spread = (angle: number) => 7 + (lift(cams.refract[0], angle) - lowest.refract) * 0.95;
const timeLeft = (angle: number) => round(144 * (1 - (lift(cams.keykeep[0], angle) - 28) / 30));
const belt = (angle: number) => round(-angle * pulley);

const Rod = ({ x, top }: { x: number; top: number }) => (
  <>
    <path d={`M${x} ${top}V${axle - 8}`} stroke="var(--ink)" strokeWidth="8" />
    <circle cx={x} cy={axle - 7} r="7" fill="var(--ink)" />
  </>
);

/** What stands on the deck. Everything that moves has a data attribute that `pose` looks for. */
const figures: Record<Slug, React.ReactNode> = {
  "team-chat": cams["team-chat"].map((cam, i) => (
    <g key={cam.x} data-rod={i} transform={rise(cam, start)}>
      <Rod x={cam.x} top={120} />
      {i === 0 ? (
        <>
          <path d="M34 58H106A12 12 0 0 1 118 70V112A12 12 0 0 1 106 124H52L28 142V122A12 12 0 0 1 22 112V70A12 12 0 0 1 34 58Z" fill="var(--paper)" />
          <path d="M40 80H100M40 100H78" stroke="var(--ink)" strokeWidth="8" />
        </>
      ) : (
        <>
          <path d="M136 58H206A12 12 0 0 1 218 70V112A12 12 0 0 1 212 122V142L188 124H136A12 12 0 0 1 124 112V70A12 12 0 0 1 136 58Z" fill="var(--ink)" />
          <path d="M142 80H200M142 100H176" stroke="var(--brass)" strokeWidth="8" />
        </>
      )}
    </g>
  )),
  keykeep: (
    <g data-rod="0" transform={rise(cams.keykeep[0], start)}>
      <Rod x={120} top={196} />
      <rect x="30" y="100" width="180" height="100" rx="12" fill="var(--paper)" />
      <text data-code x="48" y="157" fontSize="39" fontWeight="700" fill="var(--ink)" textLength="144">284 611</text>
      <rect x="48" y="174" width="144" height="8" fill="var(--box)" />
      <rect data-time x="48" y="174" width={timeLeft(start)} height="8" fill="var(--ink)" />
    </g>
  ),
  cogwright: (
    <>
      <path d="M214 180V126" stroke="var(--ink)" strokeWidth="12" />
      <rect x="22" y="164" width="84" height="16" fill="var(--teal)" />
      <g data-rod="0" transform={rise(cams.cogwright[0], start)}><Rod x={120} top={166} /></g>
      <g data-knock transform={`rotate(${knock(start)} 214 126)`}>
        <path d="M70 126H222" stroke="var(--brass)" strokeWidth="14" />
        <rect x="38" y="88" width="52" height="76" rx="4" fill="var(--ink)" />
        <path d="M38 102H90M38 150H90" stroke="var(--brass)" strokeWidth="6" />
      </g>
      <circle cx="214" cy="126" r="5" fill="var(--paper)" />
    </>
  ),
  refract: (
    <g data-rod="0" transform={rise(cams.refract[0], start)}>
      <Rod x={120} top={200} />
      {["var(--ink)", "var(--brass)", "var(--teal)", "var(--paper)"].map((fill, i) => (
        <g key={fill} data-ray={i - 1.5} transform={`rotate(${round((i - 1.5) * spread(start))} 120 196)`}>
          <rect x="109" y="70" width="22" height="104" rx="11" fill={fill} />
        </g>
      ))}
      <path d="M120 160L144 202H96Z" fill="var(--paper)" stroke="var(--ink)" strokeWidth="7" strokeLinejoin="round" />
    </g>
  ),
};

const Belt = ({ from = 0, to = 240 }: { from?: number; to?: number }) => (
  <>
    {[axle - pulley, axle + pulley].map((y, i) => (
      <g key={y}>
        <path d={`M${from - 1} ${y}H${to + 1}`} stroke="var(--ink)" strokeWidth="6" />
        <path data-belt={i ? -1 : 1} data-from={from} d={`M${from} ${y}H${to}`} stroke="var(--box)" strokeWidth="2" strokeDasharray="4 12" strokeDashoffset={belt(start) * (i ? -1 : 1) + from} />
      </g>
    ))}
  </>
);

const Station = ({ slug, first }: { slug: Slug; first: boolean }) => (
  <svg aria-hidden viewBox="0 0 240 340" data-station={slug} fill="none" className="block w-full overflow-visible">
    {/* A little wider than the drawing, so there is no seam between two of them. */}
    <rect x="-1" y={deck} width="242" height="152" fill="var(--box)" shapeRendering="crispEdges" />
    <path d={`M-1 ${deck + 4}H241M-1 332H241`} stroke="var(--ink)" strokeWidth="8" shapeRendering="crispEdges" />
    {first && <path d={`M${cams[slug][0].x} ${axle - pulley}A${pulley} ${pulley} 0 0 0 ${cams[slug][0].x} ${axle + pulley}`} stroke="var(--ink)" strokeWidth="6" />}
    <Belt from={first ? cams[slug][0].x : 0} />
    {cams[slug].map((cam, i) => (
      <g key={cam.x} transform={`translate(${cam.x} ${axle})`}>
        <g data-cam={i} transform={turn(start + (cam.phase ?? 0))}>
          <path d={paths[slug]} fill="var(--brass)" />
          {[0, 120, 240].map((a) => <circle key={a} cy="-13" r="3" transform={`rotate(${a})`} fill="var(--ink)" />)}
        </g>
        <circle r="6" fill="var(--ink)" />
      </g>
    ))}
    {figures[slug]}
  </svg>
);

/** Moves the whole machine to one position of the crank. */
function pose(root: HTMLElement, angle: number) {
  const each = (selector: string, set: (el: SVGElement) => void) => root.querySelectorAll<SVGElement>(selector).forEach(set);
  each("[data-wheel]", (el) => el.setAttribute("transform", turn(angle)));
  each("[data-belt]", (el) => el.setAttribute("stroke-dashoffset", `${belt(angle) * Number(el.dataset.belt) + Number(el.dataset.from ?? 0)}`));
  each("[data-station]", (station) => {
    const list = cams[station.dataset.station as Slug];
    station.querySelectorAll<SVGElement>("[data-cam]").forEach((el, i) => el.setAttribute("transform", turn(angle + (list[i].phase ?? 0))));
    station.querySelectorAll<SVGElement>("[data-rod]").forEach((el, i) => el.setAttribute("transform", rise(list[i], angle)));
  });
  each("[data-knock]", (el) => el.setAttribute("transform", `rotate(${knock(angle)} 214 126)`));
  each("[data-ray]", (el) => el.setAttribute("transform", `rotate(${round(Number(el.dataset.ray) * spread(angle))} 120 196)`));
  each("[data-time]", (el) => el.setAttribute("width", `${timeLeft(angle)}`));
  each("[data-code]", (el) => {
    // A new code every time the card drops.
    const turns = Math.floor((angle + Math.PI / 2) / TAU);
    const code = turns ? String(Math.floor(Math.abs(Math.sin(turns * 99.7)) * 900000) + 100000) : "284611";
    const text = `${code.slice(0, 3)} ${code.slice(3)}`;
    if (el.textContent !== text) el.textContent = text;
  });
}

const friction = 1.4;
const still = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Our projects as a hand-cranked automaton: one crank, one belt, a cam and a figure for each. */
export function Machine({ only }: { only?: Slug }) {
  const root = useRef<HTMLDivElement>(null);
  const state = useRef({ angle: start, speed: 0, frame: 0, last: 0 });
  const grip = useRef<{ at: number; moved: number; time: number } | null>(null);

  const run = () => {
    const s = state.current;
    if (s.frame) return;
    s.last = performance.now();
    const step = (now: number) => {
      const dt = Math.min((now - s.last) / 1000, 0.05);
      s.last = now;
      s.angle += s.speed * dt;
      s.speed *= Math.exp(-dt / friction);
      if (root.current) pose(root.current, s.angle);
      s.frame = Math.abs(s.speed) > 0.12 ? requestAnimationFrame(step) : 0;
    };
    s.frame = requestAnimationFrame(step);
  };

  const push = (speed: number) => {
    const s = state.current;
    if (still()) {
      // One position further, without the movement in between.
      s.angle += 0.9;
      if (root.current) pose(root.current, s.angle);
      return;
    }
    s.speed = Math.min(s.speed + speed, 10);
    run();
  };

  useEffect(() => {
    const s = state.current;
    // One short turn when the page opens, to show what it is.
    const timer = setTimeout(() => { if (!still()) push(3); }, 500);
    return () => {
      clearTimeout(timer);
      cancelAnimationFrame(s.frame);
      s.frame = 0;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const angleAt = (e: React.PointerEvent) => {
    const box = e.currentTarget.getBoundingClientRect();
    return Math.atan2(e.clientY - box.top - box.height / 2, e.clientX - box.left - box.width / 2);
  };

  const shown = only ? projects.filter((p) => p.slug === only) : projects;
  return (
    <div ref={root} className={only ? "machine machine-one" : "machine"}>
      {/* On a phone there are two rows, and this belt joins them to the crank. It runs behind the boxes. */}
      {!only && (
        <svg aria-hidden className="machine-drive">
          {["8%", "92%"].map((x, i) => (
            <g key={x}>
              <line x1={x} x2={x} y1="0" y2="100%" stroke="var(--ink)" strokeWidth="4" />
              <line data-belt={i ? 1 : -1} x1={x} x2={x} y1="0" y2="100%" stroke="var(--box)" strokeWidth="1.5" strokeDasharray="4 12" />
            </g>
          ))}
        </svg>
      )}
      <ul className="contents">
        {shown.map((p, i) => (
          <li key={p.slug}>
            {only ? <Station slug={p.slug} first /> : (
              <Link href={`/projects/${p.slug}`} className="station">
                <Station slug={p.slug} first={i === 0} />
                <span className="station-name">{p.name}</span>
                <span className="block">{p.kind}</span>
              </Link>
            )}
          </li>
        ))}
      </ul>
      <button type="button" className="crank" onClick={() => { if (!grip.current?.moved) push(5); grip.current = null; }}>
        <svg aria-hidden viewBox="0 0 240 340" fill="none" className="block w-full overflow-visible">
          <g className={only ? undefined : "max-md:hidden"}><Belt to={120} /></g>
          <path d={`M120 ${axle - pulley}A${pulley} ${pulley} 0 0 1 120 ${axle + pulley}`} stroke="var(--ink)" strokeWidth="6" className={only ? undefined : "max-md:rotate-90"} style={{ transformOrigin: `120px ${axle}px` }} />
          <g transform={`translate(120 ${axle})`}>
            <g data-wheel transform={turn(start)}>
              <circle r="58" stroke="var(--ink)" strokeWidth="10" />
              <path d="M0 0V-58M0 0L50 29M0 0L-50 29" stroke="var(--ink)" strokeWidth="8" />
              <circle cy="-58" r="17" fill="var(--signal)" />
            </g>
            <circle r="13" fill="var(--ink)" />
            {/* Turn it by hand. */}
            <circle
              r="78"
              fill="transparent"
              className="cursor-grab touch-none active:cursor-grabbing"
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture(e.pointerId);
                grip.current = { at: angleAt(e), moved: 0, time: e.timeStamp };
              }}
              onPointerMove={(e) => {
                const g = grip.current;
                if (!g || !e.buttons) return;
                const at = angleAt(e);
                const by = Math.atan2(Math.sin(at - g.at), Math.cos(at - g.at));
                const s = state.current;
                s.angle += by;
                s.speed = still() ? 0 : Math.max(-10, Math.min(10, (by / Math.max(e.timeStamp - g.time, 8)) * 1000));
                g.at = at;
                g.time = e.timeStamp;
                g.moved += Math.abs(by);
                if (g.moved < 0.05) g.moved = 0;
                if (root.current) pose(root.current, s.angle);
              }}
              onPointerUp={() => { if (grip.current?.moved) run(); }}
            />
          </g>
        </svg>
        <span className="crank-name">Turn the crank</span>
      </button>
    </div>
  );
}
