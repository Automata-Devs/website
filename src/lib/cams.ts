import type { Project } from "@/lib/site";

/**
 * The cams of the machine. A cam is a wheel that is not round: as it turns, it lifts the rod that rests on it.
 * `radius` is the outline, from the axle, at angle `a` in radians. The rod reads it at the top, so what you see is how it moves.
 */
export type Cam = { x: number; phase?: number; radius: (a: number) => number };

export const TAU = Math.PI * 2;
const part = (n: number) => n - Math.floor(n);
/** A round wheel on an axle that is off its centre. */
const offCentre = (a: number) => 13 * Math.cos(a) + Math.sqrt(900 - (13 * Math.sin(a)) ** 2);

export const cams: Record<Project["slug"], Cam[]> = {
  // Two people taking turns.
  "team-chat": [{ x: 70, radius: offCentre }, { x: 170, phase: Math.PI, radius: offCentre }],
  // Climbs slowly and drops, like the time that is left on a code.
  keykeep: [{ x: 120, radius: (a) => 58 - 30 * part(a / TAU) }],
  // Four teeth, four knocks of the gavel.
  cogwright: [{ x: 120, radius: (a) => 57 - 19 * part((4 * a) / TAU) }],
  // Three sides, like the prism in its icon.
  refract: [{ x: 120, radius: (a) => 44 + 10 * Math.cos(3 * a) }],
};

/** How high the rod is when the cam has turned by `angle`. */
export const lift = ({ radius, phase = 0 }: Cam, angle: number) => radius(-Math.PI / 2 - angle - phase);

/** Two decimals, so the server and the browser write the same number. */
export const round = (n: number) => Math.round(n * 100) / 100;

export const outline = ({ radius }: Cam) => {
  const points: string[] = [];
  // Just before and just after each step, so teeth stay sharp.
  for (let i = 0; i < 144; i++) {
    for (const a of i % 36 ? [i] : [i - 0.001, i + 0.001]) {
      const angle = (a / 144) * TAU;
      points.push(`${round(radius(angle) * Math.cos(angle))} ${round(radius(angle) * Math.sin(angle))}`);
    }
  }
  return `M${points.join("L")}Z`;
};
