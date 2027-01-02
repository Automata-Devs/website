import { settingHash, type AnyFeature } from "./dashboard";
import type { IconName } from "./icons";

/** `inside` hits are part of a page, so an empty search leaves them out. */
export type Hit = { title: string; href: string; icon: IconName; words: string; where?: string; inside?: true };

const fieldWords = (fields: readonly { label: string; hint?: string; options?: readonly { label: string }[]; columns?: readonly { label: string; hint?: string }[] }[]) =>
  fields.flatMap((field) => [field.label, field.hint ?? "", ...(field.options?.map((option) => option.label) ?? []), ...(field.columns?.flatMap((column) => [column.label, column.hint ?? ""]) ?? [])]).join(" ");

/** The settings of the dashboard, found by their name, their explanation and every field in them. */
export const settingHits = (features: readonly AnyFeature[]): Hit[] =>
  features.map((feature) => ({ title: feature.name, href: `/dashboard#${settingHash(feature.id)}`, icon: feature.icon, words: `${feature.about} ${fieldWords(feature.fields)}`, where: "Staff dashboard", inside: true }));

const plain = (text: string) => text.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

/** Every word typed must be in the title or the text. A match in the title comes first. */
export function find(query: string, hits: Hit[]) {
  const asked = plain(query).split(/\s+/).filter(Boolean);
  if (!asked.length) return hits.filter((hit) => !hit.inside);
  const rank = (hit: Hit) => {
    const title = plain(hit.title);
    return asked.every((word) => title.includes(word)) ? 2 : asked.every((word) => `${title} ${plain(hit.words)} ${plain(hit.where ?? "")}`.includes(word)) ? 1 : 0;
  };
  return hits.map((hit) => ({ hit, rank: rank(hit) })).filter((row) => row.rank).sort((a, b) => b.rank - a.rank || a.hit.title.localeCompare(b.hit.title)).map((row) => row.hit);
}

/** Where a result lives, and a piece of the text when the title itself did not match. */
export function snippet(hit: Hit, query: string) {
  const asked = plain(query).split(/\s+/).filter(Boolean);
  const where = hit.where ?? "";
  // Pages keep other ways to ask for them in `words`. Those are not a sentence to show.
  if (!hit.inside || !asked.length || asked.every((word) => plain(hit.title).includes(word))) return where;
  const text = hit.words.replace(/\s+/g, " ").trim();
  const word = asked.find((part) => text.toLowerCase().includes(part));
  if (!word) return where;
  const at = text.toLowerCase().indexOf(word);
  let start = Math.max(0, at - 32);
  if (start) start = text.indexOf(" ", start) + 1 || start;
  const piece = text.slice(start, start + 96).trim();
  const cut = `${start ? "…" : ""}${piece}${start + 96 < text.length ? "…" : ""}`;
  return where ? `${where} · ${cut}` : cut;
}
