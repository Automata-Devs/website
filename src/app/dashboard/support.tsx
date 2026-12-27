"use client";
/* eslint-disable @next/next/no-img-element -- pictures are served by our own Worker */

import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { Icon } from "@/components/icon";
import { Button } from "@/components/ui/button";
import { box } from "@/components/ui/field";
import { usesHour12 } from "@/lib/clock";

type Line = { id: number; kind: string; text: string; at: number; mine: boolean; name?: string; picture?: string };
type Item = { id: number; name: string; text: string; mine: boolean; waiting: boolean };
type Chat = { name: string; chat: number; open: boolean; staff: string | null; closed?: boolean; mine: boolean; waiting: boolean; lines: Line[] };

const clock = (at: number) => new Date(at).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", hour12: usesHour12() });

/** Support chats from the website. A chat shows up here when a person is asked for. */
export function SupportDesk({ active, href }: { active: number | null; href: (id: number | null) => string }) {
  const [chats, setChats] = useState<Item[]>();
  const [problem, setProblem] = useState(false);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    let stop = false;
    const load = () => fetch("/dashboard/support", { signal: AbortSignal.timeout(8000) })
      .then((res) => (res.ok ? res.json() as Promise<{ chats: Item[] }> : Promise.reject()))
      .then((body) => { if (!stop) { setProblem(false); setChats(body.chats); } })
      .catch(() => { if (!stop) setProblem(true); });
    load();
    const timer = window.setInterval(load, 8000);
    return () => { stop = true; window.clearInterval(timer); };
  }, [tick]);

  return (
    <div className="flex h-[min(44rem,78svh)] overflow-hidden rounded-panel border-2 border-foreground bg-background">
      <aside className={`${active ? "max-md:hidden" : "flex"} w-full shrink-0 flex-col md:flex md:w-72 md:border-r md:border-foreground`}>
        <p className="px-4 py-4 font-bold">Support</p>
        <ul className="min-h-0 grow overflow-y-auto px-2 pb-3" aria-label="Support chats">
          {problem && <li className="px-2 font-bold">We couldn’t load the support chats.</li>}
          {chats && !chats.length && <li className="px-2 text-muted-foreground">No one is waiting.</li>}
          {chats?.map((chat) => (
            <li key={chat.id}>
              <a href={href(chat.id)} className={`grid gap-1 rounded-panel px-3 py-2 ${chat.id === active ? "bg-foreground text-background" : "hover:bg-card"}`}>
                <span className="font-bold">{chat.name}</span>
                <span className={`truncate text-base ${chat.id === active ? "text-background/70" : "text-muted-foreground"}`}>{chat.waiting ? "Waiting for a person" : chat.text}</span>
              </a>
            </li>
          ))}
        </ul>
      </aside>
      {active ? <Desk key={active} id={active} back={href(null)} onChange={() => setTick((n) => n + 1)} /> : <p className="m-auto hidden max-w-[24ch] px-6 text-center text-muted-foreground md:block">Choose a chat. New ones show up when someone asks for a person.</p>}
    </div>
  );
}

function Desk({ id, back, onChange }: { id: number; back: string; onChange: () => void }) {
  const field = useId();
  const list = useRef<HTMLOListElement>(null);
  const [chat, setChat] = useState<Chat>();
  const [lines, setLines] = useState<Line[]>([]);
  const [text, setText] = useState("");
  const [problem, setProblem] = useState<string>();
  const last = useRef(0);

  const load = (after?: number) => fetch(`/dashboard/support?id=${id}${after ? `&after=${after}` : ""}`, { signal: AbortSignal.timeout(8000) })
    .then((res) => (res.ok ? res.json() as Promise<Chat> : Promise.reject()));

  useEffect(() => {
    let stop = false;
    fetch(`/dashboard/support?id=${id}`, { signal: AbortSignal.timeout(8000) })
      .then((res) => (res.ok ? res.json() as Promise<Chat> : Promise.reject()))
      .then((body) => { if (!stop) { setChat(body); setLines(body.lines); } })
      .catch(() => { if (!stop) setProblem("This chat isn’t open for you."); });
    return () => { stop = true; };
  }, [id]);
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
          if (body.lines.length) setLines((now) => [...now, ...body.lines.filter((line) => !now.some((seen) => seen.id === line.id))]);
        }).catch(() => {});
    }, 3000);
    return () => window.clearInterval(timer);
  }, [chat?.open, id]);

  const act = async (body: object) => {
    setProblem(undefined);
    const answer = await fetch("/dashboard/support", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ id, ...body }) })
      .then(async (res) => (res.ok ? res.json() : { error: "failed" })).catch(() => ({ error: "failed" }));
    if (answer.error) return setProblem("That didn’t work. Reload the page and try again.");
    const fresh = await load().catch(() => null);
    if (fresh) { setChat(fresh); setLines(fresh.lines); }
    onChange();
    if ("text" in body) setText("");
  };

  if (problem && !chat) return <p className="m-auto px-6 font-bold">{problem}</p>;
  if (!chat) return <p className="m-auto text-muted-foreground">Loading…</p>;
  return (
    <div className="flex min-h-0 min-w-0 flex-1 flex-col">
      <div className="flex flex-wrap items-center gap-3 border-b px-4 py-3">
        <a href={back} className="text-link md:hidden">Support</a>
        <div className="min-w-0 grow">
          <p className="truncate font-bold">{chat.name}</p>
          <p className="text-base text-muted-foreground">{chat.closed ? "Closed" : chat.mine ? "You are helping" : chat.waiting ? "Waiting for a person" : "The assistant is answering"}</p>
        </div>
        {chat.open && !chat.mine && <Button type="button" onClick={() => act({ do: "take" })}>I’ll take this</Button>}
        {chat.open && chat.mine && <Button type="button" variant="outline" onClick={() => act({ do: "close" })}>Close</Button>}
      </div>
      <ol ref={list} className="min-h-0 grow overflow-y-auto py-4" aria-live="polite" aria-label="Messages">
        {lines.map((line) => line.kind === "note"
          ? <li key={line.id} className="px-5 py-2 text-center text-base text-muted-foreground">{line.text}</li>
          : <li key={line.id} className="grid grid-cols-[2.5rem_minmax(0,1fr)] gap-x-3 px-4 py-2">
            {line.picture ? <img src={line.picture} alt="" className="mt-0.5 size-10 rounded-full bg-card object-cover" /> : <span className="grid size-10 place-items-center rounded-full bg-card"><Icon name={line.kind === "ai" ? "bot" : "people"} className="size-5" /></span>}
            <div className="min-w-0">
              <p className="flex flex-wrap items-baseline gap-x-2"><b>{line.mine ? "You" : line.name ?? chat.name}</b><span className="text-base text-muted-foreground">{clock(line.at)}</span></p>
              <p className="wrap-anywhere whitespace-pre-wrap">{line.text}</p>
            </div>
          </li>)}
      </ol>
      {chat.open && chat.mine ? (
        <form onSubmit={(e) => { e.preventDefault(); if (text.trim()) act({ text }); }} className="border-t p-3">
          <div className="flex items-end gap-2">
            <label className="min-w-0 grow"><span className="sr-only">Reply</span>
              <textarea id={field} rows={1} maxLength={1000} value={text} placeholder="Reply" onChange={(e) => setText(e.target.value)} className={`${box} max-h-40 min-h-12 py-3`} />
            </label>
            <Button type="submit" aria-label="Send" disabled={!text.trim()} className="min-h-12"><Icon name="arrow" /></Button>
          </div>
          <p role="alert" className="mt-2 px-2 font-bold empty:hidden">{problem}</p>
        </form>
      ) : <p className="border-t px-5 py-4 text-muted-foreground">{chat.open ? "Take this chat before you reply." : "This chat is closed."}</p>}
    </div>
  );
}
