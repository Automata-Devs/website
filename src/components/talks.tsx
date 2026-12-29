"use client";

import Link from "next/link";
import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { Icon } from "@/components/icon";
import { useShown } from "@/components/loading";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { box } from "@/components/ui/field";
import { ChatSkeleton, Empty, Problem, Skeleton } from "@/components/ui/states";
import { usesHour12 } from "@/lib/clock";
import { dateOf, textOf } from "@/lib/format";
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
const day = (at: number) => dateOf(at)?.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" }) ?? "Unknown day";
const clock = (at: number) => dateOf(at)?.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", hour12: usesHour12() }) ?? "--:--";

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
  const [loadProblem, setLoadProblem] = useState<"closed" | "signin" | "failed">();
  const [turn, setTurn] = useState(0);
  const last = useRef(0);
  const waiting = !person && !loadProblem;
  const shown = useShown(waiting);

  useEffect(() => {
    const stop = new AbortController();
    fetch(`/talk?with=${id}`, { signal: AbortSignal.any([stop.signal, AbortSignal.timeout(8000)]) })
      .then(async (res) => {
        if (res.ok) return res.json() as Promise<Person>;
        const body = (await res.json().catch(() => ({}))) as { error?: string };
        throw Object.assign(new Error("load"), { status: res.status, code: body.error });
      })
      .then((body) => {
        setPerson(body);
        setLines(Array.isArray(body.lines) ? body.lines : []);
        setOpen(!!body.open);
        setLoadProblem(undefined);
      })
      .catch((error: { status?: number; code?: string }) => {
        if (stop.signal.aborted) return;
        setLoadProblem(error?.code === "signin" || error?.status === 401 ? "signin" : error?.status && [400, 403, 404].includes(error.status) ? "closed" : "failed");
      });
    return () => stop.abort();
  }, [id, turn]);

  useEffect(() => { last.current = lines.at(-1)?.id ?? 0; }, [lines]);
  useLayoutEffect(() => { const el = list.current; if (el) el.scrollTop = el.scrollHeight; }, [lines.length, person]);

  useEffect(() => {
    if (!person) return;
    const pull = async () => {
      if (document.hidden) return;
      const body = await fetch(`/talk?with=${id}&after=${last.current}`, { signal: AbortSignal.timeout(8000) })
        .then(async (res) => (res.ok ? res.json() as Promise<{ open: boolean; lines: Line[] }> : res.status === 401 || res.status === 403 ? { open: false, lines: [] } : null))
        .catch(() => null);
      if (!body) return;
      setOpen(!!body.open);
      if (Array.isArray(body.lines) && body.lines.length) setLines((now) => {
        const seen = new Set(now.map((line) => line.id));
        const extra = body.lines.filter((line) => !seen.has(line.id));
        return extra.length ? [...now, ...extra] : now;
      });
    };
    const timer = window.setInterval(pull, 4000);
    return () => window.clearInterval(timer);
  }, [person, id]);

  const send = async () => {
    if (sending) return;
    if (!text.trim()) return setProblem("text");
    setSending(true);
    setProblem(undefined);
    const error = await fetch("/talk", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ with: id, text }) })
      .then(async (res) => (res.ok ? (await res.json() as { line: Line }).line : ((await res.json()) as { error: string }).error)).catch(() => "failed");
    setSending(false);
    if (typeof error !== "object" || !error) return setProblem(textOf(error, "failed"));
    setLines((now) => (now.some((line) => line.id === error.id) ? now : [...now, error]));
    setText("");
    onSent(error.text);
  };

  const retry = () => { setPerson(undefined); setLines([]); setLoadProblem(undefined); setTurn((n) => n + 1); };
  const name = textOf(person?.name, "Them");
  const myName = me.shown || me.name || "You";
  const problemText = problem ? problems[problem] ?? problems.failed : undefined;

  return (
    <div className="flex min-h-0 min-w-0 flex-1 flex-col">
      <div className="flex items-center gap-3 border-b px-4 py-3">
        <Go href={back} className="text-link shrink-0 md:hidden">Chats</Go>
        {person && (
          <>
            <Avatar src={person.picture} name={name} className="size-10" />
            <div className="min-w-0">
              <p className="truncate font-bold" title={name}>{name}</p>
              <p className="truncate text-base text-muted-foreground" title={[person.pronouns, person.username && `@${person.username}`, "On this website"].filter(Boolean).join(" · ")}>{[person.pronouns, person.username && `@${person.username}`, "On this website"].filter(Boolean).join(" · ")}</p>
            </div>
          </>
        )}
      </div>
      {waiting || shown ? (
        <div className="min-h-0 grow overflow-y-auto py-4">
          <Skeleton show={shown} label="Opening the chat…">
            <ChatSkeleton show={shown} label="Loading messages…" ring={false} />
          </Skeleton>
        </div>
      ) : !person ? (
        <div className="min-h-0 grow overflow-y-auto p-5">
          {loadProblem === "failed" ? (
            <Problem compact title="The chat didn’t load" text="Our server didn’t answer. Check your connection, then try again." onRetry={retry} />
          ) : loadProblem === "signin" ? (
            <Empty compact icon="lock" title="Your sign-in has ended" text="Sign in again to read and send messages." action={<a href={`/login?to=${encodeURIComponent(`/chat?with=${id}`)}`} className="text-link">Sign in again</a>} />
          ) : (
            <Empty compact icon="lock" title="This chat isn’t open" text="They may have messages switched off. You can write to them when they open them again." />
          )}
        </div>
      ) : (
        <>
          <ol ref={list} className="min-h-0 grow overflow-y-auto py-4" aria-live="polite" aria-label="Messages">
            {!lines.length && <li className="px-5 py-6"><Empty compact icon="messages" title="No messages yet" text={open ? "Write the first line below. Only the two of you can read this chat." : "They aren’t taking messages right now."} /></li>}
            {lines.map((line, i) => {
              const before = lines[i - 1];
              const newDay = !before || day(before.at) !== day(line.at);
              const first = newDay || before.mine !== line.mine || line.at - before.at > GROUP;
              const lineName = line.mine ? myName : name;
              const picture = line.mine ? me.picture : person.picture;
              return [
                newDay && <li key={`day-${line.id}`} role="separator" className="mx-5 my-4 flex items-center gap-3 text-base text-muted-foreground before:h-px before:grow before:bg-border after:h-px after:grow after:bg-border">{day(line.at)}</li>,
                <li key={line.id} className={`group grid grid-cols-[2.5rem_minmax(0,1fr)] gap-x-3 px-4 py-0.5 ${first ? "mt-3" : ""}`}>
                  {first
                    ? <Avatar src={picture} name={lineName} className="mt-0.5 size-10" />
                    : <span className="pt-0.5 text-right text-xs text-muted-foreground opacity-0 group-hover:opacity-100" aria-hidden>{clock(line.at)}</span>}
                  <div className="min-w-0">
                    {first && <p className="flex flex-wrap items-baseline gap-x-2"><b className="min-w-0 wrap-anywhere">{lineName}</b><span className="text-base text-muted-foreground">{clock(line.at)}</span></p>}
                    <p className="wrap-anywhere whitespace-pre-wrap">{textOf(line.text)}</p>
                  </div>
                </li>,
              ];
            })}
          </ol>
          {open ? (
            <form onSubmit={(e) => { e.preventDefault(); send(); }} className="border-t p-3">
              <div className="flex items-end gap-2">
                <label className="min-w-0 grow">
                  <span className="sr-only">Message {name}</span>
                  <textarea id={field} rows={1} maxLength={1000} value={text} placeholder={`Message ${name}`} onChange={(e) => { setText(e.target.value); setProblem(undefined); }}
                    onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing && !matchMedia("(pointer: coarse)").matches) { e.preventDefault(); send(); } }}
                    className={`${box} max-h-40 min-h-12 py-3`} />
                </label>
                <Button type="submit" aria-label="Send" loading={sending} disabled={!text.trim()} className="min-h-12"><Icon name="arrow" /></Button>
              </div>
              <p role="alert" className="mt-2 flex items-center gap-2 px-2 font-bold empty:hidden">{problemText && <><Icon name="error" className="size-5 shrink-0" />{problemText}</>}</p>
            </form>
          ) : <p className="border-t px-5 py-4 text-muted-foreground">They aren’t taking messages right now. What you already wrote stays here.</p>}
        </>
      )}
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
  const [turn, setTurn] = useState(0);
  const waiting = !talks && !problem;
  const shown = useShown(waiting);

  useEffect(() => {
    let stop = false;
    const load = () => fetch("/talk", { signal: AbortSignal.timeout(8000) })
      .then((res) => (res.ok ? res.json() as Promise<{ talks: Talk[] }> : Promise.reject()))
      .then((body) => { if (!stop) { setProblem(false); setTalks(Array.isArray(body.talks) ? body.talks : []); } })
      .catch(() => { if (!stop) setProblem(true); });
    load();
    const timer = window.setInterval(load, 10000);
    return () => { stop = true; window.clearInterval(timer); };
  }, [turn]);

  return (
    <div className="flex h-[min(44rem,78svh)] overflow-hidden rounded-panel border-2 border-foreground bg-background">
      <aside className={`${active ? "max-md:hidden" : "flex"} w-full shrink-0 flex-col border-foreground md:flex md:w-72 md:border-r`}>
        <p className="px-4 py-4 font-bold">Chats</p>
        <div className="min-h-0 grow overflow-y-auto px-2 pb-3">
          {waiting || shown ? (
            <Skeleton show={shown} label="Loading your chats…" className="px-2 py-1">
              <div className="grid gap-3">
                {[0, 1, 2].map((i) => (
                  <div key={i} className="flex items-center gap-3">
                    <span className="block size-10 shrink-0 rounded-full bg-card" />
                    <span className="grid min-w-0 flex-1 gap-2">
                      <span className="block h-5 w-2/3 rounded-full bg-card" />
                      <span className="block h-4 w-full rounded-full bg-card" />
                    </span>
                  </div>
                ))}
              </div>
            </Skeleton>
          ) : (
            <ul aria-label="Your chats" className="grid gap-0.5">
              {problem && !talks ? (
                <li><Problem compact title="Your chats didn’t load" text="Our server didn’t answer. Check your connection, then try again." onRetry={() => setTurn((n) => n + 1)} /></li>
              ) : talks && !talks.length ? (
                <li><Empty compact icon="messages" title="No chats yet" text="Write to someone on the team from the About page. New chats show here when someone writes to you." action={<Go href="/about#team" className="text-link">See the team</Go>} /></li>
              ) : (
                <>
                  {problem && (
                    <li className="px-2 py-1">
                      <p role="alert" className="flex flex-wrap items-center gap-x-2 gap-y-1 text-base font-bold"><Icon name="error" className="size-5 shrink-0" />We couldn’t refresh the list. <button type="button" onClick={() => setTurn((n) => n + 1)} className="text-link cursor-pointer text-base">Try again</button></p>
                    </li>
                  )}
                  {talks?.map((talk) => {
                    const name = textOf(talk.name, "Unknown person");
                    const preview = textOf(talk.text, "No messages yet");
                    return (
                      <li key={talk.with}>
                        <Go href={href(talk.with)} className={`grid grid-cols-[auto_minmax(0,1fr)] items-center gap-3 rounded-panel px-2 py-2 ${talk.with === active ? "bg-foreground text-background" : "hover:bg-card"}`}>
                          <Avatar src={talk.picture} name={name} className="size-10" />
                          <span className="min-w-0">
                            <span className="block truncate font-bold" title={name}>{name}</span>
                            <span className={`block truncate text-base ${talk.with === active ? "text-background/70" : "text-muted-foreground"}`} title={preview}>{preview}</span>
                          </span>
                        </Go>
                      </li>
                    );
                  })}
                </>
              )}
            </ul>
          )}
        </div>
      </aside>
      {active
        ? <Thread key={active} id={active} back={href(null)} onSent={() => setTurn((n) => n + 1)} />
        : <p className="m-auto hidden max-w-[24ch] px-6 text-center text-muted-foreground md:block">Choose a chat. New ones show up here when someone writes.</p>}
    </div>
  );
}
