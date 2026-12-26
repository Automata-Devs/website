"use client";

import { useEffect, useState } from "react";
import { Icon } from "@/components/icon";
import type { IconName } from "@/lib/icons";
import { useSite } from "@/lib/live";

type Story = { title: string; text: string; link: string | null; url: string; at: number };
type Update = { slug: IconName; project: string; version: string; title: string; date: string; url: string };
type Entry = { key: string; icon: IconName; title: string; text: string; at: number; links: { href: string; label: string; icon: IconName }[] };

const day = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric" });
const load = <T,>(path: string) => fetch(path, { signal: AbortSignal.timeout(8000) }).then((res) => (res.ok ? (res.json() as Promise<T[]>) : [])).catch(() => [] as T[]);
/** Discord's formatting marks, which the page shows as plain text. */
const unmark = (text: string) => text.replace(/<a?(:\w+:)\d+>/g, "$1").replace(/<#\d+>/g, "Discord").replace(/<@[!&]?\d+>/g, "").replace(/\*\*|__|~~|\|\||`+/g, "").replace(/^(#{1,3}|-#) /gm, "");

/** Announcements that staff put on the news page, and new versions on GitHub, in one list. */
export function NewsList() {
  const [list, setList] = useState<Entry[] | null>(null);
  const { shown } = useSite().projects;
  useEffect(() => {
    Promise.all([load<Story>("/news.json"), load<Update>("/updates.json")]).then(([stories, updates]) => setList([
      ...stories.map((s): Entry => ({ key: s.url, icon: "promote", title: s.title || "Announcement", text: unmark(s.text), at: s.at, links: [...(s.link ? [{ href: s.link, label: "Read more", icon: "link" as const }] : []), { href: s.url, label: "Open in Discord", icon: "discord" }] })),
      ...updates.filter((u) => (shown as string[]).includes(u.slug)).map((u): Entry => ({ key: u.url, icon: u.slug, title: `${u.project} ${u.version}`, text: u.title !== u.version ? u.title : "A new version is out.", at: Date.parse(u.date), links: [{ href: u.url, label: "What’s new", icon: "download" }] })),
    ].sort((a, b) => b.at - a.at)));
  }, [shown]);

  if (!list) return <p role="status" className="text-muted-foreground">Loading the news…</p>;
  if (!list.length) return <p className="prose">There is no news yet. Join our Discord server to hear first when there is.</p>;
  return (
    <section className="swap">
      <h2 className="sr-only">All news</h2>
      <ol className="border-b">
        {list.map((e) => (
          <li key={e.key} className="grid gap-x-16 gap-y-3 border-t py-8 md:grid-cols-[14rem_1fr]">
            <time dateTime={new Date(e.at).toISOString()} className="font-bold text-muted-foreground">{day.format(e.at)}</time>
            <article className="min-w-0">
              <h3 className="flex items-center gap-4 text-item font-bold"><Icon name={e.icon} className="size-8 shrink-0" />{e.title}</h3>
              <p className="prose mt-3 whitespace-pre-line break-words">{e.text}</p>
              <p className="mt-4 flex flex-wrap gap-x-6 gap-y-2">
                {e.links.map((l) => <a key={l.href} href={l.href} className="text-link inline-flex items-center gap-2"><Icon name={l.icon} className="size-5" />{l.label}</a>)}
              </p>
            </article>
          </li>
        ))}
      </ol>
    </section>
  );
}
