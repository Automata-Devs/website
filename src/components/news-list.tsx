"use client";

import { useEffect, useState } from "react";
import { Icon } from "@/components/icon";
import { useShown } from "@/components/loading";
import { buttonVariants } from "@/components/ui/button";
import { Empty, Problem, Skeleton } from "@/components/ui/states";
import { dateOf, textOf } from "@/lib/format";
import type { IconName } from "@/lib/icons";
import { useSite } from "@/lib/live";
import { projects } from "@/lib/site";

type Story = { title: string; text: string; link: string | null; url: string; at: number };
type Update = { slug: IconName; project: string; version: string; title: string; date: string; url: string };
type Entry = { key: string; icon: IconName; title: string; text: string; at: number | null; links: { href: string; label: string; icon: IconName }[] };

const day = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric" });
/** Null means the request failed. An empty list means there is nothing yet. */
const load = <T,>(path: string) => fetch(path, { signal: AbortSignal.timeout(8000) }).then((res) => (res.ok ? (res.json() as Promise<T[]>) : null)).catch(() => null);
/** Discord's formatting marks, which the page shows as plain text. */
const unmark = (text: string) => text.replace(/<a?(:\w+:)\d+>/g, "$1").replace(/<#\d+>/g, "Discord").replace(/<@[!&]?\d+>/g, "").replace(/\*\*|__|~~|\|\||`+/g, "").replace(/^(#{1,3}|-#) /gm, "");
const web = (value: unknown) => (typeof value === "string" && /^https?:\/\//.test(value) ? value : null);

/** A long announcement stays a few lines until someone asks for the rest. */
function StoryText({ text }: { text: string }) {
  const [open, setOpen] = useState(false);
  const long = text.length > 480 || text.split("\n").length > 8;
  return (
    <>
      <p className={`prose mt-3 whitespace-pre-line wrap-anywhere ${long && !open ? "line-clamp-6" : ""}`}>{text}</p>
      {long && <button type="button" onClick={() => setOpen((now) => !now)} className="mt-2 min-h-11 cursor-pointer font-bold underline underline-offset-4">{open ? "Show less" : "Show the rest"}</button>}
    </>
  );
}

/** Announcements that staff put on the news page, and new versions on GitHub, in one list. */
export function NewsList() {
  const [stories, setStories] = useState<Story[] | null>();
  const [updates, setUpdates] = useState<Update[] | null>();
  const site = useSite();
  const { shown: listed } = site.projects;
  const waiting = stories === undefined || updates === undefined;
  const shown = useShown(waiting);
  const loadNews = () => {
    setStories(undefined);
    setUpdates(undefined);
  };
  useEffect(() => {
    if (stories !== undefined) return;
    let stop = false;
    // A failed request is null. An answer that is not a list counts as nothing to show, never as a crash.
    void load<Story>("/news.json").then((answer) => { if (!stop) setStories(answer === null ? null : Array.isArray(answer) ? answer.filter((s) => s && typeof s === "object") : []); });
    return () => { stop = true; };
  }, [stories]);
  useEffect(() => {
    if (updates !== undefined) return;
    let stop = false;
    void load<Update>("/updates.json").then((answer) => { if (!stop) setUpdates(answer === null ? null : Array.isArray(answer) ? answer.filter((u) => u && typeof u === "object") : []); });
    return () => { stop = true; };
  }, [updates]);

  if (waiting || shown) {
    return (
      <Skeleton show={shown} label="Loading the news…">
        <ol className="border-b">
          {[0, 1, 2].map((i) => (
            <li key={i} className="grid gap-x-16 gap-y-3 border-t py-8 md:grid-cols-[14rem_1fr]">
              <span className="block h-5 w-36 max-w-full rounded-full bg-card" />
              <div className="grid min-w-0 gap-3">
                <span className="block h-7 w-2/3 max-w-md rounded-full bg-card" />
                <span className="block h-5 w-full max-w-xl rounded-full bg-card" />
                <span className="block h-5 w-4/5 max-w-lg rounded-full bg-card" />
              </div>
            </li>
          ))}
        </ol>
      </Skeleton>
    );
  }
  if (stories === null && updates === null) {
    return (
      <Problem
        title="The news didn’t load"
        text="Our server didn’t answer for the announcements or the releases. Check your connection, then try again."
        onRetry={loadNews}
        reference
      />
    );
  }
  const list: Entry[] = [
    ...(stories ?? []).map((s, i): Entry => {
      const url = web(s.url);
      const link = web(s.link);
      return {
        key: url ?? `story-${i}`,
        icon: "promote",
        title: textOf(s.title, "Announcement"),
        text: unmark(textOf(s.text)),
        at: dateOf(s.at)?.getTime() ?? null,
        links: [...(link ? [{ href: link, label: "Read more", icon: "link" as const }] : []), ...(url ? [{ href: url, label: "Open in Discord", icon: "discord" as const }] : [])],
      };
    }),
    ...(updates ?? []).filter((u) => (listed as string[]).includes(u.slug)).map((u, i): Entry => {
      const url = web(u.url);
      const icon: IconName = projects.some((p) => p.slug === u.slug) ? u.slug : "code";
      return {
        key: url ?? `update-${i}`,
        icon,
        title: `${textOf(u.project, "Project")} ${textOf(u.version, "")}`.trim(),
        text: textOf(u.title) && u.title !== u.version ? u.title : "A new version is out.",
        at: dateOf(u.date)?.getTime() ?? null,
        links: url ? [{ href: url, label: "What’s new", icon: "download" as const }] : [],
      };
    }),
  ].sort((a, b) => (b.at ?? 0) - (a.at ?? 0));
  const missed = stories === null ? { title: "The announcements didn’t load", text: "Our server didn’t answer for them." } : updates === null ? { title: "The releases didn’t load", text: "Our server didn’t answer for them." } : null;
  if (!list.length && !missed) {
    return (
      <Empty
        icon="promote"
        title="No news yet"
        text="Announcements from our Discord server and new versions of our projects show here, newest first. Join our Discord server to hear first."
        action={<a href={site.links.discord} className={buttonVariants()}><Icon name="discord" />Join our Discord</a>}
      />
    );
  }
  if (!list.length && missed) {
    return <Problem title={missed.title} text="Nothing else was new in the part that loaded. Try again to see everything." onRetry={loadNews} reference />;
  }
  return (
    <section className="swap">
      <h2 className="sr-only">All news</h2>
      {missed && (
        <div className="mb-6">
          <Problem compact title={missed.title} text={`${missed.text} The rest is below.`} onRetry={loadNews} />
        </div>
      )}
      <ol className="border-b">
        {list.map((e) => {
          const when = dateOf(e.at);
          return (
            <li key={e.key} className="grid gap-x-16 gap-y-3 border-t py-8 md:grid-cols-[14rem_minmax(0,1fr)]">
              {when
                ? <time dateTime={when.toISOString()} className="font-bold text-muted-foreground">{day.format(when)}</time>
                : <span className="text-base text-muted-foreground">Date unknown</span>}
              <article className="min-w-0">
                <h3 className="flex min-w-0 items-center gap-4 text-item font-bold"><Icon name={e.icon} className="size-8 shrink-0" /><span className="min-w-0 wrap-anywhere">{e.title}</span></h3>
                <StoryText text={e.text} />
                {e.links.length > 0 && (
                  <p className="mt-4 flex flex-wrap gap-x-6 gap-y-2">
                    {e.links.map((l) => <a key={l.href} href={l.href} className="text-link inline-flex min-w-0 items-center gap-2"><Icon name={l.icon} className="size-5" /><span className="min-w-0 wrap-anywhere">{l.label}</span></a>)}
                  </p>
                )}
              </article>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
