"use client";

import { useSyncExternalStore } from "react";
import { siteDefaults, type Site } from "@/lib/website";

let site: Site = siteDefaults;
let asked = false;
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  if (!asked) {
    asked = true;
    fetch("/site.json", { signal: AbortSignal.timeout(8000) })
      .then((res) => (res.ok ? (res.json() as Promise<Site>) : siteDefaults))
      .then((answer) => {
        site = answer;
        listeners.forEach((tell) => tell());
      })
      .catch(() => {}); // The defaults are already on the page.
  }
  return () => void listeners.delete(listener);
}

/** The website settings from the dashboard. Pages are built with the defaults and change once the Worker has answered. */
export const useSite = () => useSyncExternalStore(subscribe, () => site, () => siteDefaults);
