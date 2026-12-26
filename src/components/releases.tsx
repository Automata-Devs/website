"use client";

import { useEffect, useState } from "react";
import { Icon } from "@/components/icon";
import { SectionHead } from "@/components/section-head";
import { useSite } from "@/lib/live";
import type { Project } from "@/lib/site";

type Update = { slug: Project["slug"]; project: string; version: string; title: string; date: string; url: string };

const day = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric" });

/** The newest releases on GitHub, from the Worker. The whole section stays away until there is something to show. */
export function Releases() {
  const [list, setList] = useState<Update[]>([]);
  const { shown } = useSite().projects;
  useEffect(() => {
    fetch("/updates.json", { signal: AbortSignal.timeout(8000) })
      .then((res) => (res.ok ? (res.json() as Promise<Update[]>) : []))
      .then(setList)
      .catch(() => {}); // Nothing shows, which is fine.
  }, []);
  const listed = list.filter((u) => shown.includes(u.slug)).slice(0, 4);
  if (!listed.length) return null;
  return (
    <section aria-labelledby="releases" className="swap">
      <SectionHead eyebrow="Latest releases" title="Fresh from GitHub" id="releases">
        <p>The newest versions of our projects, straight from their release pages.</p>
      </SectionHead>
      <ol className="mt-8 border-b md:mt-10">
        {listed.map((u) => (
          <li key={u.url} className="border-t">
            <a href={u.url} className="group grid grid-cols-[auto_1fr_auto] items-center gap-x-4 gap-y-1 py-5 md:grid-cols-[auto_12rem_1fr_auto_auto] md:gap-x-8">
              <Icon name={u.slug} className="size-6 text-accent" />
              <span className="font-bold">{u.project}</span>
              <span className="row-start-2 col-start-2 text-muted-foreground md:row-start-1 md:col-start-3 md:truncate">
                <span className="mr-3 rounded-md bg-accent-soft px-2 py-0.5 text-sm font-bold text-accent">{u.version}</span>
                {u.title !== u.version && u.title}
              </span>
              <time dateTime={u.date} className="text-sm text-muted-foreground max-md:hidden">{day.format(new Date(u.date))}</time>
              <Icon name="arrow" className="size-4 row-span-2 transition-transform duration-300 ease-glide group-hover:translate-x-1.5 md:row-span-1" />
            </a>
          </li>
        ))}
      </ol>
    </section>
  );
}
