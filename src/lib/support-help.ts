import { site } from "./site";

export type Article = { id: string; topic: string; title: string; answer: string; href?: string };

/** General questions about Automata Devs. How to use one project is on that project’s page. */
export const articles: Article[] = [
  { id: "who", topic: "about", title: "What is Automata Devs?", answer: "Automata Devs is a game and software development community. We make bots, plugins, mods and apps for the places people already play, build and talk.", href: "/about" },
  { id: "projects", topic: "about", title: "Where can I find your projects?", answer: "They are listed on the projects page. Each project page says what it does, where it stands, and how to get it.", href: "/projects" },
  { id: "code", topic: "about", title: "Where is the source code?", answer: "On GitHub. Each project page links to its own code, so you can read what it does before you use it.", href: site.github },
  { id: "bug", topic: "about", title: "Where do I report a bug?", answer: "Open an issue on that project’s GitHub page, which is linked from the project page. You can also tell us in the support chat.", href: "/projects" },
  { id: "chat", topic: "help", title: "How does the support chat work?", answer: "Sign in with Discord. You don’t have to be in our server. An AI answers first and can be wrong. Ask for a person if it doesn’t help. Never send a password or a code." },
  { id: "discord", topic: "help", title: "Can I ask in Discord instead?", answer: "Yes. Join the server and ask there. The support chat on this page is for people who would rather not.", href: site.discord },
  { id: "email", topic: "help", title: "How do I email you?", answer: `Write to ${site.email}.`, href: `mailto:${site.email}` },
  { id: "join", topic: "community", title: "How do I join the Discord server?", answer: "Use the invite on the Join us page. On the server you can ask for help and talk to the people who make the projects.", href: "/join" },
  { id: "staff", topic: "community", title: "How do I join the staff team?", answer: "Staff roles are volunteer and unpaid. You apply on the staff page, and you need to be in our Discord server.", href: "/staff" },
  { id: "appeal", topic: "community", title: "I was warned, timed out, kicked or banned", answer: "You can appeal that decision on the appeals page. You can sign in there even if you are no longer in the server.", href: "/appeals" },
  { id: "account", topic: "website", title: "Do I need an account to use the website?", answer: "No. You can read every page without signing in. You sign in with Discord to use the support chat, apply for staff, appeal a decision, or save your settings." },
  { id: "status", topic: "website", title: "Is the website or the bot down?", answer: "The status page shows whether the website, the bot, Discord and the database are answering.", href: "/status" },
  { id: "data", topic: "website", title: "How do I get a copy of my data, or have it deleted?", answer: "Email us or message a moderator in Discord. Say whether you want a copy, a correction or a deletion, and give your Discord username. The privacy policy explains what we store.", href: "/privacy" },
];
