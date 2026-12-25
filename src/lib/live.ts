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
  };
}

const site = ask<Site>("/site.json", siteDefaults);
const access = ask<{ name: string | null; open: boolean; staff: boolean }>("/dashboard/access", { name: null, open: false, staff: false });

/** The website settings from the dashboard. Pages are built with the defaults and change once the Worker has answered. */
export const useSite = () => useSyncExternalStore(site.subscribe, site.get, site.first);

/** Who is signed in, by Discord username, and whether they can open the staff dashboard and ask for leave. Nobody else gets to see a link to those. */
export const useMe = () => useSyncExternalStore(access.subscribe, access.get, access.first);
export const useDashboardOpen = () => useMe().open;
