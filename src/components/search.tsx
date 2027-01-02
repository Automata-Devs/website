"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Icon } from "@/components/icon";
import { Ring, useShown } from "@/components/loading";
import { MenuGroup } from "@/components/menu";
import { Empty } from "@/components/ui/states";
import { useDashboardOpen } from "@/lib/live";
import { find, snippet, type Hit } from "@/lib/find";
import { siteHits } from "@/lib/search";

const round = "grid size-11 shrink-0 cursor-pointer place-items-center rounded-full transition-[scale] duration-300 ease-glide hover:scale-110 active:scale-97";

const load = <T,>(path: string) => fetch(path, { signal: AbortSignal.timeout(8000) }).then((res) => (res.ok ? (res.json() as Promise<T>) : null)).catch(() => null);
/** Discord's formatting marks, which the news page shows as plain text. */
const unmark = (text: string) => text.replace(/<a?(:\\w+:)\\d+>/g, "$1").replace(/<#\\d+>/g, "Discord").replace(/<@[!&]?\\d+>/g, "").replace(/\\*\\*|__|~~|\\|\\||`+/g, "").replace(/^(#{1,3}|-#) /gm, "");

type Story = { title: string; text: string };
type Update = { slug: Hit["icon"]; project: string; version: string; title: string };
type Group = { role: string; people: { name: string; username: string; pronouns?: string }[] };
type Contributor = { login: string; projects: string[] };

/** News, releases, the team and contributors, which are not in the page itself. Says which parts failed, so search never pretends they are empty. */
async function liveHits(): Promise<{ hits: Hit[]; failed: string[] }> {
  const [rawStories, rawUpdates, rawTeam, rawContributors] = await Promise.all([
    load<Story[]>("/news.json"),
    load<Update[]>("/updates.json"),
    load<Group[]>("/team.json?v=7"),
    load<Contributor[]>("/contributors.json"),
  ]);
  // An answer that is not a list counts as a failed part, so search never calls it empty.
  const list = <T,>(value: T[] | null, key: string, failed: string[]): T[] => {
    if (value === null) { failed.push(key); return []; }
    return Array.isArray(value) ? value.filter((item) => item && typeof item === "object") : [];
  };
  const failed: string[] = [];
  const stories = list(rawStories, "news", failed);
  const updates = list(rawUpdates, "releases", failed);
  const team = list(rawTeam, "team", failed);
  const contributors = list(rawContributors, "contributors", failed);
  const hits: Hit[] = [
    ...stories.map((story) => ({ title: story.title || "Announcement", href: "/news", icon: "promote" as const, words: unmark(typeof story.text === "string" ? story.text : ""), where: "News", inside: true as const })),
    ...updates.map((update) => ({ title: `${update.project ?? "Project"} ${update.version ?? ""}`.trim(), href: "/news", icon: update.slug ?? "code", words: typeof update.title === "string" ? update.title : "", where: "News", inside: true as const })),
    ...team.flatMap((group) => (Array.isArray(group.people) ? group.people : []).filter((person) => person && typeof person === "object").map((person) => ({ title: person.name || "Team member", href: "/about", icon: "people" as const, words: `${person.username ?? ""} ${person.pronouns ?? ""} ${group.role ?? ""}`, where: "About", inside: true as const }))),
    ...contributors.map((person) => ({ title: person.login || "Contributor", href: "/about", icon: "github" as const, words: (Array.isArray(person.projects) ? person.projects : []).join(" "), where: "Contributors", inside: true as const })),
  ];
  return { hits, failed };
}

/** The search button in the menu bar. It slides in a panel like the menu's. Ctrl+K, ⌘K or / opens it too. */
export function Search() {
  const panel = useRef<HTMLDialogElement>(null);
  const field = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const [live, setLive] = useState<Hit[]>([]);
  const [failed, setFailed] = useState<string[]>([]);
  const [asking, setAsking] = useState(false);
  const [turn, setTurn] = useState(0);
  const staff = useDashboardOpen();
  const hits = useMemo(() => [...siteHits(staff), ...live], [staff, live]);
  const matches = find(query, hits);
  // A long list stays scannable. The count still says how many matched.
  const found = matches.slice(0, 20);
  const searching = asking && !!query.trim();
  const slow = useShown(searching);

  useEffect(() => {
    if (!turn) return;
    let stop = false;
    void liveHits().then((answer) => {
      if (stop) return;
      setLive(answer.hits);
      setFailed(answer.failed);
      setAsking(false);
    });
    return () => { stop = true; };
  }, [turn]);

  const look = useCallback(() => {
    setAsking(true);
    setFailed([]);
    setTurn((n) => n + 1);
  }, []);
  const open = useCallback(() => {
    setQuery("");
    panel.current?.showModal();
    field.current?.focus();
    look();
  }, [look]);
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
  }, [open]);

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
            {searching && slow ? <Ring className="size-5" /> : <Icon name="search" className="size-5" />}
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
          <p role="status" aria-live="polite" className="sr-only">
            {searching ? "Searching pages, news, releases, the team and contributors." : ""}
          </p>
          <div id="search-results" className="grid gap-5">
            {searching && (
              <p className={`flex items-center gap-2 pl-4 text-base text-muted-foreground transition-opacity ${slow ? "opacity-100" : "opacity-0"}`}>
                <Ring className="size-4" /> Looking in news, releases, the team and contributors…
              </p>
            )}
            {failed.length > 0 && !asking && (
              <div role="alert" className="flex flex-wrap items-center gap-x-3 gap-y-2 rounded-2xl bg-card px-4 py-3 text-base">
                <Icon name="error" className="size-5" />
                <span className="min-w-0 grow wrap-anywhere">Some results couldn’t load ({failed.join(", ")}). Pages still work below.</span>
                <button type="button" onClick={look} className="min-h-11 cursor-pointer rounded-full px-3 font-bold underline underline-offset-4">Try again</button>
              </div>
            )}
            {found.length ? (
              <nav aria-label="Search results">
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
              </nav>
            ) : searching ? (
              <p className="pl-4 text-muted-foreground">Searching the whole website for “{query.trim()}”…</p>
            ) : query.trim() ? (
              <Empty
                compact
                icon="search"
                title={`Nothing found for “${query.trim()}”`}
                text="Check the spelling, try a shorter word, or search for a page such as Support or Status."
                action={<button type="button" onClick={() => { setQuery(""); field.current?.focus(); }} className="min-h-11 cursor-pointer rounded-full bg-card px-4 font-bold transition-[background-color,scale] duration-300 ease-glide hover:bg-border active:scale-97">Clear the search</button>}
              />
            ) : (
              <p className="pl-4 text-muted-foreground">Type a word to search the website.</p>
            )}
          </div>
        </div>
      </dialog>
    </>
  );
}
