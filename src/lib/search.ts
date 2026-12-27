import { habits } from "@/components/about-sections";
import { clauseId } from "@/components/legal";
import { questions, roleQuestions, terms as staffTerms } from "./application";
import { all, settingHash } from "./dashboard";
import type { IconName } from "./icons";
import { legalSearch } from "./legal-search";
import { roles } from "./roles";
import { projects, site } from "./site";
import { articles } from "./support-help";

/** `inside` hits are part of a page, so an empty search leaves them out. */
export type Hit = { title: string; href: string; icon: IconName; words: string; where?: string; inside?: true };

const pages: Hit[] = [
  { title: "Home", href: "/", icon: "home", words: `start main front page ${site.description}` },
  { title: "Projects", href: "/projects", icon: "code", words: "work bots plugins apps mods discord websites android" },
  { title: "About", href: "/about", icon: "people", words: "who we are team contributors contact email how we work Automata Devs is a game and software dev community. We make bots, plugins, mods and apps for the places people already play, build and talk." },
  { title: "Join us", href: "/join", icon: "welcome", words: "discord server community invite On our Discord server you can ask for help with our projects and talk to the people who make them." },
  { title: "News", href: "/news", icon: "promote", words: "announcements updates releases versions" },
  { title: "Support", href: "/support", icon: "question", words: "help customer support chat assistant ticket question problem bug" },
  { title: "Status", href: "/status", icon: "fast", words: "online down uptime bot website database discord applications releases working operational outage" },
  { title: "Settings", href: "/settings", icon: "settings", words: "account profile discord display name pronouns appearance theme dark text size spacing links header clock time privacy sign out logout" },
  { title: "Staff roles", href: "/roles", icon: "roles", words: "staff jobs positions" },
  { title: "Staff application", href: "/staff", icon: "apply", words: "apply form become staff application status" },
  { title: "Appeals", href: "/appeals", icon: "gavel", words: "warning timeout kick ban appeal decision moderation Sign in with the Discord account that was moderated. Say why the decision is wrong. Staff look at it again." },
  { title: "Impressum", href: "/impressum", icon: "link", words: "legal imprint contact" },
  { title: "Privacy", href: "/privacy", icon: "lock", words: "privacy data cookies gdpr avg" },
  { title: "Terms", href: "/terms", icon: "edit", words: "terms of service rules legal" },
  { title: "Chat", href: "/chat", icon: "messages", words: "private conversation message staff Sign in with Discord to talk with someone on the team. The chat stays on this website.", inside: true },
  { title: "Verify", href: "/verify", icon: "check", words: "rules bot check new member join server", inside: true },
];

const settings: Hit[] = [
  { title: "Display name", href: "/settings#profile", icon: "settings", words: "profile username Leave it empty to use your Discord username.", where: "Settings", inside: true },
  { title: "Pronouns", href: "/settings#profile", icon: "settings", words: "they them Shown on the About page when you are listed.", where: "Settings", inside: true },
  { title: "Look", href: "/settings#appearance", icon: "settings", words: "cream ink dark theme device appearance", where: "Settings", inside: true },
  { title: "Text", href: "/settings#appearance", icon: "settings", words: "size large bigger appearance", where: "Settings", inside: true },
  { title: "Spacing", href: "/settings#appearance", icon: "settings", words: "compact sections appearance", where: "Settings", inside: true },
  { title: "Links", href: "/settings#appearance", icon: "settings", words: "underlined hover appearance", where: "Settings", inside: true },
  { title: "Header", href: "/settings#appearance", icon: "settings", words: "name picture shown hidden appearance", where: "Settings", inside: true },
  { title: "Clock", href: "/settings#appearance", icon: "settings", words: "24 hours 12 hours time", where: "Settings", inside: true },
  { title: "Motion", href: "/settings#appearance", icon: "settings", words: "less motion still animation", where: "Settings", inside: true },
  { title: "Contrast", href: "/settings#appearance", icon: "settings", words: "high contrast appearance", where: "Settings", inside: true },
  { title: "Width", href: "/settings#appearance", icon: "settings", words: "wide pages appearance", where: "Settings", inside: true },
  { title: "About page", href: "/settings#privacy", icon: "settings", words: "listed privacy staff list hidden shown", where: "Settings", inside: true },
  { title: "Messages", href: "/settings#privacy", icon: "settings", words: "chat privacy open closed", where: "Settings", inside: true },
];

const fieldWords = (fields: readonly { label: string; hint?: string; options?: readonly { label: string }[]; columns?: readonly { label: string; hint?: string }[] }[]) =>
  fields.flatMap((field) => [field.label, field.hint ?? "", ...(field.options?.map((option) => option.label) ?? []), ...(field.columns?.flatMap((column) => [column.label, column.hint ?? ""]) ?? [])]).join(" ");

const asks = [...questions.you, ...questions.role, ...Object.values(questions.byRole).flat(), ...questions.shared, ...roles.map((role) => roleQuestions(role.name)[0])];

const pageOf = { Privacy: "/privacy", Terms: "/terms", Impressum: "/impressum" } as const;

/** Everything the website search can find, apart from news and people, which are loaded when search opens. */
export const siteHits = (staff: boolean): Hit[] => [
  ...pages,
  ...projects.flatMap((project) => [
    { title: project.name, href: `/projects/${project.slug}`, icon: project.slug, words: `${project.kind} ${project.summary} ${project.status} ${project.needs.join(" ")} ${project.steps.join(" ")} ${project.get?.label ?? ""}`, where: "Projects", inside: true as const },
    ...project.features.map((feature) => ({ title: feature.title, href: `/projects/${project.slug}`, icon: feature.icon, words: feature.text, where: project.name, inside: true as const })),
  ]),
  ...roles.map((role) => ({ title: role.name, href: "/roles", icon: role.icon, words: `staff role ${role.was ?? ""} ${role.about} ${[...(role.job ?? []), ...role.need, ...role.expect].join(" ")}`, where: "Staff roles", inside: true as const })),
  ...articles.map((article) => ({ title: article.title, href: `/support#${article.id}`, icon: "question" as const, words: article.answer, where: "Support", inside: true as const })),
  ...settings,
  { title: "How we work", href: "/about#work", icon: "people", words: habits.map((habit) => `${habit.title} ${String(habit.text)}`).join(" "), where: "About", inside: true },
  ...habits.map((habit) => ({ title: habit.title, href: "/about#work", icon: habit.icon, words: String(habit.text), where: "About", inside: true as const })),
  { title: "The team", href: "/about#team", icon: "people", words: "staff who runs the server", where: "About", inside: true },
  { title: "Contributors", href: "/about#contributors", icon: "people", words: "github commits repositories", where: "About", inside: true },
  ...legalSearch.map((clause) => ({ title: clause.title, href: `${pageOf[clause.page as keyof typeof pageOf]}#${clause.href.includes("#") ? clause.href.slice(clause.href.indexOf("#") + 1) : clauseId(clause.title)}`, icon: clause.icon, words: clause.text, where: clause.page, inside: true as const })),
  ...asks.map((question) => ({ title: question.ask, href: "/staff/form", icon: "apply" as const, words: `${"hint" in question ? question.hint ?? "" : ""} ${"options" in question ? (question.options ?? []).join(" ") : ""}`, where: "Staff application", inside: true as const })),
  ...staffTerms.map((line) => ({ title: line, href: "/staff", icon: "apply" as const, words: "staff terms", where: "Staff application", inside: true as const })),
  ...(staff ? [
    { title: "Dashboard", href: "/settings#staff", icon: "settings" as const, words: "staff overview applications messages last part", where: "Settings", inside: true as const },
    { title: "Posting", href: "/settings#staff", icon: "settings" as const, words: "ask before posting staff bot confirm", where: "Settings", inside: true as const },
    { title: "Staff dashboard", href: "/dashboard", icon: "lock" as const, words: "overview applications leave appeals members messages support analytics audit settings", where: "Staff", inside: true as const },
    { title: "Applications", href: "/dashboard#applications", icon: "apply" as const, words: "staff who wants to join", where: "Staff dashboard", inside: true as const },
    { title: "Leave requests", href: "/dashboard#leave", icon: "pending" as const, words: "staff time off", where: "Staff dashboard", inside: true as const },
    { title: "Members", href: "/dashboard#members", icon: "people" as const, words: "server banned moderate", where: "Staff dashboard", inside: true as const },
    { title: "Analytics", href: "/dashboard#analytics", icon: "poll" as const, words: "website server numbers growth", where: "Staff dashboard", inside: true as const },
    { title: "Audit log", href: "/dashboard#audit", icon: "list" as const, words: "what staff did", where: "Staff dashboard", inside: true as const },
    ...all.map((feature) => ({ title: feature.name, href: `/dashboard#${settingHash(feature.id)}`, icon: feature.icon, words: `${feature.about} ${fieldWords(feature.fields)}`, where: "Staff dashboard", inside: true as const })),
  ] : []),
];

const plain = (text: string) => text.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

/** Every word typed must be in the title or the text. A match in the title comes first. */
export function find(query: string, hits: Hit[]) {
  const asked = plain(query).split(/\s+/).filter(Boolean);
  if (!asked.length) return hits.filter((hit) => !hit.inside);
  const rank = (hit: Hit) => {
    const title = plain(hit.title);
    return asked.every((word) => title.includes(word)) ? 2 : asked.every((word) => `${title} ${plain(hit.words)} ${plain(hit.where ?? "")}`.includes(word)) ? 1 : 0;
  };
  return hits.map((hit) => ({ hit, rank: rank(hit) })).filter((row) => row.rank).sort((a, b) => b.rank - a.rank || a.hit.title.localeCompare(b.hit.title)).slice(0, 20).map((row) => row.hit);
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
