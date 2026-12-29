import type { IconName } from "./icons";
import { roles } from "./roles.ts";

/**
 * Everything staff can change about the bot and the Discord server, as plain data.
 * The dashboard draws its forms from this list, worker/settings.ts checks and saves the values, and the bot reads them.
 */
export type Value = string | number | boolean | string[] | Row[];
export type Row = Record<string, string | number | boolean>;

export type Field = {
  id: string;
  label: string;
  hint?: string;
  required?: boolean;
} & (
  | { type: "toggle"; default: boolean }
  /** One line. `max` is in characters. */
  | { type: "text"; default: string; max: number }
  /** Several lines. With `mentions`, the text is for Discord and can mention members and channels. */
  | { type: "long"; default: string; max: number; mentions?: true }
  | { type: "number"; default: number; min: number; max: number }
  | { type: "choice"; default: string; options: readonly Option[] }
  | { type: "choices"; default: readonly string[]; options: readonly Option[] }
  /** A Discord id, or an empty string for none. `kinds` are Discord channel types; without it, text and announcement channels. */
  | { type: "channel"; default: string; kinds?: readonly number[] }
  | { type: "role"; default: string }
  | { type: "channels" | "roles"; default: readonly string[]; max?: number }
  /** Short lines of text. `max` is the number of lines and `length` the characters per line. */
  | { type: "list"; default: readonly string[]; max: number; length: number }
  /** A small table. Every row has a value for every column. */
  | { type: "rows"; default: readonly Row[]; max: number; columns: readonly Field[] }
);
export type Option = { value: string; label: string };

export type Feature = {
  id: string;
  /** "server" settings live in Discord itself, so they are read from and written to Discord. "website" is for what people use on the website. */
  area: "bot" | "server" | "website";
  name: string;
  about: string;
  icon: IconName;
  /** A feature that can be switched off has a toggle with the id "on" as its first field. */
  fields: readonly Field[];
};

const on = (value: boolean) => ({ id: "on", type: "toggle", label: "Switched on", default: value }) as const;

export const features = [
  {
    id: "profile", area: "bot", name: "Bot status", about: "What members see next to the bot in the member list.", icon: "bot",
    fields: [
      { id: "presence", type: "choice", label: "Status", default: "online", options: [{ value: "online", label: "Online" }, { value: "idle", label: "Idle" }, { value: "dnd", label: "Do not disturb" }] },
      { id: "text", type: "text", label: "Status text", hint: "Leave empty for none.", default: "", max: 128 },
    ],
  },
  {
    id: "applications", area: "website", name: "Staff applications", about: "The application form on the website, the AI review, and the decisions in Discord.", icon: "apply",
    fields: [
      on(true),
      { id: "channel", type: "channel", label: "Staff channel", hint: "New applications are posted here. Keep it private: they hold personal answers.", required: true, default: "" },
      { id: "roles", type: "choices", label: "Roles people can apply for", required: true, options: roles.map(({ name }) => ({ value: name, label: name })), default: roles.map(({ name }) => name) },
      { id: "closed", type: "long", label: "Message while closed", required: true, default: "We’re not looking for staff right now. Keep an eye on our Discord server to hear when that changes.", max: 300 },
      { id: "ai", type: "toggle", label: "Let the AI review applications", hint: "It reads the answers, not the files or the age answer, and says whether they look good enough.", default: true },
      { id: "tell", type: "choice", label: "DM application reviewers", hint: "Reviewers are the roles with access to Applications, the server owner and administrators. A person is needed when the AI is unsure, or when it couldn’t give a role.", default: "always", options: [
        { value: "always", label: "Every application" },
        { value: "unsure", label: "Only when a person is needed" },
        { value: "never", label: "Never" },
      ] },
      { id: "decide", type: "choice", label: "When the AI is sure", hint: "A recommendation leaves the application open. A decision approves the role they applied for, or denies them and lets them apply again.", default: "recommend", options: [
        { value: "recommend", label: "Only recommend" },
        { value: "deny", label: "Deny when it is not good enough" },
        { value: "both", label: "Approve or deny" },
      ] },
    ],
  },
  {
    id: "welcome", area: "bot", name: "Welcome", about: "Greets new members and gives them their first role once they agree to the rules and pass the bot check.", icon: "welcome",
    fields: [
      on(false),
      { id: "channel", type: "channel", label: "Welcome channel", hint: "Leave empty for no message.", default: "" },
      { id: "message", type: "long", label: "Welcome message", hint: "{user}, {name}, {server} and {count} are filled in.", default: "Good to have you here, {user}. You’re member number {count}.", max: 1000, mentions: true },
      { id: "roles", type: "roles", label: "Roles for new members", hint: "Given when someone agrees to the rules in Discord and passes the bot check, also while this is switched off. New members only see the other channels with these roles.", default: [], max: 5 },
      { id: "leave", type: "toggle", label: "Also say when someone leaves", default: false },
    ],
  },
  {
    id: "moderation", area: "bot", name: "Moderation", about: "Warnings, timeouts, kicks and bans, each with a numbered case.", icon: "gavel",
    fields: [
      on(true),
      { id: "channel", type: "channel", label: "Case channel", hint: "Every action is posted here. Leave empty to only save it.", default: "" },
      { id: "appeals", type: "channel", label: "Appeal channel", hint: "Appeals are decided here. Keep it private. Leave empty for the staff channel.", default: "" },
      { id: "dm", type: "toggle", label: "Tell members why in a DM", default: true },
      { id: "warnings", type: "number", label: "Warnings before an automatic timeout", hint: "Counts the last 30 days. 0 is never.", default: 3, min: 0, max: 20 },
      { id: "minutes", type: "number", label: "Length of that timeout in minutes", default: 60, min: 1, max: 40320 },
    ],
  },
  {
    id: "security", area: "bot", name: "Protection", about: "Stops raids, hacked accounts, and staff or bots that destroy the server.", icon: "shield",
    fields: [
      on(true),
      { id: "channel", type: "channel", label: "Alert channel", hint: "Keep it private. Leave empty for the case channel. The owner also gets serious alerts in a DM.", default: "" },
      { id: "trusted", type: "roles", label: "Trusted roles", hint: "People with these roles are never stopped. The owner never is.", default: [], max: 10 },
      { id: "deletes", type: "number", label: "Deleted channels and roles, and new webhooks, before I step in", hint: "In one minute, by the same person or bot. A person loses their staff roles and a bot is removed. 0 is never.", default: 5, min: 0, max: 50 },
      { id: "bans", type: "number", label: "Kicks and bans before I step in", hint: "In one minute, by the same person or bot. 0 is never.", default: 10, min: 0, max: 100 },
      { id: "permissions", type: "toggle", label: "Undo dangerous permissions", hint: "When someone gives Administrator to a role, or staff permissions to everyone.", default: true },
      { id: "bots", type: "toggle", label: "Only the owner and trusted roles can add bots", default: true },
      { id: "raid", type: "number", label: "New members in a minute that count as a raid", hint: "Invites are then paused for an hour. Nobody is removed. 0 is never.", default: 20, min: 0, max: 200 },
      { id: "age", type: "number", label: "Lowest age of a Discord account in days", hint: "Newer accounts are kicked and can come back later. 0 lets everyone in.", default: 0, min: 0, max: 365 },
      { id: "spam", type: "toggle", label: "Stop hacked accounts and spammers", hint: "Whoever posts the same link or file in 3 channels within a minute, or the same text in 4, gets a timeout of a day, and the messages are deleted.", default: true },
      { id: "ai", type: "toggle", label: "AI moderation", hint: "An AI reads what new members write. Spam, scams, sexual content, “check my bio” bait, hate and threats are deleted, with a timeout, and staff get an alert.", default: true },
      { id: "days", type: "number", label: "Members are new for this many days", hint: "The AI reads their messages for this long after they join. 0 is everyone, which uses up the daily AI quota sooner.", default: 7, min: 0, max: 365 },
    ],
  },
  {
    id: "reports", area: "bot", name: "Reports", about: "Members report a message to staff in private.", icon: "shield",
    fields: [
      on(true),
      { id: "channel", type: "channel", label: "Report channel", hint: "Reports only work once you choose a channel. Keep it private.", default: "" },
      { id: "role", type: "role", label: "Role to notify", default: "" },
    ],
  },
  {
    id: "tickets", area: "bot", name: "Tickets", about: "Private conversations between a member and the bot. An AI answers, and staff join when it can’t help.", icon: "messages",
    fields: [
      on(false),
      { id: "roles", type: "roles", label: "Roles that answer tickets", hint: "They are told when a ticket needs a person. Who takes it is added to the ticket.", default: [], max: 5 },
      { id: "ai", type: "toggle", label: "Let the AI answer first", hint: "It knows our projects, the website, the questions of the FAQ and the names and topics of the channels. The same AI answers the support chat on the website. When off, staff are told about every new ticket and every website chat.", default: true },
      { id: "reads", type: "channels", label: "Channels the AI learns from", hint: "It reads the last 10 messages there for each answer, such as your rules. Choose channels where only staff write. It never uses channels that new members can’t see.", default: [], max: 5 },
      { id: "channel", type: "channel", label: "Ticket channel", hint: "Staff take tickets here, and see who opened and closed one. Leave empty to only call them in the staff channel.", default: "" },
      { id: "title", type: "text", label: "Title of the panel", default: "Need a hand?", max: 100 },
      { id: "text", type: "long", label: "Text of the panel", default: "Open a ticket that only you and our bot can read. An AI answers first, and someone from our staff joins if it can’t help.", max: 1000, mentions: true },
      { id: "topics", type: "list", label: "Topics", hint: "What members choose from.", default: ["Question", "Bug in a project", "Partnership", "Something else"], max: 25, length: 80 },
    ],
  },
  {
    id: "leave", area: "bot", name: "Staff leave", about: "Staff ask for time off with /loa request or on the dashboard.", icon: "event",
    fields: [
      on(true),
      { id: "channel", type: "channel", label: "Leave channel", hint: "Requests are decided here. Everyone who sees the channel can read them. Leave empty for the staff channel.", default: "" },
    ],
  },
  {
    id: "suggestions", area: "bot", name: "Suggestions", about: "Members suggest something, others vote and staff decide.", icon: "idea",
    fields: [
      on(true),
      { id: "channel", type: "channel", label: "Suggestion channel", hint: "Suggestions only work once you choose a channel.", default: "" },
      { id: "thread", type: "toggle", label: "Start a thread under each suggestion", default: true },
    ],
  },
  {
    id: "levels", area: "bot", name: "Levels", about: "Members earn XP by chatting and unlock roles.", icon: "levels",
    fields: [
      on(false),
      { id: "xp", type: "number", label: "XP per message", hint: "On average: each message gives a quarter more or less. Counts at most once a minute, and every level needs more than the one before.", default: 20, min: 1, max: 100 },
      { id: "say", type: "choice", label: "When someone levels up", default: "here", options: [{ value: "here", label: "Say it in the same channel" }, { value: "channel", label: "Say it in the level channel" }, { value: "nowhere", label: "Say nothing" }] },
      { id: "channel", type: "channel", label: "Level channel", default: "" },
      { id: "ignored", type: "channels", label: "Channels without XP", default: [], max: 25 },
      { id: "rewards", type: "rows", label: "Role rewards", default: [], max: 25, columns: [
        { id: "level", type: "number", label: "Level", default: 5, min: 1, max: 500 },
        { id: "role", type: "role", label: "Role", required: true, default: "" },
      ] },
    ],
  },
  {
    id: "rolemenu", area: "bot", name: "Role menu", about: "Members pick their own roles from a menu.", icon: "roles",
    fields: [
      on(true),
      { id: "title", type: "text", label: "Title", default: "Pick your roles", max: 100 },
      { id: "text", type: "long", label: "Text", default: "Choose what you want to hear about. You can change it at any time.", max: 1000, mentions: true },
      { id: "single", type: "toggle", label: "Only one role at a time", default: false },
      { id: "roles", type: "rows", label: "Roles", hint: "Roles with staff permissions are refused.", default: [], max: 25, columns: [
        { id: "role", type: "role", label: "Role", required: true, default: "" },
        { id: "label", type: "text", label: "Name in the menu", required: true, default: "", max: 80 },
        { id: "about", type: "text", label: "Description", default: "", max: 100 },
      ] },
    ],
  },
  {
    id: "giveaways", area: "bot", name: "Giveaways", about: "Giveaways with a join button and random winners.", icon: "gift",
    fields: [on(true), { id: "role", type: "role", label: "Role to notify", default: "" }],
  },
  {
    id: "announcements", area: "bot", name: "Announcements", about: "Staff post a designed announcement with /announce.", icon: "promote",
    fields: [on(true), { id: "role", type: "role", label: "Role to notify", hint: "Staff choose for each announcement whether to notify it.", default: "" }],
  },
  {
    id: "releases", area: "bot", name: "Project updates", about: "Posts new GitHub releases of our projects.", icon: "download",
    fields: [
      on(false),
      { id: "channel", type: "channel", label: "Channel", hint: "Checked every 15 minutes.", default: "" },
      { id: "role", type: "role", label: "Role to notify", default: "" },
    ],
  },
  {
    id: "starboard", area: "bot", name: "Starboard", about: "Messages with enough stars get a place of honour.", icon: "star",
    fields: [
      on(false),
      { id: "channel", type: "channel", label: "Starboard channel", default: "" },
      { id: "stars", type: "number", label: "Stars needed", default: 3, min: 1, max: 100 },
      { id: "ignored", type: "channels", label: "Channels that don’t count", hint: "Private channels never count.", default: [], max: 25 },
    ],
  },
  {
    id: "faq", area: "bot", name: "Answers", about: "Ready-made answers for /faq.", icon: "question",
    fields: [
      on(true),
      { id: "answers", type: "rows", label: "Questions and answers", max: 50, columns: [
        { id: "question", type: "text", label: "Question", required: true, default: "", max: 100 },
        { id: "answer", type: "long", label: "Answer", required: true, default: "", max: 1500, mentions: true },
      ], default: [
        { question: "How do I join the staff team?", answer: "Apply on our website: https://automata-devs.d3v-c.workers.dev/staff" },
        { question: "Where can I find your projects?", answer: "Use /projects, or look at https://automata-devs.d3v-c.workers.dev" },
        { question: "Where is the source code?", answer: "On GitHub: https://github.com/Automata-Devs" },
      ] },
    ],
  },
  {
    id: "tools", area: "bot", name: "Everyday tools", about: "Reminders, polls and away messages.", icon: "clock",
    fields: [
      { id: "reminders", type: "toggle", label: "Reminders", default: true },
      { id: "polls", type: "toggle", label: "Polls", default: true },
      { id: "afk", type: "toggle", label: "Away messages", hint: "With /afk, the bot tells people who mention a member that they’re away, until that member writes again.", default: true },
    ],
  },
  {
    id: "log", area: "bot", name: "Server log", about: "Keeps staff up to date about what changes in the server.", icon: "code",
    fields: [
      on(false),
      { id: "channel", type: "channel", label: "Log channel", default: "" },
      { id: "events", type: "choices", label: "What to log", default: ["members", "moderation", "roles", "channels", "server"], options: [
        { value: "members", label: "Members joining and leaving" },
        { value: "moderation", label: "Kicks, bans and timeouts" },
        { value: "roles", label: "Roles" },
        { value: "channels", label: "Channels and threads" },
        { value: "server", label: "Server settings, emojis, webhooks and bots" },
      ] },
    ],
  },
  {
    id: "server", area: "server", name: "Server settings", about: "The settings of the Discord server itself.", icon: "discord",
    fields: [
      { id: "name", type: "text", label: "Server name", required: true, default: "Automata Devs", max: 100 },
      { id: "description", type: "long", label: "Description", hint: "Shown in invites. Discord only uses it in Community servers.", default: "", max: 300 },
      { id: "verification", type: "choice", label: "Who can chat", default: "1", options: [
        { value: "0", label: "Everyone" }, { value: "1", label: "Accounts with a confirmed email address" }, { value: "2", label: "Also on Discord for 5 minutes" },
        { value: "3", label: "Also in this server for 10 minutes" }, { value: "4", label: "Also with a confirmed phone number" },
      ] },
      { id: "filter", type: "choice", label: "Scan images for sensitive content", default: "2", options: [{ value: "0", label: "Never" }, { value: "1", label: "From members without a role" }, { value: "2", label: "From everyone" }] },
      { id: "notifications", type: "choice", label: "Default notifications", default: "1", options: [{ value: "0", label: "All messages" }, { value: "1", label: "Only mentions" }] },
      { id: "system", type: "channel", label: "System messages channel", default: "" },
      { id: "afk", type: "channel", label: "Inactive voice channel", kinds: [2], default: "" },
    ],
  },
  {
    id: "automod", area: "server", name: "AutoMod", about: "Discord blocks these messages before anyone sees them.", icon: "blocked",
    fields: [
      { id: "spam", type: "toggle", label: "Block spam", default: false },
      { id: "invites", type: "toggle", label: "Block invites to other servers", default: false },
      { id: "links", type: "toggle", label: "Block scam links", hint: "Fake Discord, Steam and Roblox addresses, free Nitro, links that hide where they go, and links that log IP addresses.", default: false },
      { id: "bait", type: "toggle", label: "Block “check my bio” bait", hint: "Messages that send people to a profile, such as “check my bi0” or “link in bio”, also written with numbers. The sender gets a timeout of an hour.", default: false },
      { id: "profiles", type: "toggle", label: "Block bad member profiles", hint: "Names with invites or sexual words, such as nsfw, 18+ or onlyfans. Those members can’t write or talk until they change it.", default: false },
      { id: "secrets", type: "toggle", label: "Block leaked tokens and keys", hint: "Bot tokens, webhook addresses, GitHub and AWS keys and private keys, which others could abuse.", default: false },
      { id: "presets", type: "choices", label: "Block words Discord knows", default: [], options: [{ value: "1", label: "Swearing" }, { value: "2", label: "Sexual content" }, { value: "3", label: "Slurs" }] },
      { id: "words", type: "list", label: "Block these words", hint: "Use * for any ending, such as scam*.", default: [], max: 200, length: 60 },
      { id: "mentions", type: "number", label: "Most mentions in one message", hint: "0 is no limit.", default: 0, min: 0, max: 50 },
      { id: "channel", type: "channel", label: "Tell staff in", default: "" },
      { id: "roles", type: "roles", label: "Roles that are never blocked", default: [], max: 20 },
    ],
  },
] as const satisfies readonly Feature[];

type Features = typeof features;
export type FeatureId = Features[number]["id"];
type Kind<F> = F extends { type: "toggle" } ? boolean : F extends { type: "number" } ? number
  : F extends { type: "choices" | "channels" | "roles" | "list" } ? string[]
  : F extends { type: "rows"; columns: infer C extends readonly Field[] } ? { [K in C[number] as K["id"]]: Kind<K> }[] : string;
/** The values of every feature, with the types that belong to its fields. */
export type Settings = { [F in Features[number] as F["id"]]: { [K in F["fields"][number] as K["id"]]: Kind<K> } };

export const defaults = (feature: Feature) => Object.fromEntries(feature.fields.map((field) => [field.id, structuredClone(field.default)])) as Record<string, Value>;

const snowflake = /^\d{17,20}$/;

/** The value as it may be saved, or a sentence about what is wrong with it. */
function read(field: Field, value: unknown): { value: Value } | { error: string } {
  const wrong = (why: string) => ({ error: `${field.label}: ${why}` });
  const many = (max: number, ok: (item: string) => boolean) => {
    if (!Array.isArray(value) || !value.every((item) => typeof item === "string" && ok(item))) return wrong("one of these can’t be used.");
    const items = [...new Set(value as string[])];
    if (field.required && !items.length) return wrong("choose at least one.");
    return items.length > max ? wrong(`use at most ${max}.`) : { value: items };
  };
  switch (field.type) {
    case "toggle": return typeof value === "boolean" ? { value } : wrong("choose on or off.");
    case "number": return Number.isInteger(value) && (value as number) >= field.min && (value as number) <= field.max ? { value: value as number } : wrong(`use a whole number from ${field.min} to ${field.max}.`);
    case "text": case "long": {
      if (typeof value !== "string") return wrong("write some text.");
      const text = field.type === "text" ? value.replace(/\s+/g, " ").trim() : value.trim();
      if (field.required && !text) return wrong("this can’t be empty.");
      return text.length > field.max ? wrong(`use at most ${field.max} characters.`) : { value: text };
    }
    case "choice": return field.options.some((o) => o.value === value) ? { value: value as string } : wrong("choose one from the list.");
    case "choices": return many(field.options.length, (item) => field.options.some((o) => o.value === item));
    case "channel": case "role":
      if (value === "") return field.required ? wrong("choose one.") : { value };
      return typeof value === "string" && snowflake.test(value) ? { value } : wrong("choose one from the list.");
    case "channels": case "roles": return many(field.max ?? 25, (item) => snowflake.test(item));
    case "list": {
      if (Array.isArray(value)) value = value.map((item) => (typeof item === "string" ? item.trim() : item)).filter((item) => item !== "");
      return many(field.max, (item) => item.length <= field.length);
    }
    case "rows": {
      if (!Array.isArray(value)) return wrong("this isn’t a list.");
      if (value.length > field.max) return wrong(`use at most ${field.max}.`);
      const rows: Row[] = [];
      for (const [i, row] of value.entries()) {
        const checked = check(field.columns, row);
        if ("error" in checked) return wrong(`row ${i + 1}, ${checked.error}`);
        rows.push(checked.values as Row);
      }
      return { value: rows };
    }
  }
}

/** Checks a whole form. Fields that are missing count as wrong, unknown ones are dropped. */
export function check(fields: readonly Field[], sent: unknown): { values: Record<string, Value> } | { error: string } {
  const values: Record<string, Value> = {};
  for (const field of fields) {
    const result = read(field, (Object(sent) as Record<string, unknown>)[field.id]);
    if ("error" in result) return result;
    values[field.id] = result.value;
  }
  return { values };
}
