"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Icon } from "@/components/icon";
import { Rows } from "@/components/rows";
import { usesHour12 } from "@/lib/clock";
import { useMe, useSite } from "@/lib/live";
import { projects, type Project } from "@/lib/site";

/** What worker/index.js answers on /status.json. */
type Health = {
  website: boolean;
  database?: boolean;
  discord?: boolean;
  bot: { online: boolean; since: number | null; closed?: number | null };
  applications?: { on: boolean; closed: string } | null;
  took?: number;
  checked: string;
};
type Update = { slug: Project["slug"]; project: string; version: string; title: string; date: string; url: string };

const EVERY = 60e3;
const stamp = (hour12: boolean) => ({
  when: new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", hour12 }),
  time: new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", second: "2-digit", hour12 }),
  day: new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric" }),
});

const State = ({ up, text, yes = "Working", no = "Not working" }: { up: boolean | null; text: string; yes?: string; no?: string }) => (
  <span className="flex flex-col gap-1">
    <span className="flex items-center gap-2 font-bold">
      <Icon name={up === null ? "pending" : up ? "success" : "error"} />
      {up === null ? "Checking…" : up ? yes : no}
    </span>
    <span className="text-muted-foreground">{text}</span>
  </span>
);

/** Asks the Worker now and every minute. No answer at all means the website itself is down. */
export function StatusList() {
  const [health, setHealth] = useState<Health | "down" | null>(null);
  const [updates, setUpdates] = useState<Update[] | null>(null);
  const site = useSite();
  const { when, time, day } = stamp(useMe().clock === "12" || usesHour12());
  useEffect(() => {
    const check = () =>
      fetch("/status.json", { cache: "no-store", signal: AbortSignal.timeout(8000) })
        .then((res): Promise<Health | "down"> | "down" => (res.ok ? res.json() : "down"))
        .catch((): "down" => "down")
        .then(setHealth);
    check();
    const timer = setInterval(check, EVERY);
    fetch("/updates.json", { signal: AbortSignal.timeout(8000) })
      .then((res) => (res.ok ? (res.json() as Promise<Update[]>) : []))
      .then(setUpdates)
      .catch(() => setUpdates([]));
    return () => clearInterval(timer);
  }, []);
  const known = health && health !== "down" ? health : null;
  const pages = health === null ? null : health !== "down";
  const database = health === null ? null : Boolean(known?.database ?? known?.website);
  const discord = health === null ? null : known ? known.discord !== false : false;
  const bot = health === null ? null : Boolean(known?.bot.online);
  const applications = known?.applications;
  const listed = projects.filter((project) => site.projects.shown.includes(project.slug));
  const releases = (updates ?? []).filter((update) => site.projects.shown.includes(update.slug)).slice(0, 3);
  return (
    <>
      <section>
        <h2 className="text-section">Right now</h2>
        <Rows
          items={[
            { icon: "home", title: "Website pages", text: <State up={pages} text={pages === false ? "This page could not reach the website. Try again in a minute." : "Home, projects, news, about and the other pages."} /> },
            { icon: "lock", title: "Database", text: <State up={database} text={database === false ? "Applications, appeals, leave, chats, settings and the dashboard can’t be used." : "Applications, appeals, leave, website chats, settings and the staff dashboard."} /> },
            { icon: "discord", title: "Discord", text: <State up={discord} text={discord === false ? "Sign-in and anything that asks Discord can’t be used until Discord answers again." : "Sign-in, mentions, and looking up members and roles."} /> },
            { icon: "bot", title: "Discord bot", text: <State up={bot} text={known?.bot.since ? `Online since ${when.format(known.bot.since)}.` : known?.bot.closed ? `Offline since ${when.format(known.bot.closed)}. It tries again on its own.` : bot === false ? "The bot is offline or reconnecting. It tries again on its own." : "Commands, tickets, moderation and messages in our server."} /> },
            { icon: "apply", title: "Staff applications", text: <State up={health === null ? null : applications ? applications.on : false} yes="Open" no={applications && !applications.on ? "Closed" : "Unknown"} text={applications ? (applications.on ? "The form is open. You can apply from the staff page." : applications.closed || "The form is closed for now.") : health === "down" ? "The form can’t be reached while the website is down." : "Whether the form is open could not be read."} /> },
          ]}
        />
        {known && <p className="mt-4 text-base text-muted-foreground">Last checked at <time dateTime={known.checked}>{time.format(new Date(known.checked))}</time>{known.took != null && <>, in {known.took < 1000 ? `${known.took} ms` : `${(known.took / 1000).toFixed(1)} seconds`}</>}. This page checks again every minute.</p>}
      </section>
      <section>
        <h2 className="text-section">What you can use</h2>
        <Rows
          items={[
            { icon: "home", title: "Pages", text: pages === false ? "Not right now." : "Reading the website, including news and project pages." },
            { icon: "discord", title: "Sign in", text: discord === false ? "Not while Discord is not answering." : "Signing in with Discord, then settings, chats and the staff form." },
            { icon: "apply", title: "Forms", text: database === false ? "Not while the database is not answering." : applications && !applications.on ? "Appeals, leave and chats. Staff applications are closed." : "Staff applications, appeals, leave requests and website chats." },
            { icon: "bot", title: "In Discord", text: bot === false ? "The bot is offline. Discord itself may still work." : "Commands, tickets and moderation from our bot." },
          ]}
        />
      </section>
      <section>
        <h2 className="text-section">Projects</h2>
        <p className="prose mt-4">Where each project stands. This is not a live check of the download or the store.</p>
        <Rows items={listed.map((project) => ({ icon: project.slug, title: project.name, text: <><span className="text-muted-foreground">{project.kind}. </span>{site.projects[project.slug]} <Link href={`/projects/${project.slug}`} className="text-link">Open {project.name}</Link></> }))} />
      </section>
      {updates && (
        <section>
          <h2 className="text-section">Latest releases</h2>
          {releases.length ? (
            <Rows items={releases.map((release) => ({ icon: release.slug, title: release.project, text: <><a href={release.url} className="text-link">{release.title !== release.version ? release.title : release.version}</a><span className="text-muted-foreground"> · {release.version} · <time dateTime={release.date}>{day.format(new Date(release.date))}</time></span></> }))} />
          ) : (
            <p className="prose mt-4">No releases could be read from GitHub right now. The project pages still link to each repository.</p>
          )}
        </section>
      )}
    </>
  );
}
