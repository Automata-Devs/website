"use client";
/* eslint-disable @next/next/no-img-element -- the pictures come from Discord, which resizes them itself */

import { Accordion } from "@base-ui/react/accordion";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Icon } from "@/components/icon";
import { usesHour12 } from "@/lib/clock";
import { Mentions } from "@/components/mentions";
import { Button } from "@/components/ui/button";
import { MentionField } from "@/components/ui/mention-field";
import { reactions, type Action, type Chat, type ChatMessage } from "@/lib/dashboard";
import { listen } from "@/lib/follow";
import type { IconName } from "@/lib/icons";
import { post, useAnswer, Waiting } from "./ask";
import { AnswerList, decisions, Item, Sure, useAct } from "./people";

// Like Discord: messages of one person close together are one group, under one picture and name.
const GROUP = 7 * 60e3;
const day = (at: string) => new Date(at).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
const time = (at: string) => new Date(at).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", hour12: usesHour12() });

/** The summary under the note that closed the chat: who handled it, how long it took, and the applicant's rating. */
function Summary({ messages, at }: { messages: ChatMessage[]; at: number }) {
  const close = messages[at];
  const part = messages.slice(messages.findLastIndex((m, i) => i < at && m.event) + 1, at);
  const staff = [...new Set([...part.flatMap((m) => (m.by ? [m.by] : [])), close.closed?.by ?? "Staff"])];
  const minutes = part.length ? Math.max(1, Math.round((Date.parse(close.at) - Date.parse(part[0].at)) / 60e3)) : 0;
  const took = minutes < 60 ? `${minutes} min` : minutes < 2880 ? `${Math.round(minutes / 60)} h` : `${Math.round(minutes / 1440)} days`;
  const rating = close.closed?.rating;
  const facts: [string, React.ReactNode][] = [
    ["Handled by", staff.join(", ")],
    ["Questions", part.filter((m) => m.mine).length],
    ["Their replies", part.filter((m) => !m.mine).length],
    ["Took", part.length ? took : "–"],
    ["Rating", rating ? <span aria-label={`${rating} of 5`}>{"★".repeat(rating)}<span className="text-muted-foreground">{"★".repeat(5 - rating)}</span></span> : <span className="text-muted-foreground">Not rated yet</span>],
  ];
  return (
    <div className="ml-8 rounded-panel bg-card p-5">
      <p className="font-bold">Chat summary</p>
      <dl className="mt-3 grid grid-cols-2 gap-x-8 gap-y-3 sm:grid-cols-5">
        {facts.map(([label, value]) => <div key={label}><dt className="text-base text-muted-foreground">{label}</dt><dd className="font-bold">{value}</dd></div>)}
      </dl>
    </div>
  );
}

const Tool = ({ icon, label, onClick, children }: { icon?: IconName; label: string; onClick?: () => void; children?: React.ReactNode }) => (
  <button type="button" aria-label={label} title={label} onClick={onClick} className="grid size-9 cursor-pointer place-items-center rounded-full hover:bg-card focus-visible:bg-card">{icon ? <Icon name={icon} className="size-5" /> : children}</button>
);

/** The chat with an applicant on its own page, made to feel like a DM in Discord: their messages, and the questions staff send as the bot. */
export function ChatPage({ id }: { id: string }) {
  const { data, error, reload } = useAnswer<Chat>(`/dashboard/applications?chat=${encodeURIComponent(id)}`, "dm");
  const [text, setText] = useState("");
  const [reply, setReply] = useState<ChatMessage>();
  const [editing, setEditing] = useState<ChatMessage>();
  const [picking, setPicking] = useState<string>();
  // The number of messages when they started typing: a new message ends it
  const [typingAt, setTypingAt] = useState<number>();
  const counted = useRef(0);
  const typed = useRef(0);
  const list = useRef<HTMLOListElement>(null);
  const focus = () => document.getElementById("chat-field")?.focus();
  const { act, busy } = useAct(() => { setText(""); setReply(undefined); setEditing(undefined); reload(); });
  const quiet = (action: Action) => post("/dashboard/act", action).then(reload);
  const name = data?.name ?? "";
  const count = data?.messages.length ?? 0;
  const typing = typingAt === count;
  useEffect(() => { counted.current = count; }, [count]);

  // "… is typing" goes when they send it, or after 10 seconds like in Discord
  useEffect(() => {
    if (!data) return;
    let timer: ReturnType<typeof setTimeout>;
    const stop = listen((news) => {
      if (news !== `typing:${data.typing}`) return;
      setTypingAt(counted.current);
      clearTimeout(timer);
      timer = setTimeout(() => setTypingAt(undefined), 10000);
    });
    return () => { stop(); clearTimeout(timer); };
  }, [data?.typing]); // eslint-disable-line react-hooks/exhaustive-deps
  // New messages come in at the bottom, so that is where the chat stays
  useLayoutEffect(() => { list.current?.scrollTo({ top: list.current.scrollHeight }); }, [count, typing]);

  const write = (value: string) => {
    setText(value);
    if (!editing && value.trim() && Date.now() - typed.current > 9000) {
      typed.current = Date.now();
      post("/dashboard/act", { do: "typing", application: id } satisfies Action);
    }
  };
  const send = () => {
    if (busy || !text.trim()) return;
    act(editing ? { do: "edit", application: id, message: editing.id, text } : { do: "ask", application: id, text, ...(reply && { reply: reply.id }) });
  };
  const cancel = () => { setReply(undefined); setEditing(undefined); setText(""); };

  return (
    <section className="grid grid-cols-1 gap-8">
      <div>
        <a href="#applications" className="text-link">Back to applications</a>
        <h1 className="mt-4 text-name wrap-anywhere"><span className="open-line"><span>Chat with {name || "…"}</span></span></h1>
        <p className="rise mt-3 font-sub text-item [--i:1]">The bot sends your questions as a DM. Their replies show up here.</p>
      </div>
      {!data ? <Waiting error={error} /> : (
        <>
          <Accordion.Root className="border-b">
            <Item value="answers" title="Their application" about="The answers and files they sent" side={data.decision ? decisions[data.decision] ?? data.decision : "Open"}>
              <AnswerList id={id} />
            </Item>
          </Accordion.Root>

          <div className="flex h-[min(44rem,78svh)] flex-col overflow-hidden rounded-panel border-2 border-foreground">
            <div className="flex items-center gap-3 border-b px-5 py-3">
              <img src={data.faces.them} alt="" className="size-9 rounded-full" />
              <div className="min-w-0 flex-1">
                <p className="truncate font-bold">{name}</p>
                <p className="text-base text-muted-foreground">{data.closed ? "Chat closed" : "Direct messages with the bot"}</p>
              </div>
              {data.can && (data.closed
                ? <Button type="button" variant="outline" disabled={busy} onClick={() => act({ do: "open", application: id })}>Open again</Button>
                : <Sure disabled={busy} ask={`Close it? ${name} gets a DM.`} onClick={() => act({ do: "close", application: id })}>Close chat</Sure>)}
            </div>

            <ol ref={list} className="grow overflow-y-auto py-4" aria-label="Messages">
              {!count && <li className="px-5 py-10 text-center text-muted-foreground">No messages yet. Ask {name} something below.</li>}
              {data.messages.map((m, i) => {
                const before = data.messages[i - 1];
                const newDay = !before || day(before.at) !== day(m.at);
                const first = newDay || !before || before.event || m.event || before.mine !== m.mine || before.by !== m.by || !!m.reply || Date.parse(m.at) - Date.parse(before.at) > GROUP;
                return [
                  newDay && (
                    <li key={`day-${m.id}`} role="separator" className="mx-5 my-4 flex items-center gap-3 text-base text-muted-foreground before:h-px before:grow before:bg-border after:h-px after:grow after:bg-border">{day(m.at)}</li>
                  ),
                  m.event ? (
                    <li key={m.id} className="grid gap-3 px-5 py-2">
                      <p className="flex items-center gap-3 text-base text-muted-foreground">
                        <Icon name={m.event === "closed" ? "lock" : "messages"} className="size-5 shrink-0" />
                        <span><b className="text-foreground">{m.closed?.by ?? "Staff"}</b> {m.event === "closed" ? "closed the chat" : "opened the chat again"} · {time(m.at)}</span>
                      </p>
                      {m.event === "closed" && <Summary messages={data.messages} at={i} />}
                    </li>
                  ) : (
                    <li key={m.id} className={`group relative grid grid-cols-[3rem_1fr] gap-x-3 px-5 hover:bg-card/60 ${first ? "mt-3 pt-1" : ""} ${reply?.id === m.id || editing?.id === m.id ? "bg-card" : ""}`}>
                      {m.reply && (
                        <p className="col-start-2 flex min-w-0 items-center gap-2 text-base text-muted-foreground">
                          <Icon name="arrow" className="size-4 shrink-0 -scale-x-100" />
                          <b className="shrink-0">{m.reply.mine ? "Staff" : name}</b>
                          <span className="truncate">{m.reply.text || "A file"}</span>
                        </p>
                      )}
                      {first
                        ? <img src={m.mine ? m.face ?? data.faces.me : data.faces.them} alt="" className="row-span-3 mt-1 size-10 rounded-full" />
                        : <span className="pt-1 text-right text-xs text-muted-foreground opacity-0 group-hover:opacity-100" aria-hidden>{time(m.at)}</span>}
                      {first && (
                        <p className="col-start-2 flex flex-wrap items-baseline gap-x-2">
                          <b>{m.mine ? m.by ?? "Staff team" : name}</b>
                          {m.mine && !m.by && <span className="rounded-md bg-foreground px-1.5 text-xs font-bold text-background">BOT</span>}
                          <span className="text-base text-muted-foreground">{time(m.at)}</span>
                        </p>
                      )}
                      <div className="col-start-2 min-w-0 pb-0.5">
                        {m.text && <p className="wrap-anywhere whitespace-pre-wrap"><Mentions>{m.text}</Mentions>{m.edited && <span className="text-xs text-muted-foreground"> (edited)</span>}</p>}
                        {m.files.map((f) => f.image
                          ? <a key={f.url} href={f.url} target="_blank" rel="noreferrer" className="mt-1 block w-fit"><img src={f.url} alt={f.name} className="max-h-72 max-w-full rounded-panel border" /></a>
                          : <a key={f.url} href={f.url} target="_blank" rel="noreferrer" className="mt-1 flex w-fit items-center gap-2 rounded-panel border px-4 py-2"><Icon name="download" className="size-5" /><span className="text-link wrap-anywhere">{f.name}</span></a>)}
                        {m.reactions.length > 0 && (
                          <div className="mt-1 flex flex-wrap gap-1">
                            {m.reactions.map((r) => (
                              <button key={r.emoji} type="button" disabled={!data.can || !reactions.includes(r.emoji)} aria-pressed={r.me} onClick={() => quiet({ do: "react", application: id, message: m.id, emoji: r.emoji, on: !r.me })}
                                className={`flex cursor-pointer items-center gap-1 rounded-full border px-2 text-base disabled:cursor-default ${r.me ? "border-foreground bg-card" : ""}`}>{r.emoji}<span>{r.count}</span></button>
                            ))}
                          </div>
                        )}
                      </div>
                      {data.can && (
                        <div className={`absolute -top-4 right-5 z-10 flex rounded-full border bg-background shadow-sm group-hover:flex focus-within:flex ${picking === m.id ? "flex" : "hidden"}`}>
                          {picking === m.id
                            ? <>{reactions.map((e) => <Tool key={e} label={`React with ${e}`} onClick={() => { setPicking(undefined); quiet({ do: "react", application: id, message: m.id, emoji: e, on: true }); }}>{e}</Tool>)}<Tool icon="close" label="Close" onClick={() => setPicking(undefined)} /></>
                            : <>
                              <Tool label="Add reaction" onClick={() => setPicking(m.id)}><span aria-hidden>🙂</span></Tool>
                              {!data.closed && <Tool icon="back" label="Reply" onClick={() => { setEditing(undefined); setReply(m); focus(); }} />}
                              {m.mine && <Tool icon="edit" label="Edit" onClick={() => { setReply(undefined); setEditing(m); setText(m.text); focus(); }} />}
                              {m.mine && <Sure small disabled={busy} ask="Take it back?" onClick={() => act({ do: "unsend", application: id, message: m.id })}><span className="grid size-9 place-items-center" title="Take back"><Icon name="trash" className="size-5" /><span className="sr-only">Take back</span></span></Sure>}
                            </>}
                        </div>
                      )}
                    </li>
                  ),
                ];
              })}
            </ol>

            <p aria-live="polite" className="h-6 px-5 text-base text-muted-foreground">{typing && <><b className="text-foreground">{name}</b> is typing…</>}</p>

            {!data.can ? <p className="border-t px-5 py-4 text-muted-foreground">You need the Manage Server permission in Discord to write here.</p>
              : data.closed ? <p className="border-t px-5 py-4 text-muted-foreground">This chat is closed. {name} can still write to the bot. Open it again to answer.</p>
              : (
                <div className="border-t p-3">
                  {(reply || editing) && (
                    <div className="mb-2 flex items-center gap-2 px-2 text-base text-muted-foreground">
                      <span className="min-w-0 grow truncate">{editing ? "Editing your question" : <>Replying to <b className="text-foreground">{reply!.mine ? "Staff team" : name}</b></>}</span>
                      <Tool icon="close" label={editing ? "Stop editing" : "Stop replying"} onClick={cancel} />
                    </div>
                  )}
                  <div className="flex items-end gap-2">
                    <div className="grow">
                      <MentionField id="chat-field" aria-label={editing ? "Edit your question" : `Message ${name}`} placeholder={`Message @${name}`} maxLength={1500} value={text} rows={1}
                        className="min-h-12 max-h-48" onChange={(e) => write(e.target.value)}
                        onKeyDown={(e) => {
                          // Phones have no Shift, so there Enter makes a new line and the button sends
                          if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing && !matchMedia("(pointer: coarse)").matches) { e.preventDefault(); send(); }
                          if (e.key === "Escape") cancel();
                        }} />
                    </div>
                    <Button type="button" aria-label={editing ? "Save" : "Send"} disabled={busy || !text.trim()} onClick={send} className="min-h-12"><Icon name={editing ? "check" : "arrow"} /></Button>
                  </div>
                  <p className="mt-1 px-2 text-xs text-muted-foreground"><span className="pointer-coarse:hidden">Enter sends, Shift+Enter makes a new line. </span>The bot sends it to {name} as a DM.</p>
                </div>
              )}
          </div>
        </>
      )}
    </section>
  );
}
