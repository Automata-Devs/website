import type { IconName } from "@/lib/icons";

export const site = {
  name: "Automata Devs",
  description: "Automata Devs makes bots, plugins, mods and apps for Discord, Roblox Studio, Android and the web.",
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

export const categories = ["Discord bots", "Android apps", "Roblox Studio plugins", "Websites"] as const;

export type Project = {
  slug: "team-chat" | "keykeep" | "cogwright" | "refract" | "nova-ai" | "github-releases";
  name: string;
  category: (typeof categories)[number];
  kind: string;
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
    category: "Roblox Studio plugins",
    kind: "Roblox Studio plugin",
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
    name: "Keykeep Authenticator",
    category: "Android apps",
    kind: "Android app",
    summary: "All your two-factor codes in one private app that works offline. No ads, no tracking and no account needed.",
    features: [
      { icon: "lock", title: "Locked on your phone", text: "Keys are encrypted on the device. Add fingerprint, face or screen lock on top." },
      { icon: "import", title: "Bring your codes along", text: "Import from Google Authenticator, Aegis, 2FAS, Bitwarden Authenticator, Ente Auth and andOTP." },
      { icon: "sync", title: "Sync if you want it", text: "An optional account syncs your devices. It is end-to-end encrypted, so only you can read your codes." },
      { icon: "language", title: "Twelve languages", text: "Keykeep follows your phone's language, or you pick one in Settings." },
    ],
    get: { icon: "download", label: "Download Keykeep", href: "https://keykeepapp.com" },
    status: "In beta.",
    needs: ["A phone with Android 7.0 or newer"],
    steps: ["Open keykeepapp.com on your Android phone and download the app.", "Open the file and allow your phone to install it. Play Protect may show a warning.", "Add your codes, then make a backup with Menu, Export codes."],
    privacy: "https://github.com/Automata-Devs/keykeep-authenticator/blob/main/PRIVACY.md",
    source: "https://github.com/Automata-Devs/keykeep-authenticator",
  },
  {
    slug: "cogwright",
    name: "Cogwright",
    category: "Discord bots",
    kind: "Discord bot",
    summary: "Moderation, everyday tools and levels for your Discord server, in one bot.",
    features: [
      { icon: "gavel", title: "Moderation with a paper trail", text: "Ban, kick, timeout and warn. Every action gets a numbered case and a line in your mod log." },
      { icon: "levels", title: "Levels and rewards", text: "Members earn XP, climb the leaderboard and unlock roles as they level up." },
      { icon: "welcome", title: "A warm welcome", text: "Welcome messages, an automatic role and panels where members pick their own roles." },
      { icon: "hidden", title: "Only what you can use", text: "Moderation and setup commands stay hidden from members without permission." },
    ],
    status: "In development.",
    needs: ["Our written permission", "Node.js 26 or newer", "Docker, or PostgreSQL 16 or newer", "Your own Discord application with the Server Members intent"],
    steps: ["Ask us for permission by email.", "Get the code from GitHub and fill in the settings file.", "Follow the setup steps in the README to start the database, add the commands and run the bot."],
    privacy: "https://github.com/Automata-Devs/cogwright/blob/main/PRIVACY.md",
    source: "https://github.com/Automata-Devs/cogwright",
  },
  {
    slug: "refract",
    name: "Refract",
    category: "Websites",
    kind: "Website",
    summary: "One page for everything you make. A link in bio for developers, artists, creators and gamers.",
    features: [
      { icon: "link", title: "One link", text: "Put your projects, socials and work on a single page and share that." },
      { icon: "style", title: "Yours to style", text: "An expressive page that looks like you, with a glass design system underneath." },
      { icon: "fast", title: "Fast and private", text: "Built to load quickly and to respect the people who visit." },
    ],
    get: { icon: "apply", label: "Join the waitlist", href: "https://refractbio.cc" },
    status: "Early beta.",
    needs: ["A web browser"],
    steps: ["Leave your email address on the waitlist at refractbio.cc.", "Wait for your invite."],
    privacy: "https://refractbio.cc/privacy",
    source: "https://github.com/Automata-Devs/refract",
  },
  {
    slug: "nova-ai",
    name: "Nova AI",
    category: "Discord bots",
    kind: "Discord bot",
    summary: "An AI assistant for Discord servers. It answers questions, looks things up and explains messages. You can also chat with it in a direct message or on its own page.",
    features: [
      { icon: "question", title: "Ask and look up", text: "Ask a question in the server, or have it search the internet and answer with links to the sources." },
      { icon: "messages", title: "Explain a message", text: "Right-click a message and choose Explain. Only you see the answer." },
      { icon: "lock", title: "Private in a server", text: "Every reply in a server is private. It reads a message only when someone asks." },
      { icon: "bot", title: "Chat on the web", text: "Sign in with Discord and chat in the browser. The chat stays in that browser." },
    ],
    get: { icon: "discord", label: "Add to Discord", href: "https://nova-ai.d3v-c.workers.dev/invite" },
    status: "Available now.",
    needs: ["A Discord account", "A server where you can add a bot, or a direct message"],
    steps: ["Add Nova AI to your server, or open its page.", "Use /ask, or right-click a message and choose Explain.", "Open the chat on its page if you would rather write in the browser."],
    privacy: "https://nova-ai.d3v-c.workers.dev/privacy",
    source: "https://github.com/Automata-Devs/nova-ai",
  },
  {
    slug: "github-releases",
    name: "GitHub Releases",
    category: "Discord bots",
    kind: "Discord bot",
    summary: "Watches GitHub repositories and posts new releases, deployments, tags and commits in a Discord channel you choose.",
    features: [
      { icon: "download", title: "Releases in Discord", text: "A new release is posted with its notes, a link to GitHub and buttons for the files." },
      { icon: "code", title: "More than releases", text: "A repository can also announce deployments, tags, commits, issues, merged pull requests and star milestones." },
      { icon: "settings", title: "Set up from Discord or the browser", text: "Server managers add repositories with /repo, or from the dashboard after signing in with Discord." },
      { icon: "search", title: "See the latest release", text: "/latest shows a repository’s latest release, with download buttons, only to the person who asked." },
    ],
    status: "Free and open source. You run it yourself.",
    needs: ["Node.js 22 or newer", "A Discord application and bot", "A GitHub token, if you want a higher rate limit or private repositories"],
    steps: ["Create a Discord bot and copy its token.", "Set the token in the bot’s settings and start it.", "In your server, set the announcement channel and add a repository with /repo add."],
    privacy: "https://github.com/D3veloperHac/GitHub-Releases/blob/main/PRIVACY.md",
    source: "https://github.com/D3veloperHac/GitHub-Releases",
  },
];
