"use client";

import { useSyncExternalStore } from "react";
import { siteDefaults, type Site } from "@/lib/website";

/** Asks the Worker once per page load, and only when something on the page needs the answer. */
function ask<T>(path: string, fallback: T) {
  let now = fallback;
  let asked = false;
  const listeners = new Set<() => void>();
  return {
    subscribe(listener: () => void) {
      listeners.add(listener);
      if (!asked) {
        asked = true;
        fetch(path, { signal: AbortSignal.timeout(8000) })
          .then((res) => (res.ok ? (res.json() as Promise<T>) : fallback))
          .then((answer) => {
            now = answer;
            listeners.forEach((tell) => tell());
          })
          .catch(() => {}); // The fallback is already on the page.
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

export type Me = { id?: string; name: string | null; picture?: string | null; open: boolean; shown?: string; look?: "cream" | "ink"; motion?: "device" | "less" };

/** The website settings from the dashboard. Pages are built with the defaults and change once the Worker has answered. */
export const useSite = () => useSyncExternalStore(site.subscribe, site.get, site.first);

/** Who is signed in, by Discord username, their profile picture, and whether they can open the staff dashboard. `shown` is the name they chose, or the Discord username. */
export const useMe = () => useSyncExternalStore(access.subscribe, access.get, access.first);
/** After they save, so the header and the look change without another visit. */
export const noteMe = (patch: Partial<Me>) => access.patch(patch);
export const useDashboardOpen = () => useMe().open;

/** Staff on the About page, grouped by role. Empty until the Worker answers, and when Discord can't. */
export type Group = { role: string; people: { id: string; name: string; username: string; picture: string; pronouns?: string; messages?: true }[] };
const team = ask<Group[]>("/team.json", []);
export const useTeam = () => useSyncExternalStore(team.subscribe, team.get, team.first);
