/** Small helpers for values that come from Discord, GitHub or our own server, which can be missing or odd. */

/** A number with thousands separators, or a dash when it is missing. */
export const count = (value: number | null | undefined): string =>
  typeof value === "number" && Number.isFinite(value) ? value.toLocaleString("en") : "—";

/** A number, or null when the value is not a real number. */
export function numberOrNull(value: unknown): number | null {
  const number = typeof value === "number" ? value : typeof value === "string" && value.trim() ? Number(value) : NaN;
  return Number.isFinite(number) ? number : null;
}

/** A date from a timestamp or a string, or null when it is missing or not a date. */
export function dateOf(at: unknown): Date | null {
  if (typeof at === "number") {
    if (!Number.isFinite(at)) return null;
    const date = new Date(at);
    return Number.isNaN(date.getTime()) ? null : date;
  }
  if (typeof at !== "string") return null;
  const text = at.trim();
  if (!text) return null;
  // Plain dates and SQL timestamps count as UTC; an ISO string with its own zone keeps it.
  const iso = /^\d{4}-\d{2}-\d{2}$/.test(text)
    ? `${text}T00:00:00Z`
    : /^\d{4}-\d{2}-\d{2}[ T]\d/.test(text) && !/([zZ]|[+-]\d{2}:?\d{2})$/.test(text)
      ? `${text.replace(" ", "T")}Z`
      : text;
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? null : date;
}

/** Text that is safe to show: never "undefined", "null" or an empty string. */
export function textOf(value: unknown, fallback = ""): string {
  if (typeof value === "string") return value.trim() ? value : fallback;
  if (typeof value === "number" && Number.isFinite(value)) return String(value);
  return fallback;
}

/** Up to two letters of a name, for a picture that is missing. */
export function initials(name: unknown): string {
  const text = textOf(name).replace(/[^\p{L}\p{N}]+/gu, " ").trim();
  if (!text) return "";
  const parts = text.split(/\s+/).filter(Boolean);
  if (parts.length === 1) return [...parts[0]].slice(0, 2).join("").toUpperCase();
  return ([...parts[0]][0] + [...parts[parts.length - 1]][0]).toUpperCase();
}

/** "1 file" and "3 files", with the number formatted the same way everywhere. */
export function times(n: number | null | undefined, one: string, many = `${one}s`): string {
  const value = typeof n === "number" && Number.isFinite(n) ? n : 0;
  return `${count(value)} ${Math.abs(value) === 1 ? one : many}`;
}
