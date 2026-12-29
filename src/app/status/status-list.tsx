"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useShown } from "@/components/loading";
import { Button } from "@/components/ui/button";
import { Empty, Problem, Skeleton } from "@/components/ui/states";
import { usesHour12 } from "@/lib/clock";
import { dateOf, numberOrNull, textOf } from "@/lib/format";
import { useMe, useSite } from "@/lib/live";
import { projects, type Project } from "@/lib/site";

/** What worker/index.js answers on /status.json. */
type Health = {
  website: boolean;
  database?: boolean;
  discord?: boolean;
  bot?: { online: boolean; since: number | null; closed?: number | null } | null;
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

const ask = () => fetch("/status.json", { cache: "no-store", signal: AbortSignal.timeout(8000) })
  .then((res): Promise<Health | "down"> | "down" => (res.ok ? res.json() : "down"))
  .catch((): "down" => "down");

const web = (value: unknown) => (typeof value === "string" && /^https?:\/\//.test(value) ? value : null);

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
              <p className="font-bold wrap-anywhere">{item.name}</p>
              <p className="text-base text-muted-foreground wrap-anywhere">{item.note}</p>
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
  const [turn, setTurn] = useState(0);
  const [updateTurn, setUpdateTurn] = useState(0);
  const [checkingNow, setCheckingNow] = useState(false);
  const site = useSite();
  const { when, time, day } = stamp(useMe().clock === "12" || usesHour12());
  const waitingUpdates = updates === undefined;
  const shownUpdates = useShown(waitingUpdates);

  useEffect(() => {
    let stop = false;
    ask().then((answer) => { if (!stop) { setHealth(answer); setCheckingNow(false); } });
    const timer = setInterval(() => { ask().then((answer) => { if (!stop) setHealth(answer); }); }, EVERY);
    return () => { stop = true; clearInterval(timer); };
  }, [turn]);

  useEffect(() => {
    let stop = false;
    fetch("/updates.json", { signal: AbortSignal.timeout(8000) })
      .then((res) => (res.ok ? (res.json() as Promise<Update[]>) : Promise.reject()))
      .then((body) => { if (!stop) setUpdates(Array.isArray(body) ? body : []); })
      .catch(() => { if (!stop) setUpdates(null); });
    return () => { stop = true; };
  }, [updateTurn]);

  const retryUpdates = () => { setUpdates(undefined); setUpdateTurn((n) => n + 1); };
  const known = health && health !== "down" ? health : null;
  const pages = health === null ? null : health !== "down";
  // Without an answer, only the website itself is known to be down
  const database = known && Boolean(known.database ?? known.website);
  const discord = known && known.discord !== false;
  const bot = known ? (known.bot ? !!known.bot.online : null) : null;
  const applications = known?.applications;
  const label = (up: boolean | null, yes = "Operational", no = "Outage") => (up === null ? (health === null ? "Checking" : "Unknown") : up ? yes : no);
  const botSince = dateOf(known?.bot?.since);
  const botClosed = dateOf(known?.bot?.closed);
  const checkedAt = dateOf(known?.checked);
  const took = numberOrNull(known?.took);
  const services: Item[] = [
    { name: "Website", note: pages === false ? "This page could not reach the website." : "Pages, news and project pages.", state: label(pages), up: pages },
    { name: "Database", note: database === false ? "Applications, appeals, leave, chats, settings and the dashboard are unavailable." : "Applications, appeals, leave, chats, settings and the dashboard.", state: label(database), up: database },
    { name: "Discord", note: discord === false ? "Sign-in is unavailable until Discord answers." : "Sign-in and member lookups.", state: label(discord), up: discord },
    { name: "Discord bot", note: botSince ? `Online since ${when.format(botSince)}.` : botClosed ? `Offline since ${when.format(botClosed)}. It reconnects on its own.` : "Commands, tickets and moderation.", state: label(bot), up: bot },
    { name: "Staff applications", note: applications ? (applications.on ? "The form is open." : textOf(applications.closed, "The form is closed.")) : health === "down" ? "Can’t be reached while the website is down." : health === null ? "Checking whether the form is open." : "We can’t tell whether the form is open.", state: applications ? (applications.on ? "Open" : "Closed") : health === null ? "Checking" : "Unknown", up: applications?.on ? true : null },
  ];
  const down = services.filter((item) => item.up === false);
  const checking = health === null;
  const banner = checking ? "Checking status" : down.length ? `${down.length === 1 ? down[0].name : `${down.length} services`} ${down.length === 1 ? "is" : "are"} down` : "All systems operational";
  const listed = projects.filter((project) => site.projects.shown.includes(project.slug));
  const releases = (updates ?? []).filter((update) => update && site.projects.shown.includes(update.slug)).slice(0, 3);
  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-8" aria-busy={checking || waitingUpdates}>
      <header>
        <h1 className="text-name">Status</h1>
        <p role="status" className={`mt-4 flex items-center gap-3 rounded-panel px-4 py-3 font-bold wrap-anywhere ${checking ? "bg-card" : down.length ? "bg-required text-white" : "bg-foreground text-background"}`}>
          <span aria-hidden className="size-2.5 shrink-0 rounded-full bg-current" />
          {banner}
        </p>
        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
          <p className="text-base text-muted-foreground">
            {known ? <>Updated {checkedAt ? <time dateTime={known.checked}>{time.format(checkedAt)}</time> : "just now"}{took !== null && <> · {took < 1000 ? `${Math.round(took)} ms` : `${(took / 1000).toFixed(1)} s`}</>}. Checks every minute.</> : "This page checks again every minute."}
          </p>
          {health !== null && (
            <Button type="button" variant="outline" loading={checkingNow} onClick={() => { setCheckingNow(true); setTurn((n) => n + 1); }}>Check now</Button>
          )}
        </div>
      </header>
      <Group title="Services" items={services} />
      <section>
        <h2 className="text-base font-bold text-muted-foreground">Projects</h2>
        {listed.length ? (
          <ul className="mt-2 divide-y rounded-panel border">
            {listed.map((project) => (
              <li key={project.slug} className="flex items-start justify-between gap-4 px-4 py-3">
                <div className="min-w-0">
                  <Link href={`/projects/${project.slug}`} className="font-bold wrap-anywhere">{project.name}</Link>
                  <p className="text-base text-muted-foreground wrap-anywhere">{textOf(site.projects[project.slug], project.kind)}</p>
                </div>
                <p className="shrink-0 pt-1 text-right text-base text-muted-foreground">{project.kind}</p>
              </li>
            ))}
          </ul>
        ) : (
          <div className="mt-2"><Empty compact icon="code" title="No projects listed yet" text="Projects from our team show here when they are ready to share." /></div>
        )}
        <p className="mt-2 text-base text-muted-foreground">Project notes are not a live check of a download or store.</p>
      </section>
      <section aria-busy={waitingUpdates}>
        <h2 className="text-base font-bold text-muted-foreground">Latest releases</h2>
        {waitingUpdates || shownUpdates ? (
          <Skeleton show={shownUpdates} label="Loading the latest releases…">
            <ul className="mt-2 divide-y rounded-panel border">
              {[0, 1, 2].map((i) => (
                <li key={i} className="flex items-center justify-between gap-4 px-4 py-3">
                  <span className="block h-5 w-48 max-w-full rounded-full bg-card" />
                  <span className="block h-4 w-28 shrink-0 rounded-full bg-card" />
                </li>
              ))}
            </ul>
          </Skeleton>
        ) : updates === null ? (
          <div className="mt-2">
            <Problem compact title="The releases didn’t load" text="GitHub or our server didn’t answer for them. The checks above still work." onRetry={retryUpdates} />
          </div>
        ) : releases.length ? (
          <ul className="mt-2 divide-y rounded-panel border">
            {releases.map((release, i) => {
              const released = dateOf(release.date);
              const href = web(release.url);
              const title = textOf(release.title) && release.title !== release.version ? release.title : textOf(release.project, "Release");
              const version = textOf(release.version, "New");
              const label = <span className="min-w-0 font-bold wrap-anywhere">{title}</span>;
              return (
                <li key={href ?? `${title}-${i}`} className="flex items-start justify-between gap-4 px-4 py-3">
                  {href ? <a href={href} className="min-w-0 hover:underline">{label}</a> : label}
                  <p className="shrink-0 text-right text-base text-muted-foreground">
                    {version}{released ? <> · <time dateTime={release.date}>{day.format(released)}</time></> : null}
                  </p>
                </li>
              );
            })}
          </ul>
        ) : (
          <div className="mt-2"><Empty compact icon="download" title="No releases yet" text="New versions of our projects show here when they come out." /></div>
        )}
      </section>
    </div>
  );
}
