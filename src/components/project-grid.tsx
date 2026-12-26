"use client";

import { useEffect, useId, useState } from "react";
import { Icon } from "@/components/icon";
import { ProjectCard } from "@/components/project-card";
import { useSite } from "@/lib/live";
import { platforms, projects, type Platform } from "@/lib/site";

/** Every listed project as a card. */
export function ProjectGrid() {
  const { shown } = useSite().projects;
  return (
    <ul className="grid gap-4 md:grid-cols-2 md:gap-6">
      {projects.filter((p) => shown.includes(p.slug)).map((p) => (
        <li key={p.slug} className="reveal"><ProjectCard project={p} /></li>
      ))}
    </ul>
  );
}

const chip = "inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full border px-4 font-bold transition-[background-color,border-color,color] duration-200 hover:border-foreground aria-pressed:border-accent aria-pressed:bg-accent-soft aria-pressed:text-accent";

/** The projects with a search field and a filter per platform. "?on=discord" picks a platform, so the home page can link to one. */
export function ProjectBrowser() {
  const { shown } = useSite().projects;
  const [on, setOn] = useState<Platform | null>(null);
  const [query, setQuery] = useState("");
  const search = useId();
  useEffect(() => {
    const asked = new URLSearchParams(location.search).get("on");
    // Read once from the address, after the page has been built without it.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (platforms.some((p) => p.id === asked)) setOn(asked as Platform);
  }, []);
  const pick = (id: Platform | null) => {
    setOn(id);
    history.replaceState(null, "", id ? `?on=${id}` : location.pathname);
  };
  const words = query.trim().toLowerCase();
  const listed = projects.filter((p) => shown.includes(p.slug));
  const found = listed.filter((p) => (!on || p.platform === on) && (!words || `${p.name} ${p.kind} ${p.summary}`.toLowerCase().includes(words)));
  return (
    <div>
      <div className="reveal flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div role="group" aria-label="Platform" className="flex flex-wrap gap-2">
          <button type="button" aria-pressed={!on} onClick={() => pick(null)} className={chip}>All <span className="text-muted-foreground">{listed.length}</span></button>
          {platforms.map(({ id, name, icon }) => {
            const count = listed.filter((p) => p.platform === id).length;
            return count > 0 && (
              <button key={id} type="button" aria-pressed={on === id} onClick={() => pick(on === id ? null : id)} className={chip}>
                <Icon name={icon} className="size-4" />{name}
              </button>
            );
          })}
        </div>
        <label htmlFor={search} className="flex min-h-11 items-center gap-3 rounded-full border bg-card px-4 focus-within:border-accent md:w-72">
          <Icon name="search" className="size-4 text-muted-foreground" />
          <span className="sr-only">Search projects</span>
          <input id={search} type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search projects" className="w-full bg-transparent py-2 outline-none placeholder:text-muted-foreground" />
        </label>
      </div>
      <p aria-live="polite" className="sr-only">{found.length} {found.length === 1 ? "project" : "projects"} shown</p>
      {found.length ? (
        <ul className="mt-8 grid gap-4 md:grid-cols-2 md:gap-6">
          {found.map((p) => <li key={p.slug} className="swap"><ProjectCard project={p} /></li>)}
        </ul>
      ) : (
        <div className="mt-8 notch panel p-10 text-center">
          <p className="text-item font-bold">No project matches that</p>
          <button type="button" onClick={() => { setQuery(""); pick(null); }} className="text-link mt-2">Show every project</button>
        </div>
      )}
    </div>
  );
}
