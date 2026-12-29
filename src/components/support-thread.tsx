"use client";

import { usePathname } from "next/navigation";
import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { Icon } from "@/components/icon";
import { useShown } from "@/components/loading";
import { Avatar } from "@/components/ui/avatar";
import { Button, buttonVariants } from "@/components/ui/button";
import { box } from "@/components/ui/field";
import { ChatSkeleton, Empty, Problem, Skeleton } from "@/components/ui/states";
import { usesHour12 } from "@/lib/clock";
import { dateOf, textOf } from "@/lib/format";
import { reloadAccess, useMe } from "@/lib/live";

export type Line = { id: number; kind: string; text: string; at: number; mine: boolean; name?: string; picture?: string };
export type Chat = { name: string | null; chat: number | null; open: boolean; person: boolean; staff: string | null; closed?: boolean; lines: Line[] };

const problems: Record<string, string> = {
  text: "Write something, up to 1,000 characters.",
  signin: "Your sign-in has ended. Sign in again, then send it.",
  closed: "This chat is closed. Refresh the page to start a new one.",
  busy: "That was too many messages in a short time. Wait a minute.",
  failed: "We couldn’t send that. Your words are still here. Try again.",
};

const GROUP = 7 * 60e3;
const day = (at: number) => dateOf(at)?.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" }) ?? "Unknown day";
const clock = (at: number) => dateOf(at)?.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", hour12: usesHour12() }) ?? "--:--";

/** One session per full load of a page, as it was last seen. A client-side visit keeps it. A refresh starts another. */
let session: Promise<Chat> | null = null;
const post = (body: object) => fetch("/support/chat", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });

export const beginSession = () => {
  session ??= post({ do: "start" }).then(async (res) => {
    if (!res.ok) throw new Error("start");
    return res.json() as Promise<Chat>;
  }).catch((error) => { session = null; throw error; });
  return session;
};

const load = (after?: number) => fetch(after ? `/support/chat?after=${after}` : "/support/chat", { signal: AbortSignal.timeout(8000) })
  .then((res) => (res.ok ? res.json() as Promise<Chat> : Promise.reject()));

/** The conversation with the assistant. Used on the support page and in the side chat. */
export function SupportThread({ compact }: { compact?: boolean }) {
  const me = useMe();
  const field = useId();
  const list = useRef<HTMLOListElement>(null);
  const [chat, setChat] = useState<Chat>();
  const [lines, setLines] = useState<Line[]>([]);
  const [text, setText] = useState("");
  const [acting, setActing] = useState<string>();
  const [problem, setProblem] = useState<string>();
  const [loadProblem, setLoadProblem] = useState<string>();
  const [turn, setTurn] = useState(0);
  const last = useRef(0);
  const loadingUser = me.picture === undefined && !me.failed;
  const loadingChat = !!me.name && !chat && !loadProblem;
  const waiting = loadingUser || loadingChat;
  const shown = useShown(waiting);

  useEffect(() => {
    if (!me.name) return;
    let stop = false;
    beginSession()
      .then((body) => { if (!stop) { setChat(body); setLines(Array.isArray(body.lines) ? body.lines : []); setLoadProblem(undefined); } })
      .catch(() => { if (!stop) setLoadProblem("The chat didn’t start. Our server didn’t answer."); });
    return () => { stop = true; };
  }, [me.name, turn]);

  useEffect(() => { last.current = lines.at(-1)?.id ?? 0; }, [lines]);
  useLayoutEffect(() => { const el = list.current; if (el) el.scrollTop = el.scrollHeight; }, [lines.length, chat?.staff]);

  useEffect(() => {
    if (!chat?.chat || !chat.open) return;
    const pull = async () => {
      if (document.hidden) return;
      const body = await load(last.current).catch(() => null);
      if (!body) return;
      setChat((now) => now && { ...now, ...body, lines: now.lines });
      if (Array.isArray(body.lines) && body.lines.length) setLines((now) => {
        const seen = new Set(now.map((line) => line.id));
        const extra = body.lines.filter((line) => !seen.has(line.id));
        return extra.length ? [...now, ...extra] : now;
      });
    };
    const timer = window.setInterval(pull, 3000);
    return () => window.clearInterval(timer);
  }, [chat?.chat, chat?.open]);

  // Until the old chat has ended, a message could still land in it
  const starting = !chat && !loadProblem;
  const send = async (body: object, key: string) => {
    if (acting || starting) return;
    setActing(key);
    setProblem(undefined);
    const answer = await post(body)
      .then(async (res) => (res.ok ? res.json() : { error: ((await res.json().catch(() => ({}))) as { error?: string }).error ?? "failed" }))
      .catch(() => ({ error: "failed" }));
    setActing(undefined);
    if (answer.error) return setProblem(Object.hasOwn(problems, answer.error) ? answer.error : "failed");
    const fresh = await load().catch(() => null);
    if (fresh) { session = Promise.resolve(fresh); setChat(fresh); setLines(Array.isArray(fresh.lines) ? fresh.lines : []); }
    if ("text" in body) setText("");
  };

  if (loadingUser || loadingChat) {
    return (
      <div aria-busy="true" className={`flex min-h-0 flex-1 flex-col overflow-hidden ${compact ? "" : "rounded-panel border-2 border-foreground bg-background"}`}>
        <div className="flex items-center gap-3 border-b px-4 py-3">
          <span className="block size-6 shrink-0 rounded-full bg-card" />
          <div className="grid min-w-0 flex-1 gap-2">
            <span className="block h-5 w-32 max-w-full rounded-full bg-card" />
            <span className="block h-4 w-48 max-w-full rounded-full bg-card" />
          </div>
        </div>
        <Skeleton show={shown} label={loadingUser ? "Opening the chat…" : "Starting the chat…"} className="min-h-0 grow py-2">
          <ChatSkeleton show={shown} label="Loading messages…" ring={false} />
        </Skeleton>
        <div className="border-t p-3">
          <span className="block h-12 w-full rounded-panel bg-card" />
        </div>
      </div>
    );
  }
  if (me.failed) {
    return (
      <div className={`flex min-h-0 flex-1 flex-col overflow-hidden p-4 ${compact ? "" : "rounded-panel border-2 border-foreground bg-background"}`}>
        <Problem title="We couldn’t check who is signed in" text="Our server didn’t answer. Check your connection, then try again." onRetry={reloadAccess} />
      </div>
    );
  }
  if (!me.name) {
    return (
      <div className="grid gap-4 p-5">
        <p>Sign in with Discord to talk to the assistant. You don’t have to be in our server.</p>
        {/* Only the support page lets people sign in who are not in the server */}
        <a href="/login?to=/support%23chat" className={buttonVariants()}><Icon name="discord" />Log in with Discord</a>
      </div>
    );
  }
  if (loadProblem && !chat) {
    return (
      <div className={`flex min-h-0 flex-1 flex-col overflow-hidden p-4 ${compact ? "" : "rounded-panel border-2 border-foreground bg-background"}`}>
        <Problem
          title="The chat didn’t start"
          text={loadProblem}
          onRetry={() => { setLoadProblem(undefined); setTurn((n) => n + 1); }}
        />
      </div>
    );
  }

  const problemText = problem ? problems[problem] ?? problems.failed : undefined;
  const name = me.shown || me.name || "You";
  const sending = acting === "text";

  return (
    <div className={`flex min-h-0 flex-1 flex-col overflow-hidden ${compact ? "" : "rounded-panel border-2 border-foreground bg-background"}`}>
      <div className="flex flex-wrap items-center gap-3 border-b px-4 py-3">
        <Icon name="bot" />
        <div className="min-w-0 grow">
          <p className="truncate font-bold" title={textOf(chat?.staff, "Assistant")}>{textOf(chat?.staff, "Assistant")}</p>
          <p className="text-base text-muted-foreground">{chat?.closed ? "This chat is closed." : chat?.staff ? "Someone from our staff is here." : chat?.person ? "Staff have been asked to join." : "An AI answers first."}</p>
        </div>
        {chat?.chat && chat.open && lines.some((line) => line.kind === "user") && !chat.person && <Button type="button" variant="outline" loading={acting === "person"} disabled={!!acting} onClick={() => send({ do: "person" }, "person")}>Talk to a person</Button>}
        {chat?.chat && chat.open && lines.some((line) => line.kind === "user") && <Button type="button" variant="outline" loading={acting === "close"} disabled={!!acting} onClick={() => send({ do: "close" }, "close")}>Close</Button>}
      </div>
      <ol ref={list} className="min-h-0 grow overflow-y-auto py-4" aria-live="polite" aria-label="Messages">
        {chat && !lines.length && (
          <li className="px-5 py-6">
            <Empty compact icon="question" title="How can we help?" text="Write your question below. An AI answers first, and staff join when it can’t help." />
          </li>
        )}
        {lines.map((line, i) => {
          const before = lines[i - 1];
          const newDay = !before || day(before.at) !== day(line.at);
          const first = newDay || before.kind !== line.kind || before.mine !== line.mine || line.at - before.at > GROUP;
          const lineName = line.mine ? name : textOf(line.name, "Them");
          return [
            newDay && <li key={`day-${line.id}`} role="separator" className="mx-5 my-4 flex items-center gap-3 text-base text-muted-foreground before:h-px before:grow before:bg-border after:h-px after:grow after:bg-border">{day(line.at)}</li>,
            line.kind === "note"
              ? <li key={line.id} className="px-5 py-2 text-center text-base text-muted-foreground wrap-anywhere">{textOf(line.text)}</li>
              : <li key={line.id} className={`grid grid-cols-[2.5rem_minmax(0,1fr)] gap-x-3 px-4 py-0.5 ${first ? "mt-3" : ""}`}>
                {first
                  ? (line.mine && me.picture
                    ? <Avatar src={me.picture} name={name} className="mt-0.5 size-10" />
                    : line.picture
                      ? <Avatar src={line.picture} name={lineName} className="mt-0.5 size-10" />
                      : <span className="mt-0.5 grid size-10 place-items-center rounded-full bg-card"><Icon name={line.kind === "ai" ? "bot" : "people"} className="size-5" /></span>)
                  : <span />}
                <div className="min-w-0">
                  {first && <p className="flex flex-wrap items-baseline gap-x-2"><b className="min-w-0 wrap-anywhere">{lineName}</b><span className="text-base text-muted-foreground">{clock(line.at)}</span></p>}
                  <p className="wrap-anywhere whitespace-pre-wrap">{textOf(line.text)}</p>
                </div>
              </li>,
          ];
        })}
      </ol>
      <form onSubmit={(e) => { e.preventDefault(); if (text.trim()) send({ text }, "text"); else setProblem("text"); }} className="border-t p-3">
        <div className="flex items-end gap-2">
          <label className="min-w-0 grow">
            <span className="sr-only">Message support</span>
            <textarea id={field} rows={1} maxLength={1000} value={text} placeholder="Message the assistant" onChange={(e) => { setText(e.target.value); setProblem(undefined); }}
              onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing && !matchMedia("(pointer: coarse)").matches) { e.preventDefault(); if (text.trim()) send({ text }, "text"); } }}
              className={`${box} max-h-40 min-h-12 py-3`} />
          </label>
          <Button type="submit" aria-label="Send" loading={sending} disabled={!!acting || starting || !text.trim()} className="min-h-12"><Icon name="arrow" /></Button>
        </div>
        <p role="alert" className="mt-2 flex items-center gap-2 px-2 font-bold empty:hidden">{problemText && <><Icon name="error" className="size-5 shrink-0" />{problemText}</>}</p>
      </form>
    </div>
  );
}

/** A button on every page of the website, except the support page, which has the chat itself. It opens the assistant beside the page. */
export function SupportSide() {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  if (path === "/support") return null;
  return (
    <>
      <button type="button" aria-expanded={open} aria-controls="support-side" onClick={() => setOpen((now) => !now)}
        // The bar with unsaved changes is in the same place
        className={`${open ? "" : "[html:has(.save-bar)_&]:hidden"} fixed right-4 bottom-4 z-40 flex min-h-12 cursor-pointer items-center gap-2 rounded-full bg-foreground px-4 font-bold text-background shadow-lg transition-[scale] duration-300 ease-glide hover:scale-105 active:scale-97 md:right-6 md:bottom-6`}>
        <Icon name={open ? "close" : "messages"} />
        {open ? "Close chat" : "Chat"}
      </button>
      {open && (
        <aside id="support-side" aria-label="Support chat" className="fixed inset-x-3 top-20 bottom-20 z-40 flex flex-col overflow-hidden rounded-panel border-2 border-foreground bg-background shadow-lg md:inset-x-auto md:right-6 md:w-[24rem]">
          <SupportThread compact />
        </aside>
      )}
    </>
  );
}
