"use client";
/* eslint-disable @next/next/no-img-element -- pictures are served by our own Worker */

import Link from "next/link";
import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { Icon } from "@/components/icon";
import { Button } from "@/components/ui/button";
import { box } from "@/components/ui/field";
import { usesHour12 } from "@/lib/clock";
import { useMe } from "@/lib/live";

type Line = { id: number; mine: boolean; text: string; at: number };
type Talk = { with: string; name: string; picture: string; text: string; at: number };
type Person = { name: string; username: string; picture: string; pronouns?: string; open: boolean; lines: Line[] };

const problems: Record<string, string> = {
  text: "Write something, up to 1,000 characters.",
  signin: "Your sign-in has ended. Sign in again, then send it.",
  closed: "They aren’t taking messages.",
  busy: "That was too many messages in a short time. Wait a minute.",
  failed: "We couldn’t send that. Try again.",
};

// Like Discord: lines from one person close together sit under one picture and name. The look stays this website’s.
const GROUP = 7 * 60e3;
const day = (at: number) => new Date(at).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" });
const clock = (at: number) => new Date(at).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", hour12: usesHour12() });

const Go = ({ href, className, children }: { href: string; className?: string; children: React.ReactNode }) => (
  href.startsWith("#") ? <a href={href} className={className}>{children}</a> : <Link href={href} className={className}>{children}</Link>
);

/** One open chat: names down the left, words beside them, and a box at the bottom. */
function Thread({ id, back, onSent }: { id: string; back: string; onSent: (text: string) => void }) {
  const me = useMe();
  const field = useId();
  const list = useRef<HTMLOListElement>(null);
  const [person, setPerson] = useState<Person>();
  const [lines, setLines] = useState<Line[]>([]);
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [problem, setProblem] = useState<string>();
  const [missing, setMissing] = useState(false);
  const last = useRef(0);

  useEffect(() => {
    const stop = new AbortController();
    fetch(`/talk?with=${id}`, { signal: AbortSignal.any([stop.signal, AbortSignal.timeout(8000)]) })
      .then(async (res) => (res.ok ? res.json() as Promise<Person> : Promise.reject()))
      .then((body) => { setPerson(body); setLines(body.lines); setOpen(body.open); })
      .catch(() => stop.signal.aborted || setMissing(true));
    return () => stop.abort();
  }, [id]);

  useEffect(() => { last.current = lines.at(-1)?.id ?? 0; }, [lines]);
  useLayoutEffect(() => { const el = list.current; if (el) el.scrollTop = el.scrollHeight; }, [lines.length, person]);

  useEffect(() => {
    if (!person) return;
    const pull = async () => {
      if (document.hidden) return;
      const body = await fetch(`/talk?with=${id}&after=${last.current}`, { signal: AbortSignal.timeout(8000) }).then((res) => (res.ok ? res.json() as Promise<{ open: boolean; lines: Line[] }> : null)).catch(() => null);
      if (!body) return;
      setOpen(body.open);
      if (body.lines.length) setLines((now) => {
        const seen = new Set(now.map((line) => line.id));
        const extra = body.lines.filter((line) => !seen.has(line.id));
        return extra.length ? [...now, ...extra] : now;
      });
    };
    const timer = window.setInterval(pull, 4000);
    return () => window.clearInterval(timer);
  }, [person, id]);

  const send = async () => {
    if (sending || !text.trim()) return setProblem(text.trim() ? undefined : "text");
    setSending(true);
    setProblem(undefined);
    const error = await fetch("/talk", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ with: id, text }) })
      .then(async (res) => (res.ok ? (await res.json() as { line: Line }).line : ((await res.json()) as { error: string }).error)).catch(() => "failed");
    setSending(false);
    if (typeof error !== "object") return setProblem(Object.hasOwn(problems, error) ? error : "failed");
    setLines((now) => (now.some((line) => line.id === error.id) ? now : [...now, error]));
    setText("");
    onSent(error.text);
  };

  return (
    <div className="flex min-h-0 min-w-0 flex-1 flex-col">
      <div className="flex items-center gap-3 border-b px-4 py-3">
        <Go href={back} className="text-link md:hidden">Chats</Go>
        {person && (
          <>
            <img src={person.picture} alt="" width={40} height={40} className="size-10 rounded-full bg-card object-cover" />
            <div className="min-w-0">
              <p className="truncate font-bold">{person.name}</p>
              <p className="truncate text-base text-muted-foreground">{[person.pronouns, person.username && `@${person.username}`, "On this website"].filter(Boolean).join(" · ")}</p>
            </div>
          </>
        )}
      </div>
      <ol ref={list} className="min-h-0 grow overflow-y-auto py-4" aria-live="polite" aria-label="Messages">
        {missing && <li className="px-5 py-10 text-center font-bold">This chat isn’t open. They may have messages switched off.</li>}
        {!person && !missing && <li className="px-5 py-10 text-center text-muted-foreground">Opening the chat…</li>}
        {person && !lines.length && <li className="px-5 py-10 text-center text-muted-foreground">Nothing here yet. Write the first line.</li>}
        {lines.map((line, i) => {
          const before = lines[i - 1];
          const newDay = !before || day(before.at) !== day(line.at);
          const first = newDay || before.mine !== line.mine || line.at - before.at > GROUP;
          const name = line.mine ? me.shown || me.name || "You" : person?.name ?? "Them";
          const picture = line.mine ? me.picture : person?.picture;
          return [
            newDay && <li key={`day-${line.id}`} role="separator" className="mx-5 my-4 flex items-center gap-3 text-base text-muted-foreground before:h-px before:grow before:bg-border after:h-px after:grow after:bg-border">{day(line.at)}</li>,
            <li key={line.id} className={`group grid grid-cols-[2.5rem_minmax(0,1fr)] gap-x-3 px-4 py-0.5 ${first ? "mt-3" : ""}`}>
              {first
                ? picture ? <img src={picture} alt="" className="mt-0.5 size-10 rounded-full bg-card object-cover" /> : <span className="size-10 rounded-full bg-card" />
                : <span className="pt-0.5 text-right text-xs text-muted-foreground opacity-0 group-hover:opacity-100">{clock(line.at)}</span>}
              <div className="min-w-0">
                {first && <p className="flex flex-wrap items-baseline gap-x-2"><b>{name}</b><span className="text-base text-muted-foreground">{clock(line.at)}</span></p>}
                <p className="wrap-anywhere whitespace-pre-wrap">{line.text}</p>
              </div>
            </li>,
          ];
        })}
      </ol>
      {person && (open ? (
        <form onSubmit={(e) => { e.preventDefault(); send(); }} className="border-t p-3">
          <div className="flex items-end gap-2">
            <label className="min-w-0 grow">
              <span className="sr-only">Message {person.name}</span>
              <textarea id={field} rows={1} maxLength={1000} value={text} placeholder={`Message ${person.name}`} onChange={(e) => { setText(e.target.value); setProblem(undefined); }}
                onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing && !matchMedia("(pointer: coarse)").matches) { e.preventDefault(); send(); } }}
                className={`${box} max-h-40 min-h-12 py-3`} />
            </label>
            <Button type="submit" aria-label="Send" disabled={sending || !text.trim()} className="min-h-12"><Icon name="arrow" /></Button>
          </div>
          <p role="alert" className="mt-2 px-2 font-bold empty:hidden">{problem && problems[problem]}</p>
        </form>
      ) : <p className="border-t px-5 py-4 text-muted-foreground">They aren’t taking messages right now. What you already wrote stays here.</p>)}
    </div>
  );
}

/**
 * The list of chats beside the one that is open. `href` is a page address, or a #hash on the dashboard.
 * Only the two people in a chat can read it.
 */
export function TalkRoom({ active, href }: { active: string | null; href: (id: string | null) => string }) {
  const [talks, setTalks] = useState<Talk[]>();
  const [problem, setProblem] = useState(false);

  const refresh = useRef<() => void>(() => {});

  useEffect(() => {
    let stop = false;
    const load = () => fetch("/talk", { signal: AbortSignal.timeout(8000) })
      .then((res) => (res.ok ? res.json() as Promise<{ talks: Talk[] }> : Promise.reject()))
      .then((body) => { if (!stop) { setProblem(false); setTalks(body.talks); } })
      .catch(() => { if (!stop) setProblem(true); });
    refresh.current = load;
    load();
    const timer = window.setInterval(load, 10000);
    return () => { stop = true; window.clearInterval(timer); };
  }, []);

  return (
    <div className="flex h-[min(44rem,78svh)] overflow-hidden rounded-panel border-2 border-foreground bg-background">
      <aside className={`${active ? "max-md:hidden" : "flex"} w-full shrink-0 flex-col border-foreground md:flex md:w-72 md:border-r`}>
        <p className="px-4 py-4 font-bold">Chats</p>
        <ul className="min-h-0 grow overflow-y-auto px-2 pb-3" aria-label="Your chats">
          {problem && <li className="px-2 font-bold">We couldn’t load your chats.</li>}
          {talks && !talks.length && <li className="px-2 text-muted-foreground">No chats yet.</li>}
          {talks?.map((talk) => (
            <li key={talk.with}>
              <Go href={href(talk.with)} className={`grid grid-cols-[auto_minmax(0,1fr)] items-center gap-3 rounded-panel px-2 py-2 ${talk.with === active ? "bg-foreground text-background" : "hover:bg-card"}`}>
                <img src={talk.picture} alt="" width={40} height={40} className="size-10 rounded-full bg-card object-cover" />
                <span className="min-w-0">
                  <span className="block truncate font-bold">{talk.name}</span>
                  <span className={`block truncate text-base ${talk.with === active ? "text-background/70" : "text-muted-foreground"}`}>{talk.text}</span>
                </span>
              </Go>
            </li>
          ))}
        </ul>
      </aside>
      {active
        ? <Thread key={active} id={active} back={href(null)} onSent={() => refresh.current()} />
        : <p className="m-auto hidden max-w-[24ch] px-6 text-center text-muted-foreground md:block">Choose a chat. New ones show up here when someone writes.</p>}
    </div>
  );
}
