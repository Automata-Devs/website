"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { Icon } from "@/components/icon";
import { useShown } from "@/components/loading";
import { Avatar } from "@/components/ui/avatar";
import { Button, buttonVariants } from "@/components/ui/button";
import { box } from "@/components/ui/field";
import { ChatSkeleton, Empty, Problem, Skeleton } from "@/components/ui/states";
import { usesHour12 } from "@/lib/clock";
import { textOf } from "@/lib/format";
import { Status } from "./ask";

type Line = { id: number; kind: string; text: string; at: number; mine: boolean; name?: string; picture?: string };
type Item = { id: number; name: string; text: string; mine: boolean; waiting: boolean };
type Chat = { name: string; chat: number; open: boolean; staff: string | null; closed?: boolean; mine: boolean; waiting: boolean; lines: Line[] };

const clock = (at: number) => new Date(at).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", hour12: usesHour12() });

/** Support chats from the website. A chat shows up here when a person is asked for. */
export function SupportDesk({ active, href }: { active: number | null; href: (id: number | null) => string }) {
  const [chats, setChats] = useState<Item[]>();
  const [problem, setProblem] = useState(false);
  const [tick, setTick] = useState(0);
  const waiting = !chats && !problem;
  const shown = useShown(waiting);

  useEffect(() => {
    let stop = false;
    const load = () => fetch("/dashboard/support", { signal: AbortSignal.timeout(8000) })
      .then((res) => (res.ok ? res.json() as Promise<{ chats: Item[] }> : Promise.reject()))
      .then((body) => { if (!stop) { setProblem(false); setChats(Array.isArray(body.chats) ? body.chats : []); } })
      .catch(() => { if (!stop) setProblem(true); });
    load();
    const timer = window.setInterval(load, 8000);
    return () => { stop = true; window.clearInterval(timer); };
  }, [tick]);

  return (
    <div className="flex h-[min(44rem,78svh)] overflow-hidden rounded-panel border-2 border-foreground bg-background">
      <aside className={`${active ? "max-md:hidden" : "flex"} w-full shrink-0 flex-col md:flex md:w-72 md:border-r md:border-foreground`}>
        <p className="px-4 py-4 font-bold">Support</p>
        <div className="min-h-0 grow overflow-y-auto px-2 pb-3">
          {waiting || shown ? (
            <Skeleton show={shown} label="Loading support chats…" className="px-2 py-1">
              <div className="grid gap-3">
                {[0, 1, 2].map((i) => (
                  <div key={i} className="grid gap-2">
                    <span className="block h-5 w-1/2 rounded-full bg-card" />
                    <span className="block h-4 w-4/5 rounded-full bg-card" />
                  </div>
                ))}
              </div>
            </Skeleton>
          ) : (
            <ul aria-label="Support chats" className="grid gap-0.5">
              {problem && !chats ? (
                <li><Problem compact title="The support chats didn’t load" text="Discord or our own server didn’t answer." onRetry={() => setTick((n) => n + 1)} /></li>
              ) : chats && !chats.length ? (
                <li><Empty compact icon="messages" title="No one is waiting" text="When someone asks for a person on the support page, their chat shows here." /></li>
              ) : (
                <>
                  {problem && <li className="px-2 py-1"><Status note={{ ok: false, text: "We couldn’t refresh the list. It will try again." }} onRetry={() => setTick((n) => n + 1)} /></li>}
                  {chats?.map((chat) => (
                    <li key={chat.id}>
                      <a href={href(chat.id)} aria-current={chat.id === active ? "true" : undefined} className={`grid gap-1 rounded-panel px-3 py-2 ${chat.id === active ? "bg-foreground text-background" : "hover:bg-card"}`}>
                        <span className="truncate font-bold" title={textOf(chat.name, "Unknown person")}>{textOf(chat.name, "Unknown person")}</span>
                        <span className={`truncate text-base ${chat.id === active ? "text-background/70" : "text-muted-foreground"}`} title={chat.waiting ? "Waiting for a person" : textOf(chat.text, "No messages yet")}>{chat.waiting ? "Waiting for a person" : textOf(chat.text, "No messages yet")}</span>
                      </a>
                    </li>
                  ))}
                </>
              )}
            </ul>
          )}
        </div>
      </aside>
      {active ? <Desk key={active} id={active} back={href(null)} onChange={() => setTick((n) => n + 1)} /> : <p className="m-auto hidden max-w-[24ch] px-6 text-center text-muted-foreground md:block">Choose a chat. New ones show up when someone asks for a person.</p>}
    </div>
  );
}

type LoadProblem = { kind: "closed" | "failed"; text: string };

function Desk({ id, back, onChange }: { id: number; back: string; onChange: () => void }) {
  const field = useId();
  const list = useRef<HTMLOListElement>(null);
  const [chat, setChat] = useState<Chat>();
  const [lines, setLines] = useState<Line[]>([]);
  const [text, setText] = useState("");
  const [problem, setProblem] = useState<string>();
  const [loadProblem, setLoadProblem] = useState<LoadProblem>();
  const [turn, setTurn] = useState(0);
  const [acting, setActing] = useState<string>();
  const last = useRef(0);
  const waiting = !chat && !loadProblem;
  const shown = useShown(waiting);

  const load = (after?: number) => fetch(`/dashboard/support?id=${id}${after ? `&after=${after}` : ""}`, { signal: AbortSignal.timeout(8000) })
    .then((res) => (res.ok ? res.json() as Promise<Chat> : Promise.reject()));

  useEffect(() => {
    let stop = false;
    fetch(`/dashboard/support?id=${id}`, { signal: AbortSignal.timeout(8000) })
      .then(async (res) => {
        if (res.ok) return res.json() as Promise<Chat>;
        const body = (await res.json().catch(() => ({}))) as { error?: string };
        throw Object.assign(new Error("load"), { status: res.status, code: body.error });
      })
      .then((body) => { if (!stop) { setChat(body); setLines(Array.isArray(body.lines) ? body.lines : []); setLoadProblem(undefined); } })
      .catch((error: { status?: number; code?: string }) => {
        if (stop) return;
        setLoadProblem(error?.status && [400, 403, 404].includes(error.status)
          ? { kind: "closed", text: error.code === "access" ? "This chat isn’t open for you. Your roles may have changed." : "This chat isn’t there anymore, or it isn’t open for you." }
          : { kind: "failed", text: "Discord or our own server didn’t answer. Wait a moment and try again." });
      });
    return () => { stop = true; };
  }, [id, turn]);
  useEffect(() => { last.current = lines.at(-1)?.id ?? 0; }, [lines]);
  useLayoutEffect(() => { const el = list.current; if (el) el.scrollTop = el.scrollHeight; }, [lines.length]);
  useEffect(() => {
    if (!chat?.open) return;
    const timer = window.setInterval(() => {
      if (document.hidden) return;
      fetch(`/dashboard/support?id=${id}&after=${last.current}`, { signal: AbortSignal.timeout(8000) })
        .then((res) => (res.ok ? res.json() as Promise<Chat> : Promise.reject()))
        .then((body) => {
          setChat((now) => now && { ...now, ...body, lines: now.lines });
          if (Array.isArray(body.lines) && body.lines.length) setLines((now) => [...now, ...body.lines.filter((line) => !now.some((seen) => seen.id === line.id))]);
        }).catch(() => {});
    }, 3000);
    return () => window.clearInterval(timer);
  }, [chat?.open, id]);

  const retry = () => { setChat(undefined); setLines([]); setLoadProblem(undefined); setTurn((n) => n + 1); };

  const act = async (body: object, key: string) => {
    if (acting) return;
    setActing(key);
    setProblem(undefined);
    const answer = await fetch("/dashboard/support", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ id, ...body }) })
      .then(async (res) => (res.ok ? res.json() : { error: "failed" })).catch(() => ({ error: "failed" }));
    setActing(undefined);
    if (answer.error) return setProblem("That didn’t work. Nothing changed. Reload the page and try again.");
    const fresh = await load().catch(() => null);
    if (fresh) { setChat(fresh); setLines(Array.isArray(fresh.lines) ? fresh.lines : []); }
    onChange();
    if ("text" in body) setText("");
  };

  if (waiting || shown) {
    return (
      <div className="flex min-h-0 min-w-0 flex-1 flex-col">
        <div className="flex items-center gap-3 border-b px-4 py-3">
          <span className="block size-10 shrink-0 rounded-full bg-card" />
          <div className="grid flex-1 gap-2">
            <span className="block h-5 w-36 max-w-1/2 rounded-full bg-card" />
            <span className="block h-4 w-48 max-w-2/3 rounded-full bg-card" />
          </div>
        </div>
        <Skeleton show={shown} label="Loading the conversation…" className="min-h-0 grow">
          <ChatSkeleton show={shown} label="Loading messages…" ring={false} />
        </Skeleton>
      </div>
    );
  }
  if (!chat) {
    return (
      <div className="m-auto grid w-full max-w-md gap-4 p-6">
        {loadProblem?.kind === "closed" ? (
          <Empty icon="lock" title="This chat isn’t open for you" text={loadProblem.text} action={<a href={back} className={buttonVariants({ variant: "outline" })}>Back to support</a>} />
        ) : (
          <Problem title="The chat didn’t load" text={loadProblem?.text ?? "Discord or our own server didn’t answer."} onRetry={retry} />
        )}
      </div>
    );
  }
  const name = textOf(chat.name, "Unknown person");
  return (
    <div className="flex min-h-0 min-w-0 flex-1 flex-col">
      <div className="flex flex-wrap items-center gap-3 border-b px-4 py-3">
        <a href={back} className="text-link md:hidden">Support</a>
        <div className="min-w-0 grow">
          <p className="truncate font-bold" title={name}>{name}</p>
          <p className="text-base text-muted-foreground">{chat.closed ? "Closed" : chat.mine ? "You are helping" : chat.waiting ? "Waiting for a person" : "The assistant is answering"}</p>
        </div>
        {chat.open && !chat.mine && <Button type="button" loading={acting === "take"} disabled={!!acting} onClick={() => act({ do: "take" }, "take")}>I’ll take this</Button>}
        {chat.open && chat.mine && <Button type="button" variant="outline" loading={acting === "close"} disabled={!!acting} onClick={() => act({ do: "close" }, "close")}>Close</Button>}
      </div>
      {problem && <div className="border-b px-4 py-2"><Status note={{ ok: false, text: problem }} /></div>}
      <ol ref={list} className="min-h-0 grow overflow-y-auto py-4" aria-live="polite" aria-label="Messages">
        {!lines.length && <li className="px-5 py-6"><Empty compact icon="messages" title="No messages yet" text="Messages from the person and the assistant show here." /></li>}
        {lines.map((line) => line.kind === "note"
          ? <li key={line.id} className="px-5 py-2 text-center text-base text-muted-foreground wrap-anywhere">{textOf(line.text)}</li>
          : <li key={line.id} className="grid grid-cols-[2.5rem_minmax(0,1fr)] gap-x-3 px-4 py-2">
            {line.picture ? <Avatar src={line.picture} name={line.name ?? name} className="mt-0.5 size-10" /> : <span className="grid size-10 place-items-center rounded-full bg-card"><Icon name={line.kind === "ai" ? "bot" : "people"} className="size-5" /></span>}
            <div className="min-w-0">
              <p className="flex flex-wrap items-baseline gap-x-2"><b className="min-w-0 wrap-anywhere">{line.mine ? "You" : textOf(line.name, name)}</b><span className="text-base text-muted-foreground">{clock(line.at)}</span></p>
              <p className="wrap-anywhere whitespace-pre-wrap">{textOf(line.text)}</p>
            </div>
          </li>)}
      </ol>
      {chat.open && chat.mine ? (
        <form onSubmit={(e) => { e.preventDefault(); if (text.trim()) act({ text }, "text"); }} className="border-t p-3">
          <div className="flex items-end gap-2">
            <label className="min-w-0 grow"><span className="sr-only">Reply</span>
              <textarea id={field} rows={1} maxLength={1000} value={text} placeholder="Reply" onChange={(e) => setText(e.target.value)} className={`${box} max-h-40 min-h-12 py-3`} />
            </label>
            <Button type="submit" aria-label="Send" loading={acting === "text"} disabled={!text.trim() || !!acting} className="min-h-12"><Icon name="arrow" /></Button>
          </div>
        </form>
      ) : <p className="border-t px-5 py-4 text-muted-foreground">{chat.open ? "Take this chat before you reply." : "This chat is closed."}</p>}
    </div>
  );
}
