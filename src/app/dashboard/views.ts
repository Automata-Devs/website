import type { Area } from "@/lib/dashboard";
import type { IconName } from "@/lib/icons";

export type View = "overview" | "my-leave" | "talks" | "settings" | Area;

/** Every part of the dashboard: its name in the menu and above the page, and one line about it. */
export const views: Record<View, { label: string; icon: IconName; about: string }> = {
  overview: { label: "Overview", icon: "home", about: "What needs you, and how the server is doing." },
  applications: { label: "Applications", icon: "apply", about: "People who want to join the staff team." },
  leave: { label: "Leave requests", icon: "pending", about: "Staff who ask for time off." },
  appeals: { label: "Appeals", icon: "gavel", about: "People who think a warning, timeout, kick or ban was wrong." },
  support: { label: "Support", icon: "question", about: "People who asked for help on the website. The AI answers first, and you join when it can’t." },
  members: { label: "Members", icon: "people", about: "Everyone in the server, who is staff, and who is banned." },
  messages: { label: "Post a message", icon: "promote", about: "Write in a channel of the server as the bot." },
  analytics: { label: "Analytics", icon: "poll", about: "How the website and the server are growing." },
  talks: { label: "Your chats", icon: "messages", about: "People who wrote to you on the website. Only you and they can read a chat, and it is not sent to Discord." },
  "my-leave": { label: "Your leave", icon: "event", about: "Need some time off? Tell us when and why. You see the answer here, and our bot messages you too." },
  settings: { label: "Settings", icon: "settings", about: "Change the website, the bot, the Discord server and who can open what." },
  audit: { label: "Audit log", icon: "list", about: "What staff did on the dashboard and with the bot. Entries stay for 90 days." },
  website: { label: "Website", icon: "style", about: "The words, links and projects on the website, and the staff application." },
  bot: { label: "Bot", icon: "bot", about: "What the bot does in the server." },
  server: { label: "Server", icon: "discord", about: "The settings of the Discord server itself." },
  access: { label: "Access", icon: "lock", about: "Which roles can open what here." },
};

/** The menu, by what people come to do. */
export const groups: { title?: string; views: View[] }[] = [
  { views: ["overview"] },
  { title: "Needs an answer", views: ["applications", "leave", "appeals", "support"] },
  { title: "Server", views: ["members", "messages", "analytics"] },
  { title: "Yours", views: ["talks", "my-leave"] },
  { title: "Manage", views: ["settings", "audit"] },
];

/** The parts of Settings, which are one entry in the menu. */
export const settings: Area[] = ["website", "bot", "server", "access"];
export const isSettings = (view: View) => view === "settings" || (settings as View[]).includes(view);
