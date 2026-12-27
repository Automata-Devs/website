"use client";

import { useEffect, useState } from "react";
import { Icon } from "@/components/icon";
import { Loading } from "@/components/loading";
import { usesHour12 } from "@/lib/clock";
import { follow, type Refused } from "@/lib/follow";
import { toast } from "@/components/ui/toast";
import { Rolling } from "./motion";

/** What worker/dashboard.js answers when a change isn't saved. Other answers are sentences already. */
const refusals: Record<string, React.ReactNode> = {
  signin: <>Your sign-in has ended. <a href="/login?to=dashboard" target="_blank" className="underline underline-offset-4">Sign in again in a new tab</a>, then come back and try once more.</>,
  access: "Your roles don’t allow this anymore. Nothing was saved.",
  join: "You’re not in our Discord server anymore. Nothing was saved.",
  failed: "We couldn’t confirm that this was saved. Reload the page to see how it is now.",
};

const words = (error: string): React.ReactNode => refusals[error] ?? error;

export type Note = { ok: boolean; text: React.ReactNode };

/** Sends a change to worker/dashboard.js. The error is what the person reads. Messages about an earlier try go away. */
export const post = <T,>(path: string, body: unknown): Promise<T | { error: React.ReactNode }> => {
  toast.clear();
  return fetch(path, { method: "POST", ...(body instanceof FormData ? { body } : { headers: { "content-type": "application/json" }, body: JSON.stringify(body) }) })
    .then((res) => res.json() as Promise<T | { error: string }>)
    .catch(() => ({ error: "failed" }))
    .then((answer) => (Object(answer).error ? { error: words((answer as { error: string }).error) } : answer));
};

export const Status = ({ note }: { note?: Note }) => (
  <p role="status" className="flex items-center gap-2 font-bold empty:hidden">{note && <><Icon name={note.ok ? "check" : "error"} /><span>{note.text}</span></>}</p>
);

/** Why there is nothing new, in words. */
export const trouble = (error: string, live = true) => (error === "failed" ? `Discord or our own server didn’t answer. ${live ? "We keep trying." : "Reload the page to try again."}` : words(error));
/** They may not see this anymore, so it goes away. */
export const shut = (error: string) => error === "access" || error === "join";

/**
 * Loads a part of the dashboard and keeps it up to date, unless `also` is false. For the rest of `also`, see follow(). After reload() the old answer stays until the new one is there.
 * `of` is the path the answer belongs to, because after a change of path the old answer stays too.
 */
export function useAnswer<T>(path: string, also: string | false = "") {
  const [state, setState] = useState<{ data?: T; error?: React.ReactNode; of?: string }>({});
  const [turn, setTurn] = useState(0);
  useEffect(() => follow<T>(path, also, (answer, missed) => setState((now) => {
    if (!Object(answer).error) return { data: answer as T, of: path };
    const { error } = answer as Refused;
    if (shut(error) || now.of !== path) return { error: trouble(error, also !== false) };
    // One missed answer is nothing to bother anyone with.
    return missed < 2 && error !== "signin" ? now : { ...now, error: trouble(error, also !== false) };
  })), [path, also, turn]);
  return { ...state, reload: () => setTurn((n) => n + 1) };
}

/** What stands there until the answer has come. */
export const Waiting = ({ error }: { error?: React.ReactNode }) => (error ? <Status note={{ ok: false, text: error }} /> : <Loading />);

export const when = (at: string | number) => new Date(typeof at === "number" ? at : at.includes("T") ? at : `${at.replace(" ", "T")}Z`).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", hour12: usesHour12() });

/** The big numbers at the top of a page. */
export const Numbers = ({ of }: { of: [label: string, number: number | null][] }) => (
  <dl className="grid grid-cols-3 items-start gap-4 border-y-2 border-foreground py-8">
    {of.map(([label, number]) => (
      <div key={label} className="flex flex-col-reverse justify-end">
        <dt>{label}</dt>
        <dd className="text-name font-bold">{number === null ? "?" : <Rolling value={number} />}</dd>
      </div>
    ))}
  </dl>
);
