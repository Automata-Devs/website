"use client";

import { useEffect, useState } from "react";
import { Icon } from "@/components/icon";
import { Pattern } from "@/components/pattern";
import { useSite } from "@/lib/live";
import type { Project } from "@/lib/site";

type Update = { slug: Project["slug"]; project: string; version: string; title: string; date: string; url: string };

const day = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric" });

/** The newest releases on GitHub, from the Worker, as cards. The whole section stays away until there is something to show. */
export function Releases() {
  const [list, setList] = useState<Update[]>([]);
  const { shown } = useSite().projects;
  useEffect(() => {
    fetch("/updates.json", { signal: AbortSignal.timeout(8000) })
      .then((res) => (res.ok ? (res.json() as Promise<Update[]>) : []))
      .then(setList)
      .catch(() => {}); // Nothing shows, which is fine.
  }, []);
  const listed = list.filter((u) => shown.includes(u.slug)).slice(0, 3);
  if (!listed.length) return null;
  return (
    <section className="swap">
      <h2 className="title-rule text-section">Latest releases</h2>
      <ul className="mt-6 grid gap-6 md:mt-8 md:grid-cols-3">
        {listed.map((u) => (
          <li key={u.url}>
            <a href={u.url} className="group relative flex h-full min-h-52 flex-col justify-between overflow-hidden rounded-panel bg-card p-6 transition-[translate] duration-350 ease-glide hover:-translate-y-1">
              <Pattern className="opacity-[0.06]" />
              <span className="relative self-start rounded-full bg-foreground px-3 py-1 text-sm font-bold text-background">{u.version}</span>
              <span className="relative mt-10 flex items-end justify-between gap-4">
                <Icon name={u.slug} className="size-12 shrink-0" />
                <span className="text-right">
                  <span className="block font-bold">{u.title !== u.version ? u.title : u.project}</span>
                  <span className="mt-1 block text-base text-muted-foreground">
                    {u.title !== u.version && `${u.project} · `}<time dateTime={u.date}>{day.format(new Date(u.date))}</time>
                  </span>
                </span>
              </span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}
