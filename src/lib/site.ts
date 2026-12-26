import type { IconName } from "@/lib/icons";

export const site = {
  name: "Automata Devs",
  description: "Automata Devs is a software team and community. We make bots, plugins and apps for Discord, Roblox Studio, Android and the web.",
  github: "https://github.com/Automata-Devs",
  discord: "https://discord.gg/P9Qb2SzSaU",
  rules: "https://discord.com/channels/1564206080894967919/1580862591780003920",
  email: "automatadevs@gmail.com",
  socials: [
    { icon: "instagram", name: "Instagram", href: "https://www.instagram.com/automatadevs" },
    { icon: "x", name: "X (Twitter)", href: "https://x.com/AutomataDevs" },
    { icon: "youtube", name: "YouTube", href: "https://youtube.com/@AutomataDevs" },
  ] satisfies { icon: IconName; name: string; href: string }[],
  /** Change this when the site gets its own domain, and ORIGIN in wrangler.jsonc with it. */
  url: "https://automata-devs.d3v-c.workers.dev",
};

/** Where our software runs. The order is the order of the filters on /projects. */
export const platforms = [
  { id: "discord", name: "Discord", icon: "discord", what: "Bots that moderate, welcome and look after a server." },
  { id: "roblox", name: "Roblox Studio", icon: "robloxstudio", what: "Plugins for the people who build games together." },
  { id: "android", name: "Android", icon: "android", what: "Apps for your phone that keep your things private." },
  { id: "web", name: "The web", icon: "browser", what: "Websites and services that open in any browser." },
] as const satisfies { id: string; name: string; icon: IconName; what: string }[];
export type Platform = (typeof platforms)[number]["id"];

/** Where a project stands, as a short label with a coloured dot. The words staff can change are in `status`. */
export const stages = {
  available: { label: "Available", tone: "#3ddc97" },
  testing: { label: "Test version", tone: "#ffc24b" },
  "self-hosted": { label: "Run it yourself", tone: "#00abff" },
  development: { label: "In development", tone: "#b18cff" },
} as const;
export type Stage = keyof typeof stages;

export type Project = {
  slug: "team-chat" | "keykeep" | "cogwright" | "refract";
  name: string;
  kind: string;
  platform: Platform;
  stage: Stage;
  /** The project's own colour: only for the light behind its icon and the line on its page. */
  tint: string;
  /** What the licence lets you do, in a few words, and the licence itself. */
  licence: { name: string; href: string };
  website?: string;
  changelog?: string;
  docs?: { label: string; href: string };
  terms?: string;
  summary: string;
  features: { icon: IconName; title: string; text: string }[];
  /** The main button. Left out while there is nothing to get yet. */
  get?: { icon: IconName; label: string; href: string };
  /** Where the project stands, shown above the buttons. */
  status: string;
  needs: string[];
  /** How to start, in order. */
  steps: string[];
  privacy: string;
  source: string;
};

// Every claim here comes from the project's own README.
export const projects: Project[] = [
  {
    slug: "team-chat",
    name: "Team Chat",
    kind: "Roblox Studio plugin",
    platform: "roblox",
    stage: "available",
    tint: "#00abff",
    licence: { name: "Source available", href: "https://github.com/Automata-Devs/team-chat-plugin/blob/main/LICENSE.md" },
    changelog: "https://github.com/Automata-Devs/team-chat-plugin/blob/main/CHANGELOG.md",
    docs: { label: "Guide to making bots", href: "https://github.com/Automata-Devs/team-chat-plugin/blob/main/docs/BOTS.md" },
    terms: "https://github.com/Automata-Devs/team-chat-plugin/blob/main/TERMS.md",
    summary: "Talk to the people building with you without leaving Roblox Studio. The chat is pinned to the game and saved with it.",
    features: [
      { icon: "messages", title: "A real chat", text: "Direct messages, replies, mentions, polls, images, GIFs, audio and link previews." },
      { icon: "point", title: "Point at anything", text: "Tag an object in the place with # and your team knows which one you mean." },
      { icon: "bot", title: "Bots you can make", text: "Build your own chat bots in Studio, or run them on your own server." },
      { icon: "language", title: "Six languages", text: "English, Dutch, German, Spanish, French and Portuguese." },
    ],
    get: { icon: "store", label: "Get it on the Creator Store", href: "https://create.roblox.com/store/asset/78044069343761" },
    status: "Available now.",
    needs: ["Roblox Studio", "Team Create, if you want to chat with others in the same place"],
    steps: ["Get the plugin on the Creator Store, or take the .rbxm file from the latest release on GitHub.", "Open your place in Roblox Studio.", "Click Chat in the Plugins tab to open it."],
    privacy: "https://github.com/Automata-Devs/team-chat-plugin/blob/main/PRIVACY.md",
    source: "https://github.com/Automata-Devs/team-chat-plugin",
  },
  {
    slug: "keykeep",
    name: "Keykeep",
    kind: "Android app",
    platform: "android",
    stage: "testing",
    tint: "#3ddc97",
    licence: { name: "All rights reserved", href: "https://github.com/Automata-Devs/keykeep-authenticator/blob/main/LICENSE" },
    website: "https://keykeepapp.com",
    changelog: "https://github.com/Automata-Devs/keykeep-authenticator/blob/main/CHANGELOG.md",
    terms: "https://github.com/Automata-Devs/keykeep-authenticator/blob/main/TERMS.md",
    summary: "All your two-factor codes in one private app that works offline. No ads, no tracking and no account needed.",
    features: [
      { icon: "lock", title: "Locked on your phone", text: "Keys are encrypted on the device. Add fingerprint, face or screen lock on top." },
      { icon: "import", title: "Bring your codes along", text: "Import from Google Authenticator, Aegis, 2FAS, Bitwarden Authenticator, Ente Auth and andOTP." },
      { icon: "sync", title: "Sync if you want it", text: "An optional account syncs your devices. It is end-to-end encrypted, so only you can read your codes." },
      { icon: "language", title: "Twelve languages", text: "Keykeep follows your phone's language, or you pick one in Settings." },
    ],
    get: { icon: "download", label: "Download the Android app", href: "https://github.com/Automata-Devs/keykeep-authenticator/releases/latest" },
    status: "Still a 0.x test version. Keep the backup codes of your accounts somewhere safe outside the app.",
    needs: ["A phone with Android 7.0 or newer"],
    steps: ["Download the APK file from the latest release on GitHub. The release notes have its SHA-256 checksum, so you can check the file.", "Open the file and allow your phone to install it. Play Protect may show a warning, because this is a test version.", "Add your codes, then make a backup with Menu, Export codes."],
    privacy: "https://github.com/Automata-Devs/keykeep-authenticator/blob/main/PRIVACY.md",
    source: "https://github.com/Automata-Devs/keykeep-authenticator",
  },
  {
    slug: "cogwright",
    name: "Cogwright",
    kind: "Discord bot",
    platform: "discord",
    stage: "self-hosted",
    tint: "#ffb547",
    licence: { name: "All rights reserved", href: "https://github.com/Automata-Devs/cogwright/blob/main/LICENSE" },
    terms: "https://github.com/Automata-Devs/cogwright/blob/main/TERMS.md",
    summary: "Moderation, everyday tools and levels for your Discord server, in one bot.",
    features: [
      { icon: "gavel", title: "Moderation with a paper trail", text: "Ban, kick, timeout and warn. Every action gets a numbered case and a line in your mod log." },
      { icon: "levels", title: "Levels and rewards", text: "Members earn XP, climb the leaderboard and unlock roles as they level up." },
      { icon: "welcome", title: "A warm welcome", text: "Welcome messages, an automatic role and panels where members pick their own roles." },
      { icon: "hidden", title: "Only what you can use", text: "Moderation and setup commands stay hidden from members without permission." },
    ],
    status: "You run it yourself. There is no public bot to invite, and the licence asks for our written permission first.",
    needs: ["Our written permission", "Node.js 26 or newer", "Docker, or PostgreSQL 16 or newer", "Your own Discord application with the Server Members intent"],
    steps: ["Ask us for permission by email.", "Get the code from GitHub and fill in the settings file.", "Follow the setup steps in the README to start the database, add the commands and run the bot."],
    privacy: "https://github.com/Automata-Devs/cogwright/blob/main/PRIVACY.md",
    source: "https://github.com/Automata-Devs/cogwright",
  },
  {
    slug: "refract",
    name: "Refract",
    kind: "Website",
    platform: "web",
    stage: "development",
    tint: "#b18cff",
    licence: { name: "All rights reserved", href: "https://github.com/Automata-Devs/refract/blob/main/LICENSE" },
    website: "https://refractbio.cc",
    summary: "One page for everything you make. A link in bio for developers, artists, creators and gamers.",
    features: [
      { icon: "link", title: "One link", text: "Put your projects, socials and work on a single page and share that." },
      { icon: "style", title: "Yours to style", text: "An expressive page that looks like you, with a glass design system underneath." },
      { icon: "fast", title: "Fast and private", text: "Built to load quickly and to respect the people who visit." },
    ],
    get: { icon: "apply", label: "Join the waitlist", href: "https://refractbio.cc" },
    status: "Still in development. You can join the waitlist.",
    needs: ["A web browser"],
    steps: ["Leave your email address on the waitlist.", "Wait for your invite."],
    privacy: "https://refractbio.cc/privacy",
    source: "https://github.com/Automata-Devs/refract",
  },
];
