"use client";

import { useSyncExternalStore } from "react";
import { siteDefaults, type Site } from "@/lib/website";

/** Asks the Worker once per page load, and only when something on the page needs the answer. `fresh` skips the browser cache. `always` asks again whenever a component starts listening. */
function ask<T>(path: string, fallback: T, options?: { fresh?: boolean; always?: boolean; giveUp?: () => T }) {
  let now = fallback;
  let asked = false;
  const listeners = new Set<() => void>();
  let tries = 0;
  const load = () => {
    fetch(path, { cache: options?.fresh ? "no-store" : "default", signal: AbortSignal.timeout(8000) })
      .then((res) => (res.ok ? (res.json() as Promise<T>) : Promise.reject()))
      .then((answer) => {
        tries = 0;
        now = answer;
        listeners.forEach((tell) => tell());
      })
      .catch(() => {
        // The fallback is already on the page. Ask again a few times, in case it was a short problem.
        tries++;
        if (tries <= 3 && listeners.size) setTimeout(load, 2000 * tries);
        else if (options?.giveUp && listeners.size) {
          // Not forever: say the answer could not be checked, so pages can offer a retry.
          now = options.giveUp();
          listeners.forEach((tell) => tell());
        }
      });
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
    retry() {
      tries = 0;
      now = fallback;
      listeners.forEach((tell) => tell());
      load();
    },
  };
}

const site = ask<Site>("/site.json", siteDefaults);
/** `picture` stays undefined until the Worker has answered, so the header doesn't flash "Log in" for someone who is signed in. */
const access = ask<Me>("/dashboard/access", { name: null, open: false }, { giveUp: () => ({ name: null, open: false, picture: null, failed: true }) });

export type Me = { id?: string; name: string | null; picture?: string | null; open: boolean; failed?: boolean; shown?: string; look?: "cream" | "ink" | "device"; motion?: "device" | "less"; size?: "normal" | "large"; space?: "normal" | "compact"; links?: "always" | "hover"; named?: boolean; clock?: "24" | "12"; contrast?: "normal" | "high"; width?: "normal" | "wide"; start?: "overview" | "applications" | "messages" | "last"; confirm?: boolean };

/** The website settings from the dashboard. Pages are built with the defaults and change once the Worker has answered. */
export const useSite = () => useSyncExternalStore(site.subscribe, site.get, site.first);

/** Who is signed in, by Discord username, their profile picture, and whether they can open the staff dashboard. `shown` is the name they chose, or the Discord username. */
export const useMe = () => useSyncExternalStore(access.subscribe, access.get, access.first);
/** Ask again after /dashboard/access could not be reached. */
export const reloadAccess = () => access.retry();
/** After they save, so the header and the look change without another visit. */
export const noteMe = (patch: Partial<Me>) => access.patch(patch);
export const useDashboardOpen = () => useMe().open;

/** Staff on the About page, grouped by role. `v=7` skips a copy the browser kept from before ratings and every staff role were shown. */
export type Group = { role: string; people: { id: string; name: string; username: string; picture: string; roles?: string[]; pronouns?: string; messages?: true; rating?: number; ratings?: number }[] };
/** Loading until the Worker answers. A failed answer stays failed, so it is not shown as an empty team. */
export type TeamState = { state: "loading" | "ready" | "failed"; groups: Group[] };
const teamStart: TeamState = { state: "loading", groups: [] };
let teamNow = teamStart;
let teamAsked = false;
const teamListeners = new Set<() => void>();
const tellTeam = () => teamListeners.forEach((tell) => tell());
function loadTeam() {
  fetch("/team.json?v=7", { cache: "no-store", signal: AbortSignal.timeout(8000) })
    .then((res) => (res.ok ? (res.json() as Promise<unknown>) : Promise.reject()))
    .then((body) => {
      // A list from the Worker is the only thing that counts as an answer. Anything else is a problem, not an empty team.
      if (!Array.isArray(body)) throw new Error("team");
      const groups = (body as Group[])
        .filter((group) => !!group && typeof group === "object" && Array.isArray(group.people))
        .map((group) => ({ ...group, people: group.people.filter((person) => !!person && typeof person === "object") }));
      teamNow = { state: "ready", groups };
      tellTeam();
    })
    .catch(() => {
      teamNow = { state: "failed", groups: [] };
      tellTeam();
    });
}
/** Ask again after the team list failed. */
export function reloadTeam() {
  teamNow = teamStart;
  tellTeam();
  loadTeam();
}
// One stable subscribe function, so a re-render does not start the request again.
function subscribeTeam(listener: () => void) {
  teamListeners.add(listener);
  if (!teamAsked) {
    teamAsked = true;
    loadTeam();
  }
  return () => {
    teamListeners.delete(listener);
    // The next visit asks again, so a role someone lost does not stay on the page.
    if (!teamListeners.size) teamAsked = false;
  };
}
export const useTeamState = () => useSyncExternalStore(subscribeTeam, () => teamNow, () => teamStart);
