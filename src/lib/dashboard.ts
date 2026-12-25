import { features, type Feature } from "./settings.ts";
import { website, type OwnFeature, type Site, type Values } from "./website.ts";

export type AnyFeature = Feature | OwnFeature;
export type Area = AnyFeature["area"];

/** Who can open the dashboard. Only administrators of the server can change this. */
export const access = {
  id: "access", area: "access", name: "Who gets in", about: "Administrators can always change everything.", icon: "lock",
  fields: [
    { id: "website", type: "roles", label: "Website", hint: "These roles can change the website.", default: [] },
    { id: "bot", type: "roles", label: "Bot", hint: "These roles can change what the bot does.", default: [] },
    { id: "server", type: "roles", label: "Server", hint: "These roles can change our Discord server through the bot.", default: [] },
  ],
} as const satisfies OwnFeature;

/** The settings that are ours. Those of the bot and the server come from settings.ts. */
export const own: readonly OwnFeature[] = [...website, access];
export const all: readonly AnyFeature[] = [...own, ...features];

/** Features with a message that staff put in a channel themselves. */
export const panels: readonly string[] = ["tickets", "rolemenu"] satisfies (typeof features)[number]["id"][];

/** Everything that decides what the pages show. */
export const siteFeatures: readonly AnyFeature[] = [...website, features.find(({ id }) => id === "applications")!];

/** The parts of these settings that every visitor may see. */
export const publicSite = (values: Record<string, Values>) => {
  const { on, closed, roles } = values.applications;
  return { ...Object.fromEntries(website.map(({ id }) => [id, values[id]])), applications: { on, closed, roles } } as unknown as Site;
};

const formats = {
  link: (value: string) => /^\/(?![/\\])/.test(value) || (URL.canParse(value) && new URL(value).protocol === "https:") ? undefined : "use an address that starts with https://, or a page such as /join.",
  email: (value: string) => (/^[^\s@?&]+@[^\s@?&]+\.[^\s@?&]+$/.test(value) ? undefined : "this isn’t an email address."),
};
/** What is wrong with an address, after check() has looked at the rest. */
export const wrongFormat = (fields: OwnFeature["fields"], values: Values) => {
  for (const { id, label, format } of fields) {
    const why = format && values[id] && formats[format](values[id] as string);
    if (why) return `${label}: ${why}`;
  }
};

export type LogEntry = { at: string; name: string; area: Area; feature: string; fields: string[] };
/** What GET /dashboard/settings answers to someone who gets in. */
export type Dashboard = {
  user: { id: string; name: string; admin: boolean };
  areas: Area[];
  server: { name: string; members: number; online: number; roles: { id: string; name: string }[]; channels: { id: string; name: string; type: number }[] };
  values: Record<string, Values>;
  /** Why Discord didn't give us the settings of the server. */
  serverError?: string;
  /** Staff applications without a decision. */
  open: number;
  log: LogEntry[];
};
