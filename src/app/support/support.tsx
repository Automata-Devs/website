"use client";
/* eslint-disable @next/next/no-img-element -- pictures are served by our own Worker */

import { useSearchParams } from "next/navigation";
import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { problems as signInProblems } from "@/app/staff/staff-status";
import { Icon } from "@/components/icon";
import { Opening } from "@/components/opening";
import { Button, buttonVariants } from "@/components/ui/button";
import { box } from "@/components/ui/field";
import { usesHour12 } from "@/lib/clock";
import { useMe } from "@/lib/live";

type Line = { id: number; kind: string; text: string; at: number; mine: boolean; name?: string; picture?: string };
type Chat = { name: string | null; chat: number | null; open: boolean; person: boolean; staff: string | null; closed?: boolean; lines: Line[] };

const problems: Record<string, string> = {
  text: "Write something, up to 1,000 characters.",
  signin: "Your sign-in has ended. Sign in again, then send it.",
  closed: "This chat is closed. Write again to start a new one.",
  busy: "That was too many messages in a short time. Wait a minute.",
  failed: "We couldn’t send that. Try again.",
};

const GROUP = 7 * 60e3;
const day = (at: number) => new Date(at).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" });
const clock = (at: number) => new Date(at).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", hour12: usesHour12() });

/** One support chat: the visitor, the assistant, and staff once they join. */
export function SupportPage() {
  const me = useMe();
  const field = useId();
  const list = useRef<HTMLOListElement>(null);
  const [chat, setChat] = useState<Chat>();
  const [lines, setLines] = useState<Line[]>([]);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [problem, setProblem] = useState<string>();
  const last = useRef(0);
  const problemQuery = useSearchParams().get("problem");

  const load = (after?: number) => fetch(after ? `/support/chat?after=${after}` : "/support/chat", { signal: AbortSignal.timeout(8000) })
    .then((res) => (res.ok ? res.json() as Promise<Chat> : Promise.reject()));

  useEffect(() => {
    if (!me.name) return;
    const stop = new AbortController();
    load().then((body) => { setChat(body); setLines(body.lines); }).catch(() => stop.signal.aborted || setProblem("failed"));
    return () => stop.abort();
  }, [me.name]);

  useEffect(() => { last.current = lines.at(-1)?.id ?? 0; }, [lines]);
  useLayoutEffect(() => { const el = list.current; if (el) el.scrollTop = el.scrollHeight; }, [lines.length, chat?.staff]);

  useEffect(() => {
    if (!chat?.chat || !chat.open) return;
    const pull = async () => {
      if (document.hidden) return;
      const body = await load(last.current).catch(() => null);
      if (!body) return;
      setChat((now) => now && { ...now, ...body, lines: now.lines });
      if (body.lines.length) setLines((now) => {
        const seen = new Set(now.map((line) => line.id));
        const extra = body.lines.filter((line) => !seen.has(line.id));
        return extra.length ? [...now, ...extra] : now;
      });
    };
    const timer = window.setInterval(pull, 3000);
    return () => window.clearInterval(timer);
  }, [chat?.chat, chat?.open]);

  const send = async (body: object) => {
    setSending(true);
    setProblem(undefined);
    const answer = await fetch("/support/chat", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) })
      .then(async (res) => (res.ok ? res.json() : { error: ((await res.json()) as { error?: string }).error ?? "failed" }))
      .catch(() => ({ error: "failed" }));
    setSending(false);
    if (answer.error) return setProblem(Object.hasOwn(problems, answer.error) ? answer.error : "failed");
    const fresh = await load().catch(() => null);
    if (fresh) { setChat(fresh); setLines(fresh.lines); }
    if ("text" in body) setText("");
  };

  if (me.picture === undefined) {
    return <div aria-busy="true" className="page sections"><Opening title={["Support"]} icon="question" text={<p>Help with our projects, on this website.</p>} /></div>;
  }
  if (!me.name) {
    return (
      <div className="page sections">
        <Opening title={["Support"]} icon="question" text={<><p>Sign in with Discord to ask about our projects. You don’t have to be in our server. An AI answers first, and someone from our staff joins if it can’t help.</p>{problemQuery && signInProblems[problemQuery] && <p className="font-bold">{signInProblems[problemQuery]}</p>}</>} actions={<a href="/login?to=/support" className={buttonVariants()}><Icon name="discord" />Log in with Discord</a>} />
      </div>
    );
  }

  return (
    <div className="page flex h-[calc(100svh-4.5rem)] flex-col gap-3 py-4 md:h-[calc(100svh-5rem)] md:py-6">
      <div className="shrink-0">
        <h1 className="text-section">Support</h1>
        <p className="mt-2 max-w-[52ch] text-muted-foreground">Ask about our projects. An AI answers first and can be wrong. Ask for a person if it doesn’t help. Never send a password or a code.</p>
      </div>
      <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-panel border-2 border-foreground bg-background">
        <div className="flex flex-wrap items-center gap-3 border-b px-4 py-3">
          <Icon name="bot" />
          <div className="min-w-0 grow">
            <p className="font-bold">{chat?.staff ? chat.staff : "Assistant"}</p>
            <p className="text-base text-muted-foreground">{chat?.closed ? "This chat is closed." : chat?.staff ? "Someone from our staff is here." : chat?.person ? "Staff have been asked to join." : "An AI answers first."}</p>
          </div>
          {chat?.open && !chat.person && <Button type="button" variant="outline" disabled={sending} onClick={() => send({ do: "person" })}>Talk to a person</Button>}
          {chat?.open && <Button type="button" variant="outline" disabled={sending} onClick={() => send({ do: "close" })}>Close</Button>}
        </div>
        <ol ref={list} className="min-h-0 grow overflow-y-auto py-4" aria-live="polite" aria-label="Messages">
          {chat && !lines.length && <li className="px-5 py-10 text-center text-muted-foreground">Write what you need help with.</li>}
          {lines.map((line, i) => {
            const before = lines[i - 1];
            const newDay = !before || day(before.at) !== day(line.at);
            const first = newDay || before.kind !== line.kind || before.mine !== line.mine || line.at - before.at > GROUP;
            const name = line.mine ? me.shown || me.name || "You" : line.name ?? "Them";
            return [
              newDay && <li key={`day-${line.id}`} role="separator" className="mx-5 my-4 flex items-center gap-3 text-base text-muted-foreground before:h-px before:grow before:bg-border after:h-px after:grow after:bg-border">{day(line.at)}</li>,
              line.kind === "note"
                ? <li key={line.id} className="px-5 py-2 text-center text-base text-muted-foreground">{line.text}</li>
                : <li key={line.id} className={`grid grid-cols-[2.5rem_minmax(0,1fr)] gap-x-3 px-4 py-0.5 ${first ? "mt-3" : ""}`}>
                  {first ? (line.mine && me.picture ? <img src={me.picture} alt="" className="mt-0.5 size-10 rounded-full bg-card object-cover" /> : line.picture ? <img src={line.picture} alt="" className="mt-0.5 size-10 rounded-full bg-card object-cover" /> : <span className="mt-0.5 grid size-10 place-items-center rounded-full bg-card"><Icon name={line.kind === "ai" ? "bot" : "people"} className="size-5" /></span>) : <span />}
                  <div className="min-w-0">
                    {first && <p className="flex flex-wrap items-baseline gap-x-2"><b>{name}</b><span className="text-base text-muted-foreground">{clock(line.at)}</span></p>}
                    <p className="wrap-anywhere whitespace-pre-wrap">{line.text}</p>
                  </div>
                </li>,
            ];
          })}
        </ol>
        <form onSubmit={(e) => { e.preventDefault(); if (text.trim()) send({ text }); else setProblem("text"); }} className="border-t p-3">
          <div className="flex items-end gap-2">
            <label className="min-w-0 grow">
              <span className="sr-only">Message support</span>
              <textarea id={field} rows={1} maxLength={1000} value={text} placeholder="Message support" onChange={(e) => { setText(e.target.value); setProblem(undefined); }}
                onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing && !matchMedia("(pointer: coarse)").matches) { e.preventDefault(); if (text.trim()) send({ text }); } }}
                className={`${box} max-h-40 min-h-12 py-3`} />
            </label>
            <Button type="submit" aria-label="Send" disabled={sending || !text.trim()} className="min-h-12"><Icon name="arrow" /></Button>
          </div>
          <p role="alert" className="mt-2 px-2 font-bold empty:hidden">{problem && problems[problem]}</p>
        </form>
      </div>
    </div>
  );
}
