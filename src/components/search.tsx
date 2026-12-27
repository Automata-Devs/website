"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Icon } from "@/components/icon";
import { MenuGroup } from "@/components/menu";
import { useDashboardOpen } from "@/lib/live";
import { find, siteHits, snippet, type Hit } from "@/lib/search";

const round = "grid size-11 shrink-0 cursor-pointer place-items-center rounded-full transition-[scale] duration-300 ease-glide hover:scale-110 active:scale-97";

const load = <T,>(path: string) => fetch(path, { signal: AbortSignal.timeout(8000) }).then((res) => (res.ok ? (res.json() as Promise<T>) : null)).catch(() => null);
/** Discord's formatting marks, which the news page shows as plain text. */
const unmark = (text: string) => text.replace(/<a?(:\w+:)\d+>/g, "$1").replace(/<#\d+>/g, "Discord").replace(/<@[!&]?\d+>/g, "").replace(/\*\*|__|~~|\|\||`+/g, "").replace(/^(#{1,3}|-#) /gm, "");

type Story = { title: string; text: string };
type Update = { slug: Hit["icon"]; project: string; version: string; title: string };
type Group = { role: string; people: { name: string; username: string; pronouns?: string }[] };
type Contributor = { login: string; projects: string[] };

/** News, releases, the team and contributors, which are not in the page itself. */
async function liveHits(): Promise<Hit[]> {
  const [stories, updates, team, contributors] = await Promise.all([
    load<Story[]>("/news.json"),
    load<Update[]>("/updates.json"),
    load<Group[]>("/team.json?v=7"),
    load<Contributor[]>("/contributors.json"),
  ]);
  return [
    ...(stories ?? []).map((story) => ({ title: story.title || "Announcement", href: "/news", icon: "promote" as const, words: unmark(story.text), where: "News", inside: true as const })),
    ...(updates ?? []).map((update) => ({ title: `${update.project} ${update.version}`, href: "/news", icon: update.slug, words: update.title, where: "News", inside: true as const })),
    ...(team ?? []).flatMap((group) => group.people.map((person) => ({ title: person.name, href: "/about", icon: "people" as const, words: `${person.username} ${person.pronouns ?? ""} ${group.role}`, where: "About", inside: true as const }))),
    ...(contributors ?? []).map((person) => ({ title: person.login, href: "/about", icon: "github" as const, words: person.projects.join(" "), where: "Contributors", inside: true as const })),
  ];
}

/** The search button in the menu bar. It slides in a panel like the menu's. Ctrl+K, ⌘K or / opens it too. */
export function Search() {
  const panel = useRef<HTMLDialogElement>(null);
  const field = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const [live, setLive] = useState<Hit[]>([]);
  const staff = useDashboardOpen();
  const hits = useMemo(() => [...siteHits(staff), ...live], [staff, live]);
  const matches = find(query, hits);
  // A long list stays scannable. The count still says how many matched.
  const found = matches.slice(0, 20);
  const open = () => {
    setQuery("");
    panel.current?.showModal();
    field.current?.focus();
    void liveHits().then(setLive);
  };
  const close = () => panel.current?.close();

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      const typing = e.target instanceof HTMLElement && e.target.closest("input, textarea, select, [contenteditable]");
      if (((e.ctrlKey || e.metaKey) && e.key === "k") || (e.key === "/" && !typing)) {
        e.preventDefault();
        if (!panel.current?.open) open();
      }
    };
    addEventListener("keydown", key);
    return () => removeEventListener("keydown", key);
  }, []);

  return (
    <>
      <button type="button" aria-label="Search" aria-haspopup="dialog" aria-keyshortcuts="Control+K /" onClick={open} className={`ml-auto ${round}`}>
        <Icon name="search" className="size-6" />
      </button>
      <dialog
        ref={panel}
        aria-label="Search"
        onClick={(e) => (e.target === e.currentTarget || (e.target as Element).closest("a")) && close()}
        className="menu ink"
      >
        <div className="min-h-full px-4 pb-6 md:px-6">
          <div className="flex h-18 items-center justify-between pl-4 md:h-20">
            <p className="text-item font-bold">Search</p>
            <button type="button" aria-label="Close search" onClick={close} className={`bg-card ${round}`}>
              <Icon name="close" className="size-5" />
            </button>
          </div>
          <form
            role="search"
            onSubmit={(e) => {
              e.preventDefault();
              if (!found[0]) return;
              close();
              // A result can be a place on a page, such as /support#appeal.
              location.assign(found[0].href);
            }}
            className="mb-5 flex min-h-12 items-center gap-3 rounded-2xl bg-card px-4 focus-within:outline-3 focus-within:outline-offset-0 focus-within:outline-foreground"
          >
            <Icon name="search" />
            <input
              ref={field}
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search the website"
              aria-label="Search the website"
              aria-controls="search-results"
              autoComplete="off"
              enterKeyHint="go"
              className="min-w-0 grow bg-transparent py-3 font-bold outline-none [&::-webkit-search-cancel-button]:appearance-none placeholder:font-normal placeholder:text-muted-foreground"
            />
          </form>
          <nav id="search-results" aria-label="Search results" aria-live="polite" className="grid gap-5">
            {found.length ? (
              <MenuGroup title={query.trim() ? (matches.length > found.length ? `${found.length} of ${matches.length} results` : `${matches.length} ${matches.length === 1 ? "result" : "results"}`) : "Pages"}>
                {found.map((hit) => {
                  const note = query.trim() ? snippet(hit, query) : "";
                  return (
                    <li key={`${hit.href} ${hit.title}`}>
                      {/* A normal link, because Next's don’t announce a new #hash on the page you are already on. */}
                      <a
                        href={hit.href}
                        className="group flex min-h-12 items-center gap-3 rounded-2xl bg-card px-4 py-2 font-bold transition-[background-color,color,scale] duration-300 ease-glide hover:bg-border active:scale-97 active:duration-100"
                      >
                        <Icon name={hit.icon} />
                        <span className="min-w-0 grow">
                          <span className="block wrap-anywhere">{hit.title}</span>
                          {note && <span className="mt-0.5 block wrap-anywhere text-base font-normal text-muted-foreground">{note}</span>}
                        </span>
                        <Icon name="arrow" className="size-4 transition-[translate] duration-300 ease-glide group-hover:translate-x-1" />
                      </a>
                    </li>
                  );
                })}
              </MenuGroup>
            ) : (
              <div className="grid justify-items-start gap-4 pl-4">
                <p className="text-muted-foreground">Nothing found for “{query.trim()}”.</p>
                <button type="button" onClick={() => { setQuery(""); field.current?.focus(); }} className="min-h-11 cursor-pointer rounded-full bg-card px-4 font-bold transition-[background-color,scale] duration-300 ease-glide hover:bg-border active:scale-97">Clear the search</button>
              </div>
            )}
          </nav>
        </div>
      </dialog>
    </>
  );
}
