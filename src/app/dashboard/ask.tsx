"use client";

import { useEffect, useState } from "react";
import { Icon } from "@/components/icon";
import { usesHour12 } from "@/lib/clock";
import { dateOf } from "@/lib/format";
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
  return fetch(path, {
    method: "POST",
    signal: AbortSignal.timeout(60000),
    ...(body instanceof FormData ? { body } : { headers: { "content-type": "application/json" }, body: JSON.stringify(body) }),
  })
    .then(async (res) => {
      // An error page from Cloudflare or a timeout is not JSON; treat it like no answer.
      const answer = (await res.json().catch(() => null)) as (T | { error: string }) | null;
      if (!answer) return { error: res.status === 413 ? "That is too big to send." : "failed" };
      return answer;
    })
    .catch(() => ({ error: "failed" }))
    .then((answer) => (Object(answer).error ? { error: words((answer as { error: string }).error) } : answer));
};

/** A line that says how something went. Problems stay on the page until they are fixed or tried again. */
export const Status = ({ note, onRetry }: { note?: Note; onRetry?: () => void }) => (
  <p role={note && !note.ok ? "alert" : "status"} className="flex flex-wrap items-center gap-x-3 gap-y-2 font-bold empty:hidden">
    {note && (
      <>
        <span className="inline-flex min-w-0 items-center gap-2 wrap-anywhere"><Icon name={note.ok ? "check" : "error"} />{note.text}</span>
        {onRetry && !note.ok && <button type="button" onClick={onRetry} className="text-link cursor-pointer text-base">Try again</button>}
      </>
    )}
  </p>
);

/** Why there is nothing new, in words. */
export const trouble = (error: string, live = true) => (error === "failed" ? `Discord or our own server didn’t answer. ${live ? "We keep trying." : "Reload the page to try again."}` : words(error));
/** They may not see this anymore, so it goes away. */
export const shut = (error: string) => error === "access" || error === "join";

/**
 * Loads a part of the dashboard and keeps it up to date, unless `also` is false. For the rest of `also`, see follow().
 * After reload() the old answer stays until the new one is there, and `refreshing` is true meanwhile.
 * `of` is the path the answer belongs to, because after a change of path the old answer stays too.
 */
export function useAnswer<T>(path: string, also: string | false = "") {
  const [state, setState] = useState<{ data?: T; error?: React.ReactNode; of?: string; refreshing?: boolean }>({});
  const [turn, setTurn] = useState(0);
  useEffect(() => follow<T>(path, also, (answer, missed) => setState((now) => {
    const fresh = { ...now, refreshing: false };
    if (!Object(answer).error) return { ...fresh, data: answer as T, error: undefined, of: path };
    const { error } = answer as Refused;
    if (shut(error) || now.of !== path) return { ...fresh, error: trouble(error, also !== false) };
    // One missed answer is nothing to bother anyone with.
    return missed < 2 && error !== "signin" ? fresh : { ...fresh, error: trouble(error, also !== false) };
  })), [path, also, turn]);
  const reload = () => {
    setState((now) => (now.data ? { ...now, refreshing: true } : {}));
    setTurn((n) => n + 1);
  };
  return { ...state, reload };
}

export const when = (at: string | number) => {
  const date = dateOf(at);
  return date
    ? date.toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", hour12: usesHour12() })
    : "Unknown time";
};

/** The numbers at the top of a page. */
export const Numbers = ({ of }: { of: [label: string, number: number | null | undefined][] }) => (
  <dl className="grid grid-cols-3 items-start gap-4 rounded-panel bg-card p-5 md:p-6">
    {of.map(([label, number]) => (
      <div key={label} className="flex min-w-0 flex-col-reverse justify-end">
        <dt className="text-base wrap-anywhere">{label}</dt>
        <dd className="text-section font-bold">{typeof number === "number" && Number.isFinite(number) ? <Rolling value={number} /> : "—"}</dd>
      </div>
    ))}
  </dl>
);
