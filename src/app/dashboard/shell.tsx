"use client";

import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/icon";
import { Logo } from "@/components/logo";
import { Menu } from "@/components/menu";
import { Bone } from "@/components/ui/states";
import { all, type Area, type Dashboard } from "@/lib/dashboard";
import { find, settingHits, snippet, type Hit } from "@/lib/find";
import { count } from "@/lib/format";
import { groups, isSettings, views, type View } from "./views";

type Waiting = Partial<Record<View, number>>;

const Count = ({ n }: { n?: number }) => !!n && (
  <span className="inline-flex h-6 min-w-6 shrink-0 items-center justify-center rounded-full bg-foreground px-1.5 text-sm font-bold text-background group-aria-[current]:bg-background group-aria-[current]:text-foreground">{count(n)}<span className="sr-only"> waiting</span></span>
);

/** The menu: quiet rows, so that only where you are and what waits stands out. */
const Links = ({ shown, view, waiting }: { shown: View[]; view: View; waiting: Waiting }) => groups.map(({ title, views: part }) => {
  const mine = part.filter((v) => shown.includes(v));
  return mine.length > 0 && (
    <div key={title ?? ""}>
      {title && <h2 className="mb-1 px-3 text-base font-normal tracking-normal text-muted-foreground">{title}</h2>}
      <ul>
        {mine.map((v) => (
          <li key={v}>
            <a href={`#${v}`} aria-current={v === (isSettings(view) ? "settings" : view) ? "page" : undefined} className="group flex min-h-11 items-center gap-3 rounded-xl px-3 transition-colors duration-200 hover:bg-foreground/8 focus-visible:outline-offset-0 aria-[current]:bg-foreground aria-[current]:font-bold aria-[current]:text-background side:pointer-fine:min-h-10">
              <Icon name={views[v].icon} className="size-5" />
              <span className="min-w-0 grow">{views[v].label}</span>
              <Count n={waiting[v]} />
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
});

const Account = ({ name }: { name: string }) => (
  <div className="border-t px-3 pt-2 text-base">
    <p className="truncate" title={name}>Signed in as <b className="font-bold">{name}</b></p>
    {/* Both load a page, so the browser asks first when a message wasn’t posted yet. */}
    {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- see above */}
    <p className="flex flex-wrap gap-x-5"><a href="/" className="text-link side:min-h-9">Website</a><a href="/logout?to=dashboard" className="text-link side:min-h-9">Sign out</a></p>
    <p className="flex flex-wrap gap-x-4 text-muted-foreground *:py-1 *:hover:underline"><a href="/impressum">Impressum</a><a href="/privacy">Privacy</a><a href="/terms">Terms</a></p>
  </div>
);

/** Goes to any part or setting by typing a piece of its name. */
function Jump({ shown, areas, dialog }: { shown: View[]; areas: Area[]; dialog: React.RefObject<HTMLDialogElement | null> }) {
  const [query, setQuery] = useState("");
  const hits: Hit[] = [
    ...groups.flatMap((g) => g.views).filter((v) => shown.includes(v)).map((v) => ({ title: views[v].label, href: `#${v}`, icon: views[v].icon, words: views[v].about })),
    ...settingHits(all.filter((f) => areas.includes(f.area))).map((hit) => ({ ...hit, href: hit.href.slice(hit.href.indexOf("#")), where: "Settings" })),
  ];
  const found = find(query, hits).slice(0, 12);
  return (
    <dialog
      ref={dialog}
      aria-label="Search the dashboard"
      onClose={() => setQuery("")}
      onClick={(e) => (e.target === e.currentTarget || (e.target as Element).closest("a")) && e.currentTarget.close()}
      onKeyDown={(e) => {
        const step = e.key === "ArrowDown" ? 1 : e.key === "ArrowUp" ? -1 : 0;
        if (!step) return;
        e.preventDefault();
        const stops = [...e.currentTarget.querySelectorAll<HTMLElement>("input, a")];
        stops[(stops.indexOf(document.activeElement as HTMLElement) + step + stops.length) % stops.length]?.focus();
      }}
      className="mx-auto mt-4 mb-auto max-h-[calc(100dvh-2rem)] w-[min(36rem,calc(100vw-2rem))] overflow-y-auto overscroll-contain rounded-panel border-2 border-foreground bg-background text-foreground backdrop:bg-[#1c1d20]/50 side:mt-[12vh] side:max-h-[76dvh]"
    >
      <div className="p-3">
        <form onSubmit={(e) => { e.preventDefault(); if (!found[0]) return; dialog.current?.close(); location.hash = found[0].href; }} className="flex min-h-12 items-center gap-3 rounded-2xl bg-card pr-1 pl-4 focus-within:outline-3 focus-within:outline-foreground">
          <Icon name="search" className="size-5" />
          <input type="search" autoFocus value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Where do you want to go?" aria-label="Search the dashboard" autoComplete="off" enterKeyHint="go" className="min-w-0 grow bg-transparent py-3 outline-none placeholder:text-muted-foreground [&::-webkit-search-cancel-button]:appearance-none" />
          <button type="button" aria-label="Close search" onClick={() => dialog.current?.close()} className="grid size-11 shrink-0 cursor-pointer place-items-center rounded-full"><Icon name="close" className="size-4" /></button>
        </form>
        <p role="status" className="sr-only">{query.trim() && `${found.length} ${found.length === 1 ? "result" : "results"}`}</p>
        {found.length ? (
          <ul className="mt-2">
            {found.map((hit) => {
              const note = query.trim() && hit.inside ? snippet(hit, query) : hit.where;
              return (
                <li key={hit.href}>
                  <a href={hit.href} className="flex min-h-12 items-center gap-3 rounded-2xl px-4 py-2 hover:bg-card focus-visible:bg-foreground focus-visible:text-background focus-visible:outline-none">
                    <Icon name={hit.icon} className="size-5" />
                    <span className="min-w-0"><span className="block font-bold wrap-anywhere">{hit.title}</span>{note && <span className="block text-base wrap-anywhere opacity-75">{note}</span>}</span>
                  </a>
                </li>
              );
            })}
          </ul>
        ) : <p className="px-4 py-6 text-muted-foreground wrap-anywhere">Nothing found for “{query.trim()}”. Try a shorter word, such as “ban” or “welcome”.</p>}
      </div>
    </dialog>
  );
}

const Name = () => <p className="flex min-h-11 items-center gap-3 font-bold"><Logo className="w-11" />Staff dashboard</p>;
// The bar at the bottom of a small screen has room for two more parts, for what someone most likely comes for.
const handy: View[] = ["applications", "support", "members", "appeals", "leave", "talks", "my-leave"];
const tab = "group relative flex h-16 min-w-0 flex-1 cursor-pointer flex-col items-center justify-center gap-1 text-xs aria-[current]:font-bold -outline-offset-4";
const TabIcon = ({ icon, n }: { icon: React.ComponentProps<typeof Icon>["name"]; n?: number }) => (
  <span className="relative rounded-full px-4 py-1 group-aria-[current]:bg-foreground group-aria-[current]:text-background">
    <Icon name={icon} className="size-5" />
    {!!n && <span className="absolute -top-1 left-8 flex h-5 min-w-5 items-center justify-center rounded-full border-2 border-background bg-foreground px-1 font-bold text-background">{count(n)}<span className="sr-only"> waiting, </span></span>}
  </span>
);

/** The dashboard's own surroundings: its menu beside it, or at the bottom of a small screen. Without `data` it is still loading. */
export function Shell({ data, shown = [], view = "overview", children }: { data?: Dashboard; shown?: View[]; view?: View; children: React.ReactNode }) {
  const jump = useRef<HTMLDialogElement>(null);
  const main = useRef<HTMLElement>(null);
  const waiting: Waiting = data?.waiting ?? {};
  const near: View[] = [...(shown.includes("overview") ? ["overview" as const] : []), ...handy.filter((v) => shown.includes(v)).slice(0, 2)];
  const rest = Object.entries(waiting).reduce((sum, [v, n]) => sum + (near.includes(v as View) ? 0 : n ?? 0), 0);

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      const typing = e.target instanceof HTMLElement && e.target.closest("input, textarea, select, [contenteditable]");
      if (!((e.ctrlKey || e.metaKey) && e.key === "k") && (e.key !== "/" || typing)) return;
      if (document.querySelector("dialog[open], [role=alertdialog]")) return;
      e.preventDefault();
      jump.current?.showModal();
    };
    addEventListener("keydown", key);
    return () => removeEventListener("keydown", key);
  }, []);

  return (
    <div className="flex min-h-svh flex-col side:flex-row">
      <button type="button" onClick={() => main.current?.focus()} className="ink fixed top-3 left-3 z-50 -translate-y-24 rounded-full px-5 py-3 font-bold focus:translate-y-0">Skip to content</button>
      <header className="sticky top-0 z-30 border-b bg-background side:hidden">
        <div className="page flex h-16 items-center justify-between gap-4">
          <Name />
          {data && <button type="button" aria-label="Search the dashboard" aria-haspopup="dialog" onClick={() => jump.current?.showModal()} className="-mr-2.5 grid size-11 cursor-pointer place-items-center rounded-full"><Icon name="search" className="size-6" /></button>}
        </div>
      </header>
      <aside aria-label="Menu" className="sticky top-0 flex h-svh w-68 shrink-0 flex-col gap-3 overflow-y-auto border-r bg-card p-3 max-side:hidden">
        <div className="px-2"><Name /></div>
        {data ? (
          <>
            <button type="button" aria-haspopup="dialog" aria-keyshortcuts="Control+K /" onClick={() => jump.current?.showModal()} className="flex min-h-11 shrink-0 cursor-pointer items-center gap-3 rounded-xl border border-muted-foreground bg-background px-3 text-left transition-colors duration-200 hover:border-foreground">
              <Icon name="search" className="size-5" /><span className="grow">Search</span><kbd className="font-sans text-sm text-muted-foreground">Ctrl K</kbd>
            </button>
            <nav aria-label="Dashboard" className="grid gap-3"><Links shown={shown} view={view} waiting={waiting} /></nav>
            <div className="mt-auto"><Account name={data.user.name} /></div>
          </>
        ) : <div aria-hidden className="grid gap-3 px-3 pt-4">{[0, 1, 2, 3, 4, 5].map((i) => <Bone key={i} className="h-5 w-3/5 bg-border" />)}</div>}
      </aside>
      <main ref={main} tabIndex={-1} className="min-w-0 grow outline-none">{children}</main>
      {data && (
        <nav aria-label="Most used" className="fixed inset-x-0 bottom-0 z-30 flex border-t bg-background px-2 pb-[env(safe-area-inset-bottom)] side:hidden">
          {near.map((v) => <a key={v} href={`#${v}`} aria-current={v === view ? "page" : undefined} className={tab}><TabIcon icon={views[v].icon} n={waiting[v]} />{views[v].label}</a>)}
          <Menu label="Dashboard" trigger={{ className: tab, children: <><TabIcon icon="menu" n={rest} />All parts</> }}>
            <Links shown={shown} view={view} waiting={waiting} />
            <Account name={data.user.name} />
          </Menu>
        </nav>
      )}
      {data && <Jump shown={shown} areas={data.areas} dialog={jump} />}
    </div>
  );
}
