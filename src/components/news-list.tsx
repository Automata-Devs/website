"use client";

import { useEffect, useState } from "react";
import { Icon } from "@/components/icon";
import { Button } from "@/components/ui/button";
import type { IconName } from "@/lib/icons";
import { useSite } from "@/lib/live";

type Story = { title: string; text: string; link: string | null; url: string; at: number };
type Update = { slug: IconName; project: string; version: string; title: string; date: string; url: string };
type Entry = { key: string; icon: IconName; title: string; text: string; at: number; links: { href: string; label: string; icon: IconName }[] };

const day = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric" });
/** Null means the request failed. An empty list means there is nothing yet. */
const load = <T,>(path: string) => fetch(path, { signal: AbortSignal.timeout(8000) }).then((res) => (res.ok ? (res.json() as Promise<T[]>) : null)).catch(() => null);
/** Discord's formatting marks, which the page shows as plain text. */
const unmark = (text: string) => text.replace(/<a?(:\w+:)\d+>/g, "$1").replace(/<#\d+>/g, "Discord").replace(/<@[!&]?\d+>/g, "").replace(/\*\*|__|~~|\|\||`+/g, "").replace(/^(#{1,3}|-#) /gm, "");

/** A long announcement stays a few lines until someone asks for the rest. */
function StoryText({ text }: { text: string }) {
  const [open, setOpen] = useState(false);
  const long = text.length > 480 || text.split("\n").length > 8;
  return (
    <>
      <p className={`prose mt-3 whitespace-pre-line break-words ${long && !open ? "line-clamp-6" : ""}`}>{text}</p>
      {long && <button type="button" onClick={() => setOpen((now) => !now)} className="mt-2 min-h-11 cursor-pointer font-bold underline underline-offset-4">{open ? "Show less" : "Show the rest"}</button>}
    </>
  );
}

/** Announcements that staff put on the news page, and new versions on GitHub, in one list. */
export function NewsList() {
  const [stories, setStories] = useState<Story[] | null>();
  const [updates, setUpdates] = useState<Update[] | null>();
  const [late, setLate] = useState(false);
  const { shown } = useSite().projects;
  const loadNews = () => {
    setLate(false);
    setStories(undefined);
    setUpdates(undefined);
  };
  useEffect(() => {
    if (stories !== undefined) return;
    void load<Story>("/news.json").then(setStories);
  }, [stories]);
  useEffect(() => {
    if (updates !== undefined) return;
    void load<Update>("/updates.json").then(setUpdates);
  }, [updates]);
  const waiting = stories === undefined || updates === undefined;
  // A fast answer should not flash a loading line.
  useEffect(() => {
    if (!waiting) return;
    const timer = setTimeout(() => setLate(true), 500);
    return () => clearTimeout(timer);
  }, [waiting]);

  if (waiting) {
    return late ? (
      <ol className="border-b">
        {[0, 1, 2].map((i) => (
          <li key={i} className="grid gap-3 border-t py-8 md:grid-cols-[14rem_1fr]">
            <span className="h-5 w-36 rounded-full bg-card" />
            <span className="grid gap-3">
              <span className="h-7 w-2/3 max-w-md rounded-full bg-card" />
              <span className="h-5 w-full max-w-xl rounded-full bg-card" />
            </span>
          </li>
        ))}
        <li role="status" className="sr-only">Loading the news…</li>
      </ol>
    ) : <div className="min-h-48" />;
  }
  if (stories === null && updates === null) {
    return (
      <div className="grid justify-items-start gap-4">
        <p className="prose">The news could not be loaded. Our server didn’t answer.</p>
        <Button variant="outline" onClick={loadNews}>Try again</Button>
      </div>
    );
  }
  const list: Entry[] = [
    ...(stories ?? []).map((s): Entry => ({ key: s.url, icon: "promote", title: s.title || "Announcement", text: unmark(s.text), at: s.at, links: [...(s.link ? [{ href: s.link, label: "Read more", icon: "link" as const }] : []), { href: s.url, label: "Open in Discord", icon: "discord" }] })),
    ...(updates ?? []).filter((u) => (shown as string[]).includes(u.slug)).map((u): Entry => ({ key: u.url, icon: u.slug, title: `${u.project} ${u.version}`, text: u.title !== u.version ? u.title : "A new version is out.", at: Date.parse(u.date), links: [{ href: u.url, label: "What’s new", icon: "download" }] })),
  ].sort((a, b) => b.at - a.at);
  const missed = stories === null ? "The announcements could not be loaded." : updates === null ? "The releases could not be loaded." : "";
  if (!list.length && !missed) return <p className="prose">There is no news yet. Join our Discord server to hear first when there is.</p>;
  return (
    <section className="swap">
      <h2 className="sr-only">All news</h2>
      {missed && (
        <div className="mb-6 grid justify-items-start gap-4">
          <p className="flex items-center gap-2 font-bold"><Icon name="error" />{missed}{list.length ? " The rest is below." : ""}</p>
          <Button variant="outline" onClick={loadNews}>Try again</Button>
        </div>
      )}
      {list.length ? (
        <ol className="border-b">
          {list.map((e) => (
            <li key={e.key} className="grid gap-x-16 gap-y-3 border-t py-8 md:grid-cols-[14rem_1fr]">
              <time dateTime={new Date(e.at).toISOString()} className="font-bold text-muted-foreground">{day.format(e.at)}</time>
              <article className="min-w-0">
                <h3 className="flex items-center gap-4 text-item font-bold"><Icon name={e.icon} className="size-8 shrink-0" />{e.title}</h3>
                <StoryText text={e.text} />
                <p className="mt-4 flex flex-wrap gap-x-6 gap-y-2">
                  {e.links.map((l) => <a key={l.href} href={l.href} className="text-link inline-flex items-center gap-2"><Icon name={l.icon} className="size-5" />{l.label}</a>)}
                </p>
              </article>
            </li>
          ))}
        </ol>
      ) : <p className="prose">Nothing in the part that did load.</p>}
    </section>
  );
}
