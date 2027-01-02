import type { ShownCase, Status } from "./appeals.ts";
import { features, type Feature } from "./settings.ts";
import { website, type OwnFeature, type Site, type Values } from "./website.ts";

export type AnyFeature = Feature | OwnFeature;
/** The parts of the dashboard that show people and numbers instead of settings. */
export const places = ["applications", "leave", "appeals", "members", "messages", "support", "analytics", "audit"] as const;
export type Area = AnyFeature["area"] | (typeof places)[number];

/** Names the dashboard already uses for a section or a settings tab. #applications is the list, not the setting with that id. */
const dashboardNames = new Set<string>(["overview", "talks", "my-leave", "settings", "website", "bot", "server", "access", ...places]);

/** The hash that opens one setting. A name the dashboard already uses is linked as setting-<id>. */
export const settingHash = (id: string) => (dashboardNames.has(id) ? `setting-${id}` : id);

/** The setting a hash asks for. A section or tab name is not a setting, even when a setting has that id. */
export function settingId(hash: string) {
  if (hash.startsWith("setting-")) return hash.slice("setting-".length) || undefined;
  return hash && !dashboardNames.has(hash) ? hash : undefined;
}

/** Who can open the dashboard. Only administrators of the server can change this. */
export const access = {
  id: "access", area: "access", name: "Who gets in", about: "Administrators can always change everything.", icon: "lock",
  fields: [
    { id: "website", type: "roles", label: "Website", hint: "These roles can change the website, and the staff application form.", default: [] },
    { id: "bot", type: "roles", label: "Bot", hint: "These roles can change what the bot does. The staff application form is under Website.", default: [] },
    { id: "server", type: "roles", label: "Server", hint: "These roles can change our Discord server through the bot.", default: [] },
    { id: "applications", type: "roles", label: "Applications", hint: "These roles can read staff applications, with the personal answers. Deciding also needs Manage Server in Discord.", default: [] },
    { id: "leave", type: "roles", label: "Leave", hint: "These roles can read leave requests of staff and decide on them, here and in Discord.", default: [] },
    { id: "appeals", type: "roles", label: "Appeals", hint: "These roles can read appeals. Deciding also needs the permission in Discord to do the same thing, such as Ban Members for a ban.", default: [] },
    { id: "members", type: "roles", label: "Members", hint: "These roles see everyone in the server. What they can do there is what they can do in Discord.", default: [] },
    { id: "messages", type: "roles", label: "Post a message", hint: "These roles can post as the bot, in every channel they can see, also where they can’t write themselves.", default: [] },
    { id: "support", type: "roles", label: "Support", hint: "These roles can read and answer support chats from the website, once a person is asked for.", default: [] },
    { id: "analytics", type: "roles", label: "Analytics", hint: "These roles see the numbers.", default: [] },
    { id: "audit", type: "roles", label: "Audit log", hint: "These roles see everything staff did, also in the parts they can’t open, with the names of members it was about.", default: [] },
    { id: "staff", type: "roles", label: "Staff roles", hint: "Who counts as staff, and can open the dashboard to ask for leave. When empty, everyone with a role that can moderate or manage the server.", default: [] },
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

export type LogEntry = { id: number; at: string; name: string; area: Area; feature: string; fields: string[] };
/** A value in the audit log. Long ones are cut, and of a table it is the number of rows. */
export type Brief = string | number | boolean | string[];
/** What someone did: a sentence, or a setting with its value before and after. Older entries only have the id of the setting. */
export type AuditEntry = Omit<LogEntry, "fields"> & { fields: (string | [id: string, before: Brief, after: Brief])[] };
/** What GET /dashboard/audit answers, with the people and parts that have entries. */
export type Audit = { entries: AuditEntry[]; more: boolean; names: string[]; areas: Area[] };
/** What GET /dashboard/settings answers to someone who gets in. */
export type Dashboard = {
  user: { id: string; name: string; admin: boolean };
  areas: Area[];
  /** Whether they can ask for leave. Staff get in for that, also without any of the areas. */
  staff: boolean;
  server: { name: string; members: number; online: number; roles: { id: string; name: string }[]; channels: { id: string; name: string; type: number }[] };
  values: Record<string, Values>;
  /** Why Discord didn't give us the settings of the server. */
  serverError?: string;
  /** How many wait for a decision, only for the parts this person can open. */
  waiting: Partial<Record<"applications" | "leave" | "appeals" | "support", number>>;
  log: LogEntry[];
};

/** What someone can do with members, which is what their roles in Discord allow. */
export type Can = Record<"decide" | "approve" | "roles" | "timeout" | "kick" | "ban" | "fire", boolean>;

export type Person = { id: string; name: string; shown?: string; bot: boolean; joined: string; roles: string[]; staff: boolean; timeout?: string };
/** What GET /dashboard/members answers. */
export type Members = { members: Person[]; can: Can; /** Roles this person can give and take. */ give: string[] };

/** Someone who is banned. `until` is only there when the ban ends by itself. */
export type Banned = { id: string; name: string; shown?: string; reason: string | null; until: number | null };
/** What GET /dashboard/members?banned answers. */
export type Bans = { bans: Banned[] };

export type Case = ShownCase & { appeal: Status | null };

export type Application = { id: string; user: string; name: string; at: string; decision: string | null; role: string | null; by: string | null; edits: number; editAllowed: boolean; editRequest: { reason: string; at: number } | null };
/** What GET /dashboard/applications answers. */
export type Applications = { applications: Application[]; more: boolean; can: Can; give: string[] };
/** One open application after a scan. */
export type Scan = { id: string; name: string; role: string; verdict: "good" | "poor" | "unsure"; said: string; summary: string };
export type Answers = { answers: { name: string; value: string }[] | null; files: { name: string; size: number; url: string }[] };
/** What GET /dashboard/applications?chat= answers: the questions staff sent as the bot, and the applicant's DMs to the bot since they applied. Oldest first. */
/** One message in the chat with an applicant. `event` marks the bot's note that staff closed or opened the chat again. */
export type ChatMessage = {
  id: string; mine: boolean; event?: "closed" | "opened"; text: string; at: string; edited?: boolean;
  files: { name: string; url: string; image: boolean }[];
  reply?: { id: string; mine: boolean; text: string };
  reactions: { emoji: string; count: number; me: boolean }[];
  /** The staff member who sent a question. */
  by?: string;
  /** The picture of the staff member who sent it, only shown on the dashboard. */
  face?: string;
  /** On the note that closed the chat: who closed it, and the applicant's rating of 1 to 5. */
  closed?: { by: string; rating: number | null };
};
/** The newest note decides whether the chat is closed. `faces` are Discord's pictures of the bot and the applicant. */
/** `typing` is the tag in the news when they type. */
export type Chat = { name: string; typing: string; faces: { me: string; them: string }; decision: string | null; can: boolean; closed: boolean; messages: ChatMessage[] };
export const reactions = ["👍", "❤️", "😂", "👀", "✅", "🎉"];

export type Day = { day: string; members: number | null; visits: number; joined: number; applied: number };
/** What GET /dashboard/analytics answers. Oldest day first. */
export type Analytics = { members: number; online: number; staff: number | null; days: Day[]; since: string | null; decisions: Record<string, number>; cases: Record<string, number>; tickets: Record<string, number> };

/** What GET /dashboard/messages answers: where this person can post, whether announcements are on, and the role they can notify. */
export type Messages = { channels: { id: string; name: string }[]; announce: boolean; role: string | null };
/** The most characters in a message. Discord sets the ones for a text. */
export const limits = { title: 100, announcement: 3000, message: 2000, link: 500 };

/** What POST /dashboard/act takes. */
export type Action =
  /** Lets the AI read the open applications. It only recommends. */
  | { do: "scan" }
  | { do: "approve"; application: string; role: string; reason?: string }
  | { do: "deny"; application: string; again: boolean; reason?: string }
  | { do: "remove"; application: string }
  /** Allows or declines a request from the applicant to edit their application again. */
  | { do: "allowEdit" | "denyEdit"; application: string }
  /** Sends the applicant a question as the bot. */
  | { do: "ask"; application: string; text: string; reply?: string }
  /** Changes the text of a question the staff sent. */
  | { do: "edit"; application: string; message: string; text: string }
  /** Adds or removes the bot's reaction. Not in the audit log. */
  | { do: "react"; application: string; message: string; emoji: string; on: boolean }
  /** Closes the chat with an applicant, or opens it again. The bot tells them in their DMs. */
  | { do: "close" | "open"; application: string }
  /** Deletes a question the staff sent, in the applicant's DMs too. */
  | { do: "unsend"; application: string; message: string }
  /** Shows "typing…" in the applicant's DMs for about 10 seconds. Not in the audit log. */
  | { do: "typing"; application: string }
  | { do: "appeal"; appeal: number; accept: boolean; reason?: string }
  | { do: "leave"; leave: number; approve: boolean; reason?: string }
  | { do: "warn" | "timeout" | "untimeout" | "kick" | "unban"; user: string; minutes?: number; reason?: string }
  /** Without minutes it is for good. wipe: how many hours of their messages go too. */
  | { do: "ban"; user: string; minutes?: number; wipe?: number; reason?: string }
  /** Deletes a case. */
  | { do: "forget"; user: string; case: number }
  | { do: "give" | "take"; user: string; role: string }
  | { do: "fire"; user: string; role?: string; again: boolean; reason?: string };
