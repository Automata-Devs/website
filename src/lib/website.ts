import { roles } from "./roles.ts";
import type { Feature, Value } from "./settings.ts";
import { projects, site } from "./site.ts";

type Field = Feature["fields"][number];
/** A "link" is an https address or a page of ours, such as /join. */
type OwnField = Field & { format?: "link" | "email" };
export type OwnFeature = Omit<Feature, "area" | "fields"> & { area: "website" | "access"; fields: readonly OwnField[] };
export type Values = Record<string, Value>;

const link = <Id extends string>(id: Id, label: string, href: string) => ({ id, label, type: "text", format: "link", required: true, max: 200, default: href }) as const;
const social = (icon: string) => site.socials.find((s) => s.icon === icon)!.href;

/** What staff can change about the website. The defaults are built into the pages. */
export const website = [
  {
    id: "announcement", area: "website", name: "Announcement", about: "A line at the top of every page.", icon: "promote",
    fields: [
      { id: "on", type: "toggle", label: "Show it", default: false },
      { id: "text", type: "text", label: "Text", max: 140, default: "" },
      { id: "label", type: "text", label: "Link text", hint: "Leave empty for no link.", max: 40, default: "" },
      { id: "href", type: "text", format: "link", label: "Link address", hint: "Starts with https://, or a page such as /join.", max: 200, default: "" },
    ],
  },
  {
    id: "words", area: "website", name: "Texts", about: "The introduction on the home page and the call for staff.", icon: "welcome",
    fields: [
      { id: "intro", type: "long", label: "Introduction", required: true, max: 200, default: "Automata Devs is a software team and community. We make bots, plugins and apps for Discord, Roblox Studio, Android and the web." },
      { id: "staffTitle", type: "text", label: "Call for staff, title", required: true, max: 40, default: "Discord staff wanted" },
      { id: "staffText", type: "long", label: "Call for staff, text", hint: "Hidden while staff applications are closed.", required: true, max: 200, default: "Help run a game and software dev community. Volunteer role, unpaid." },
    ],
  },
  {
    id: "projects", area: "website", name: "Projects", about: "Which projects are listed, and where each one stands.", icon: "code",
    fields: [
      { id: "shown", type: "choices", label: "Listed projects", hint: "The others keep their page, but nothing links to it.", required: true, options: projects.map((p) => ({ value: p.slug, label: p.name })), default: projects.map((p) => p.slug) },
      ...projects.map((p) => ({ id: p.slug, type: "long", label: `${p.name}, status`, required: true, max: 240, default: p.status }) as const),
    ],
  },
  {
    id: "links", area: "website", name: "Links and contact", about: "The Discord invite, email address and social media.", icon: "link",
    fields: [
      link("discord", "Discord invite", site.discord),
      link("rules", "Server rules", site.rules),
      link("github", "GitHub", site.github),
      link("instagram", "Instagram", social("instagram")),
      link("x", "X (Twitter)", social("x")),
      link("youtube", "YouTube", social("youtube")),
      { id: "email", type: "text", format: "email", label: "Email address", hint: "Also changes in the privacy policy and Impressum.", required: true, max: 200, default: site.email },
    ],
  },
] as const satisfies readonly OwnFeature[];

/** What GET /site.json answers, for every visitor. */
export type Site = {
  announcement: { on: boolean; text: string; label: string; href: string };
  words: Record<"intro" | "staffTitle" | "staffText", string>;
  projects: { shown: string[] } & Record<(typeof projects)[number]["slug"], string>;
  links: Record<"discord" | "rules" | "github" | "instagram" | "x" | "youtube" | "email", string>;
  applications: { on: boolean; closed: string; roles: string[] };
};

/** Shown until /site.json has answered, and when it can't. This file goes to every visitor, so it doesn't load the settings of the bot. */
export const siteDefaults = {
  ...Object.fromEntries(website.map(({ id, fields }) => [id, Object.fromEntries(fields.map((f) => [f.id, f.default]))])),
  applications: { on: true, closed: "", roles: roles.map(({ name }) => name) },
} as unknown as Site;
