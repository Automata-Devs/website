"use client";

import { useSyncExternalStore } from "react";
import { siteDefaults, type Site } from "@/lib/website";

/** Asks the Worker once per page load, and only when something on the page needs the answer. `fresh` skips the browser cache. `always` asks again whenever a component starts listening. */
function ask<T>(path: string, fallback: T, options?: { fresh?: boolean; always?: boolean }) {
  let now = fallback;
  let asked = false;
  const listeners = new Set<() => void>();
  const load = () => {
    fetch(path, { cache: options?.fresh ? "no-store" : "default", signal: AbortSignal.timeout(8000) })
      .then((res) => (res.ok ? (res.json() as Promise<T>) : fallback))
      .then((answer) => {
        now = answer;
        listeners.forEach((tell) => tell());
      })
      .catch(() => {}); // The fallback is already on the page.
  };
  return {
    subscribe(listener: () => void) {
      listeners.add(listener);
      if (!asked || options?.always) {
        asked = true;
        load();
      }
      return () => void listeners.delete(listener);
    },
    get: () => now,
    first: () => fallback,
    patch(part: Partial<T>) {
      now = { ...now, ...part };
      listeners.forEach((tell) => tell());
    },
  };
}

const site = ask<Site>("/site.json", siteDefaults);
/** `picture` stays undefined until the Worker has answered, so the header doesn't flash "Log in" for someone who is signed in. */
const access = ask<Me>("/dashboard/access", { name: null, open: false });

export type Me = { id?: string; name: string | null; picture?: string | null; open: boolean; shown?: string; look?: "cream" | "ink" | "device"; motion?: "device" | "less"; size?: "normal" | "large"; space?: "normal" | "compact"; links?: "always" | "hover"; named?: boolean; clock?: "24" | "12"; contrast?: "normal" | "high"; width?: "normal" | "wide"; start?: "overview" | "applications" | "messages" | "last"; confirm?: boolean };

/** The website settings from the dashboard. Pages are built with the defaults and change once the Worker has answered. */
export const useSite = () => useSyncExternalStore(site.subscribe, site.get, site.first);

/** Who is signed in, by Discord username, their profile picture, and whether they can open the staff dashboard. `shown` is the name they chose, or the Discord username. */
export const useMe = () => useSyncExternalStore(access.subscribe, access.get, access.first);
/** After they save, so the header and the look change without another visit. */
export const noteMe = (patch: Partial<Me>) => access.patch(patch);
export const useDashboardOpen = () => useMe().open;

/** Staff on the About page, grouped by role. Empty until the Worker answers, and when Discord can't. `v=7` skips a copy the browser kept from before ratings and every staff role were shown. */
export type Group = { role: string; people: { id: string; name: string; username: string; picture: string; roles?: string[]; pronouns?: string; messages?: true; rating?: number; ratings?: number }[] };
const team = ask<Group[]>("/team.json?v=7", [], { fresh: true, always: true });
export const useTeam = () => useSyncExternalStore(team.subscribe, team.get, team.first);
