import type { IconName } from "./icons";

export type Guide = { job?: string[]; need: string[]; expect: string[] };
/** `was` is an earlier name. The form, Discord and older applications can still use it. */
export type Role = Guide & { name: string; was?: string; icon: IconName; about: string };

/** What each role in the form does. Shown on /roles, on the status page and in the bot's DMs (worker/index.js). */
export const roles: Role[] = [
  { name: "Moderator", icon: "gavel", about: "Keeps the chats safe and friendly.",
    job: ["Watch the chats and handle reports", "Apply the server rules, with a warning, timeout or ban when needed", "Calm arguments down before they get worse"],
    need: ["You know the server rules well", "You stay calm and fair, also with friends"],
    expect: ["Write down why you took action, so the team can follow it", "Ask the team when you’re not sure"] },
  { name: "Community Manager", icon: "welcome", about: "Makes the server a good place to join and stay.",
    job: ["Welcome new members and help them find their way", "Start conversations and collect feedback", "Tell the team what members need"],
    need: ["You like talking with people and you’re patient", "You can write clear, friendly messages"],
    expect: ["Be active in the chats, not only in staff channels", "Bring feedback and ideas to the team"] },
  { name: "Event Host", icon: "event", about: "Plans and runs events for members.",
    job: ["Come up with events, such as game nights and dev challenges", "Announce them on time and explain how to join", "Host the event and keep it fun and fair"],
    need: ["You can plan ahead and keep to a schedule", "You’re comfortable leading a group"],
    expect: ["Agree on each event with the team first", "Be there for the events you host, or find a replacement"] },
  { name: "Content Manager", was: "Content and Social Media", icon: "promote", about: "Shows the community to the outside world.",
    job: ["Write posts and make images or short videos", "Share member projects, with their permission", "Keep our social accounts active"],
    need: ["You can write or design, and you can show an example", "You know how at least one social platform works"],
    expect: ["Have the team check posts before they go out", "Only use material that we’re allowed to use"] },
  { name: "Partnership Manager", icon: "partner", about: "Finds communities and projects to work with.",
    job: ["Look for servers and projects that fit ours", "Contact them and discuss what a partnership looks like", "Keep in touch with current partners"],
    need: ["You write politely and professionally", "You can judge whether a partner is trustworthy"],
    expect: ["Get the team’s approval before you promise anything", "Never send spam or mass messages"] },
];

export const everyone: Guide = {
  need: ["You’re at least 13 and old enough to use Discord in your country", "You’re a member of our Discord server", "You agree to the server rules and the staff terms", "Staff experience helps, but you don’t need it"],
  expect: ["Help for about the hours you choose in your application", "Tell the team when you’re away or want to stop", "Keep staff chats, reports and personal information private", "All roles are volunteer and unpaid"],
};

/** Also matches server roles with extra text, such as "Trial Moderator". */
export const guide = (role?: string | null) => roles.find((r) => [r.name, r.was].some((name) => name && String(role ?? "").toLowerCase().includes(name.toLowerCase())));

export const parts: [keyof Guide, string][] = [["job", "Your job"], ["need", "What you need"], ["expect", "What we expect"]];
