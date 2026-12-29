"use client";

import { useEffect, useState } from "react";
import { Icon } from "@/components/icon";
import { useShown } from "@/components/loading";
import { Pattern } from "@/components/pattern";
import { Bone, Problem, Skeleton } from "@/components/ui/states";
import { dateOf, textOf } from "@/lib/format";
import { useSite } from "@/lib/live";
import { projects, type Project } from "@/lib/site";

type Update = { slug: Project["slug"]; project: string; version: string; title: string; date: string; url: string };

const day = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric" });

/** The newest releases on GitHub, from the Worker, as cards. A failed load stays visible. An empty list stays away. */
export function Releases() {
  const [list, setList] = useState<Update[] | null>();
  const [turn, setTurn] = useState(0);
  const { shown: listedProjects } = useSite().projects;
  const waiting = list === undefined;
  const shown = useShown(waiting);
  const look = () => { setList(undefined); setTurn((n) => n + 1); };

  useEffect(() => {
    let stop = false;
    fetch("/updates.json", { signal: AbortSignal.timeout(8000) })
      .then((res) => (res.ok ? (res.json() as Promise<Update[]>) : Promise.reject()))
      .then((body) => { if (!stop) setList(Array.isArray(body) ? body : []); })
      .catch(() => { if (!stop) setList(null); });
    return () => { stop = true; };
  }, [turn]);

  if (waiting || shown) {
    return (
      <Skeleton show={shown} label="Loading the latest releases…">
        <Bone className="h-11 w-56 max-w-full rounded-2xl" />
        <div className="mt-6 grid gap-6 md:mt-8 md:grid-cols-3">
          {[0, 1, 2].map((i) => <Bone key={i} className="min-h-52 rounded-panel" />)}
        </div>
      </Skeleton>
    );
  }
  if (list === null) {
    return (
      <section>
        <h2 className="text-section">Latest releases</h2>
        <Problem className="mt-6" title="The latest releases didn’t load" text="GitHub or our server didn’t answer." onRetry={look} reference />
      </section>
    );
  }
  const listed = list
    .filter((u) => u && typeof u === "object" && listedProjects.includes(u.slug))
    .slice(0, 3);
  if (!listed.length) return null;
  return (
    <section className="swap">
      <h2 className="text-section">Latest releases</h2>
      <ul className="mt-6 grid gap-6 md:mt-8 md:grid-cols-3">
        {listed.map((u, i) => {
          const icon: Project["slug"] | "code" = projects.some((p) => p.slug === u.slug) ? u.slug : "code";
          const project = textOf(u.project, "Project");
          const version = textOf(u.version, "New");
          const title = textOf(u.title) && u.title !== u.version ? u.title : project;
          const when = dateOf(u.date);
          const href = typeof u.url === "string" && /^https?:\/\//.test(u.url) ? u.url : null;
          const body = (
            <>
              <Pattern className="opacity-[0.06]" />
              <span className="relative max-w-full self-start truncate rounded-full bg-foreground px-3 py-1 text-sm font-bold text-background">{version}</span>
              <span className="relative mt-10 flex items-end justify-between gap-4">
                <Icon name={icon} className="size-12 shrink-0" />
                <span className="min-w-0 text-right">
                  <span className="block font-bold wrap-anywhere">{title}</span>
                  <span className="mt-1 block text-base text-muted-foreground wrap-anywhere">
                    {u.title !== u.version && `${project} · `}
                    {when ? <time dateTime={u.date}>{day.format(when)}</time> : "Date unknown"}
                  </span>
                </span>
              </span>
            </>
          );
          const style = "group relative flex h-full min-h-52 flex-col justify-between overflow-hidden rounded-panel bg-card p-6 transition-[translate] duration-350 ease-glide";
          return (
            <li key={`${textOf(u.url, `${project}-${version}-${i}`)}`}>
              {href
                ? <a href={href} className={`${style} hover:-translate-y-1`}>{body}</a>
                : <div className={style}>{body}</div>}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
