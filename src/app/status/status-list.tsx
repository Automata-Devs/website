"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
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
type Item = { name: string; note: string; state: string; up: boolean | null };

const EVERY = 60e3;
const stamp = (hour12: boolean) => ({
  when: new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", hour12 }),
  time: new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", second: "2-digit", hour12 }),
  day: new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric" }),
});

const Dot = ({ up }: { up: boolean | null }) => (
  <span aria-hidden className={`size-2.5 shrink-0 rounded-full ${up === null ? "bg-muted-foreground" : up ? "bg-foreground" : "bg-required"}`} />
);

function Group({ title, items }: { title: string; items: Item[] }) {
  return (
    <section>
      <h2 className="text-base font-bold text-muted-foreground">{title}</h2>
      <ul className="mt-2 divide-y rounded-panel border">
        {items.map((item) => (
          <li key={item.name} className="flex items-start justify-between gap-4 px-4 py-3">
            <div className="min-w-0">
              <p className="font-bold">{item.name}</p>
              <p className="text-base text-muted-foreground">{item.note}</p>
            </div>
            <p className="flex shrink-0 items-center gap-2 pt-1 text-base font-bold"><Dot up={item.up} />{item.state}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Asks the Worker now and every minute. No answer at all means the website itself is down. */
export function StatusList() {
  const [health, setHealth] = useState<Health | "down" | null>(null);
  const [updates, setUpdates] = useState<Update[] | null>();
  const site = useSite();
  const { when, time, day } = stamp(useMe().clock === "12" || usesHour12());
  const look = () => {
    fetch("/updates.json", { signal: AbortSignal.timeout(8000) })
      .then((res) => (res.ok ? (res.json() as Promise<Update[]>) : null))
      .then(setUpdates)
      .catch(() => setUpdates(null));
  };
  useEffect(() => {
    const check = () =>
      fetch("/status.json", { cache: "no-store", signal: AbortSignal.timeout(8000) })
        .then((res): Promise<Health | "down"> | "down" => (res.ok ? res.json() : "down"))
        .catch((): "down" => "down")
        .then(setHealth);
    check();
    const timer = setInterval(check, EVERY);
    look();
    return () => clearInterval(timer);
  }, []);
  const known = health && health !== "down" ? health : null;
  const pages = health === null ? null : health !== "down";
  // Without an answer, only the website itself is known to be down
  const database = known && Boolean(known.database ?? known.website);
  const discord = known && known.discord !== false;
  const bot = known && known.bot.online;
  const applications = known?.applications;
  const label = (up: boolean | null, yes = "Operational", no = "Outage") => (up === null ? (health === null ? "Checking" : "Unknown") : up ? yes : no);
  const services: Item[] = [
    { name: "Website", note: pages === false ? "This page could not reach the website." : "Pages, news and project pages.", state: label(pages), up: pages },
    { name: "Database", note: database === false ? "Applications, appeals, leave, chats, settings and the dashboard are unavailable." : "Applications, appeals, leave, chats, settings and the dashboard.", state: label(database), up: database },
    { name: "Discord", note: discord === false ? "Sign-in is unavailable until Discord answers." : "Sign-in and member lookups.", state: label(discord), up: discord },
    { name: "Discord bot", note: known?.bot.since ? `Online since ${when.format(known.bot.since)}.` : known?.bot.closed ? `Offline since ${when.format(known.bot.closed)}. It reconnects on its own.` : "Commands, tickets and moderation.", state: label(bot), up: bot },
    { name: "Staff applications", note: applications ? (applications.on ? "The form is open." : applications.closed || "The form is closed.") : health === "down" ? "Can’t be reached while the website is down." : health === null ? "Checking whether the form is open." : "We can’t tell whether the form is open.", state: applications ? (applications.on ? "Open" : "Closed") : health === null ? "Checking" : "Unknown", up: applications?.on ? true : null },
  ];
  const down = services.filter((item) => item.up === false);
  const checking = health === null;
  const banner = checking ? "Checking status" : down.length ? `${down.length === 1 ? down[0].name : `${down.length} services`} ${down.length === 1 ? "is" : "are"} down` : "All systems operational";
  const listed = projects.filter((project) => site.projects.shown.includes(project.slug));
  const releases = (updates ?? []).filter((update) => site.projects.shown.includes(update.slug)).slice(0, 3);
  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-8">
      <header>
        <h1 className="text-name">Status</h1>
        <p className={`mt-4 flex items-center gap-3 rounded-panel px-4 py-3 font-bold ${checking ? "bg-card" : down.length ? "bg-required text-white" : "bg-foreground text-background"}`}>
          <span aria-hidden className="size-2.5 shrink-0 rounded-full bg-current" />
          {banner}
        </p>
        <p className="mt-3 text-base text-muted-foreground">
          {known ? <>Updated <time dateTime={known.checked}>{time.format(new Date(known.checked))}</time>{known.took != null && <> · {known.took < 1000 ? `${known.took} ms` : `${(known.took / 1000).toFixed(1)} s`}</>}. Checks every minute.</> : "This page checks again every minute."}
        </p>
      </header>
      <Group title="Services" items={services} />
      <section>
        <h2 className="text-base font-bold text-muted-foreground">Projects</h2>
        <ul className="mt-2 divide-y rounded-panel border">
          {listed.map((project) => (
            <li key={project.slug} className="flex items-start justify-between gap-4 px-4 py-3">
              <div className="min-w-0">
                <Link href={`/projects/${project.slug}`} className="font-bold">{project.name}</Link>
                <p className="text-base text-muted-foreground">{site.projects[project.slug]}</p>
              </div>
              <p className="shrink-0 pt-1 text-base text-muted-foreground">{project.kind}</p>
            </li>
          ))}
        </ul>
        <p className="mt-2 text-base text-muted-foreground">Project notes are not a live check of a download or store.</p>
      </section>
      {updates !== undefined && (
        <section>
          <h2 className="text-base font-bold text-muted-foreground">Latest releases</h2>
          {updates === null ? (
            <div className="mt-2 grid justify-items-start gap-3">
              <p className="text-base text-muted-foreground">The releases could not be read from GitHub right now.</p>
              <button type="button" onClick={look} className="min-h-11 cursor-pointer rounded-full border-2 border-foreground px-4 font-bold">Try again</button>
            </div>
          ) : releases.length ? (
            <ul className="mt-2 divide-y rounded-panel border">
              {releases.map((release) => (
                <li key={release.url} className="flex items-start justify-between gap-4 px-4 py-3">
                  <a href={release.url} className="min-w-0 break-words font-bold">{release.title !== release.version ? release.title : release.project}</a>
                  <p className="shrink-0 text-base text-muted-foreground">{release.version} · <time dateTime={release.date}>{day.format(new Date(release.date))}</time></p>
                </li>
              ))}
            </ul>
          ) : <p className="mt-2 text-base text-muted-foreground">No releases yet.</p>}
        </section>
      )}
    </div>
  );
}
