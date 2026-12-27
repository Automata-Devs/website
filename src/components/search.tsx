"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/icon";
import { MenuGroup, MenuLink } from "@/components/menu";
import type { IconName } from "@/lib/icons";
import { roles } from "@/lib/roles";
import { projects } from "@/lib/site";

/** `inside` hits are part of a page, so an empty search leaves them out. */
type Hit = { title: string; href: string; icon: IconName; words: string; inside?: true };

/** Everything the search can find. `words` are other ways people may ask for it. */
const hits: Hit[] = [
  { title: "Home", href: "/", icon: "home", words: "start main front page" },
  { title: "Projects", href: "/projects", icon: "code", words: "work bots plugins apps mods" },
  ...projects.map((p) => ({ title: p.name, href: `/projects/${p.slug}`, icon: p.slug, words: `${p.kind} ${p.summary}`, inside: true as const })),
  { title: "About", href: "/about", icon: "people", words: "who we are team contributors contact email" },
  { title: "Join us", href: "/join", icon: "welcome", words: "discord server community invite" },
  { title: "News", href: "/news", icon: "promote", words: "announcements updates releases versions" },
  { title: "Support", href: "/support", icon: "question", words: "help customer support chat assistant ticket question problem bug" },
  { title: "Status", href: "/status", icon: "fast", words: "online down uptime bot website database discord applications releases working" },
  { title: "Settings", href: "/settings", icon: "settings", words: "account profile discord display name pronouns appearance theme dark text size spacing links header clock time privacy sign out logout" },
  { title: "Staff roles", href: "/roles", icon: "roles", words: "staff jobs positions" },
  ...roles.map((r) => ({ title: r.name, href: "/roles", icon: r.icon, words: `staff role ${r.was ?? ""} ${r.about}`, inside: true as const })),
  { title: "Staff application", href: "/staff", icon: "apply", words: "apply form become staff application status" },
  { title: "Impressum", href: "/impressum", icon: "link", words: "legal imprint contact" },
  { title: "Privacy", href: "/privacy", icon: "lock", words: "privacy data cookies gdpr avg" },
  { title: "Terms", href: "/terms", icon: "edit", words: "terms of service rules legal" },
];

/** Every word typed must be in the title or its words. Title matches come first. */
export function find(query: string) {
  const asked = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (!asked.length) return hits.filter((h) => !h.inside);
  const inTitle = (h: Hit) => asked.every((w) => h.title.toLowerCase().includes(w));
  return hits.filter((h) => asked.every((w) => `${h.title} ${h.words}`.toLowerCase().includes(w))).sort((a, b) => +inTitle(b) - +inTitle(a));
}

const round = "grid size-11 shrink-0 cursor-pointer place-items-center rounded-full transition-[scale] duration-300 ease-glide hover:scale-110 active:scale-97";

/** The search button in the menu bar. It slides in a panel like the menu's. Ctrl+K, ⌘K or / opens it too. */
export function Search() {
  const panel = useRef<HTMLDialogElement>(null);
  const field = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const router = useRouter();
  const found = find(query);
  const open = () => {
    setQuery("");
    panel.current?.showModal();
    field.current?.focus();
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
              router.push(found[0].href);
            }}
            className="mb-5 flex min-h-12 items-center gap-3 rounded-2xl bg-card px-4 focus-within:outline-3 focus-within:outline-offset-0 focus-within:outline-foreground"
          >
            <Icon name="search" />
            <input
              ref={field}
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Pages, projects, roles"
              aria-label="Search the website"
              aria-controls="search-results"
              autoComplete="off"
              enterKeyHint="go"
              className="min-w-0 grow bg-transparent py-3 font-bold outline-none [&::-webkit-search-cancel-button]:appearance-none placeholder:font-normal placeholder:text-muted-foreground"
            />
          </form>
          <nav id="search-results" aria-label="Search results" aria-live="polite" className="grid gap-5">
            {found.length ? (
              <MenuGroup title={query.trim() ? `${found.length} found` : "Pages"}>
                {found.map((h) => <MenuLink key={h.title} href={h.href} icon={h.icon} here={false}>{h.title}</MenuLink>)}
              </MenuGroup>
            ) : (
              <p className="pl-4 text-muted-foreground">Nothing found for “{query.trim()}”. Try another word.</p>
            )}
          </nav>
        </div>
      </dialog>
    </>
  );
}
