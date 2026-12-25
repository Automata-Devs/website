/** Why someone wants leave. Staff may read it, so nothing here asks for anything private. */
export const kinds: readonly string[] = ["Holiday", "School or exams", "Work", "Personal", "Something else"];
export const reach: readonly string[] = ["Yes, if it’s urgent", "No"];
/** The longest explanation, in characters. The staff message in Discord has room for it. */
export const maxLeave = 1000;

/** Days are plain dates such as 2026-12-28, because a day off is the same date in every time zone. */
export type Days = { starts: string; ends: string };
export type Request = Days & { kind: string; reach: string; text: string };
export type LeaveStatus = "open" | "approved" | "denied";
export type Leave = Request & { id: number; status: LeaveStatus; answer: string | null; at: number };

/** What GET /leave/me answers. `on`: whether staff can ask for leave now. */
export type MyLeave = { name: string | null; staff: boolean; on: boolean; leave: Leave[] };
/** What GET /dashboard/leave answers. `can`: whether the person who asks may decide on it. */
export type StaffLeave = Leave & { name: string; decider: string | null; can: boolean };
export type LeaveList = { leave: StaffLeave[]; more: boolean };

const DAY = 86400e3;
export const addDays = (day: string, days: number) => new Date(Date.parse(day) + days * DAY).toISOString().slice(0, 10);
export const today = () => new Date().toISOString().slice(0, 10);
export const isDay = (value: unknown): value is string => typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(value)) && addDays(value, 0) === value;

/** Such as "Mon 28 December 2026". */
export const dayName = (day: string) => new Date(day).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).replace(",", "");
export const lasts = ({ starts, ends }: Days) => {
  const days = (Date.parse(ends) - Date.parse(starts)) / DAY + 1;
  const [n, unit] = days % 7 ? [days, "day"] : [days / 7, "week"];
  return `${n} ${unit}${n === 1 ? "" : "s"}`;
};
export const period = (d: Days) => (d.starts === d.ends ? dayName(d.starts) : `${dayName(d.starts)} to ${dayName(d.ends)}`);

/** What is wrong with these days, or nothing. Yesterday is allowed, because today has already begun for us when it is still yesterday elsewhere. */
export function daysProblem({ starts, ends }: { starts: unknown; ends: unknown }) {
  if (!isDay(starts) || !isDay(ends)) return "Choose the first and the last day.";
  if (starts < addDays(today(), -1)) return "The first day can’t be in the past.";
  if (starts > addDays(today(), 365)) return "The first day can be at most a year from now.";
  if (ends < starts) return "The last day can’t be before the first day.";
  if (ends > addDays(starts, 364)) return "Leave can last at most a year.";
}

/** Checks a request, from the website or Discord. */
export function readLeave(sent: unknown): Request | undefined {
  const { starts, ends, kind, reach: reachable, text } = Object(sent) as Record<string, unknown>;
  const words = typeof text === "string" ? text.trim() : "";
  if (daysProblem({ starts, ends }) || !kinds.includes(kind as string) || !reach.includes(reachable as string) || words.length > maxLeave) return;
  return { starts, ends, kind, reach: reachable, text: words } as Request;
}
