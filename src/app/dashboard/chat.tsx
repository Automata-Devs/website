"use client";
/* eslint-disable @next/next/no-img-element -- the pictures come from Discord, which resizes them itself */

import { Accordion } from "@base-ui/react/accordion";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Icon } from "@/components/icon";
import { useShown } from "@/components/loading";
import { usesHour12 } from "@/lib/clock";
import { Mentions } from "@/components/mentions";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { MentionField } from "@/components/ui/mention-field";
import { ChatSkeleton, Empty, Problem, Skeleton } from "@/components/ui/states";
import { toast } from "@/components/ui/toast";
import { reactions, type Action, type Chat, type ChatMessage } from "@/lib/dashboard";
import { dateOf, numberOrNull, textOf } from "@/lib/format";
import { listen } from "@/lib/follow";
import type { IconName } from "@/lib/icons";
import { post, useAnswer } from "./ask";
import { AnswerList, decisions, Item, Sure, useAct } from "./people";

// Like Discord: messages of one person close together are one group, under one picture and name.
const GROUP = 7 * 60e3;
const day = (at: string) => dateOf(at)?.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric" }) ?? "Unknown day";
const time = (at: string) => dateOf(at)?.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", hour12: usesHour12() }) ?? "--:--";

/** The summary under the note that closed the chat: who handled it, how long it took, and the applicant's rating. */
function Summary({ messages, at }: { messages: ChatMessage[]; at: number }) {
  const close = messages[at];
  const part = messages.slice(messages.findLastIndex((m, i) => i < at && m.event) + 1, at);
  const staff = [...new Set([...part.flatMap((m) => (m.by ? [m.by] : [])), textOf(close.closed?.by, "Staff")])];
  const from = part.length ? dateOf(part[0].at)?.getTime() : undefined;
  const to = dateOf(close.at)?.getTime();
  const minutes = from !== undefined && to !== undefined ? Math.max(1, Math.round((to - from) / 60e3)) : 0;
  const took = minutes < 60 ? `${minutes} min` : minutes < 2880 ? `${Math.round(minutes / 60)} h` : `${Math.round(minutes / 1440)} days`;
  const rating = Math.max(0, Math.min(5, Math.round(numberOrNull(close.closed?.rating) ?? 0)));
  const facts: [string, React.ReactNode][] = [
    ["Handled by", staff.join(", ")],
    ["Questions", part.filter((m) => m.mine).length],
    ["Their replies", part.filter((m) => !m.mine).length],
    ["Took", part.length ? took : "–"],
    ["Rating", rating ? <span aria-label={`${rating} of 5`}>{"★".repeat(rating)}<span className="text-muted-foreground">{"★".repeat(5 - rating)}</span></span> : <span className="text-muted-foreground">Not rated yet</span>],
  ];
  return (
    <div className="ml-8 max-w-full rounded-panel bg-card p-5 max-sm:ml-0">
      <p className="font-bold">Chat summary</p>
      <dl className="mt-3 grid grid-cols-2 gap-x-8 gap-y-3 sm:grid-cols-5">
        {facts.map(([label, value]) => <div key={label} className="min-w-0"><dt className="text-base text-muted-foreground">{label}</dt><dd className="font-bold wrap-anywhere">{value}</dd></div>)}
      </dl>
    </div>
  );
}

const Tool = ({ icon, label, onClick, children }: { icon?: IconName; label: string; onClick?: () => void; children?: React.ReactNode }) => (
  <button type="button" aria-label={label} title={label} onClick={onClick} className="grid size-9 cursor-pointer place-items-center rounded-full hover:bg-card focus-visible:bg-card">{icon ? <Icon name={icon} className="size-5" /> : children}</button>
);

/** What the chat area looks like while it comes in. */
function LoadingChat({ show }: { show: boolean }) {
  return (
    <Skeleton show={show} label="Loading the chat…">
      <div className="grid gap-8">
        <div className="flex items-center gap-4 border-t py-4">
          <span className="block h-6 w-2/5 rounded-full bg-card" />
          <span className="ml-auto block h-5 w-16 rounded-full bg-card" />
          <span className="block size-6 shrink-0 rounded-full bg-card" />
        </div>
        <div className="h-[min(44rem,78svh)] overflow-hidden rounded-panel border-2 border-foreground">
          <div className="flex items-center gap-3 border-b px-5 py-3">
            <span className="block size-9 rounded-full bg-card" />
            <div className="grid flex-1 gap-2">
              <span className="block h-5 w-40 max-w-1/2 rounded-full bg-card" />
              <span className="block h-4 w-56 max-w-2/3 rounded-full bg-card" />
            </div>
          </div>
          <ChatSkeleton show={show} label="Loading messages…" ring={false} />
        </div>
      </div>
    </Skeleton>
  );
}

/** The chat with an applicant on its own page, made to feel like a DM in Discord: their messages, and the questions staff send as the bot. */
export function ChatPage({ id }: { id: string }) {
  const { data, error, reload, refreshing } = useAnswer<Chat>(`/dashboard/applications?chat=${encodeURIComponent(id)}`, "dm");
  const [text, setText] = useState("");
  const [reply, setReply] = useState<ChatMessage>();
  const [editing, setEditing] = useState<ChatMessage>();
  const [picking, setPicking] = useState<string>();
  // The number of messages when they started typing: a new message ends it
  const [typingAt, setTypingAt] = useState<number>();
  // Reactions changed here before the server answered. `data` is the answer they were made against, so fresh messages clear them.
  const [changed, setChanged] = useState<{ data: Chat; keys: Record<string, boolean> }>();
  const counted = useRef(0);
  const typed = useRef(0);
  const list = useRef<HTMLOListElement>(null);
  const focus = () => document.getElementById("chat-field")?.focus();
  const { act, busy, running } = useAct(() => { setText(""); setReply(undefined); setEditing(undefined); reload(); });
  const name = textOf(data?.name, "the applicant");
  const count = data?.messages.length ?? 0;
  const typing = typingAt === count;
  const pending = !data && !error;
  const shown = useShown(pending);
  const changes = changed && changed.data === data ? changed.keys : {};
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
  // A reaction shows at once. If the server refuses it, it goes back and a message says why.
  const react = async (message: ChatMessage, emoji: string, on: boolean) => {
    if (!data) return;
    const key = `${message.id}:${emoji}`;
    const before = changes[key];
    const update = (value: boolean | undefined) => setChanged((now) => {
      const keys = { ...(now && now.data === data ? now.keys : {}) };
      if (value === undefined) delete keys[key];
      else keys[key] = value;
      return { data, keys };
    });
    update(on);
    const answer = await post<{ ok: true }>("/dashboard/act", { do: "react", application: id, message: message.id, emoji, on } satisfies Action);
    if ("error" in answer) {
      update(before);
      toast.error(answer.error);
      return;
    }
    reload();
  };

  return (
    <section className="grid grid-cols-1 gap-8">
      <div>
        <a href="#applications" className="text-link">Back to applications</a>
        <h1 className="mt-4 text-name wrap-anywhere"><span className="open-line"><span>Chat with {data ? name : "…"}</span></span></h1>
        <p className="rise mt-3 font-sub text-item [--i:1]">The bot sends your questions as a DM. Their replies show up here.</p>
      </div>
      {pending || shown ? <LoadingChat show={shown} /> : !data ? (
        <Problem title="The chat didn’t load" text={error} onRetry={reload} reference />
      ) : (
        <>
          <Accordion.Root className="border-b">
            <Item value="answers" title="Their application" about="The answers and files they sent" side={data.decision ? decisions[data.decision] ?? textOf(data.decision) : "Open"}>
              <AnswerList id={id} />
            </Item>
          </Accordion.Root>

          <div aria-busy={refreshing || undefined} className={`flex h-[min(44rem,78svh)] flex-col overflow-hidden rounded-panel border-2 border-foreground transition-opacity ${refreshing ? "opacity-80" : ""}`}>
            <div className="flex items-center gap-3 border-b px-5 py-3">
              <Avatar src={data.faces?.them} name={name} className="size-9" />
              <div className="min-w-0 flex-1">
                <p className="truncate font-bold" title={name}>{name}</p>
                <p className="truncate text-base text-muted-foreground">{data.closed ? "Chat closed" : "Direct messages with the bot"}</p>
              </div>
              {data.can && (data.closed
                ? <Button type="button" variant="outline" loading={running === "open"} disabled={busy} onClick={() => act({ do: "open", application: id }, "open")}>Open again</Button>
                : <Sure disabled={busy} loading={running === "close"} ask={`Close it? ${name} gets a DM.`} onClick={() => act({ do: "close", application: id }, "close")}>Close chat</Sure>)}
            </div>

            <ol ref={list} className="grow overflow-y-auto py-4" aria-label="Messages">
              {!count && (
                <li className="px-5 py-6">
                  <Empty
                    compact
                    icon="messages"
                    title="No messages yet"
                    text={data.can ? `Ask ${name} something below. The bot sends your question to them as a DM.` : "Messages will show here when the bot or the applicant writes."}
                  />
                </li>
              )}
              {data.messages.map((m, i) => {
                const before = data.messages[i - 1];
                const newDay = !before || day(before.at) !== day(m.at);
                const first = newDay || !before || before.event || m.event || before.mine !== m.mine || before.by !== m.by || !!m.reply || Date.parse(m.at) - Date.parse(before.at) > GROUP;
                const face = m.mine ? m.face ?? data.faces?.me : data.faces?.them;
                return [
                  newDay && (
                    <li key={`day-${m.id}`} role="separator" className="mx-5 my-4 flex items-center gap-3 text-base text-muted-foreground before:h-px before:grow before:bg-border after:h-px after:grow after:bg-border">{day(m.at)}</li>
                  ),
                  m.event ? (
                    <li key={m.id} className="grid gap-3 px-5 py-2">
                      <p className="flex items-center gap-3 text-base text-muted-foreground">
                        <Icon name={m.event === "closed" ? "lock" : "messages"} className="size-5 shrink-0" />
                        <span className="min-w-0 wrap-anywhere"><b className="text-foreground">{textOf(m.closed?.by, "Staff")}</b> {m.event === "closed" ? "closed the chat" : "opened the chat again"} · {time(m.at)}</span>
                      </p>
                      {m.event === "closed" && <Summary messages={data.messages} at={i} />}
                    </li>
                  ) : (
                    <li key={m.id} className={`group relative grid grid-cols-[3rem_minmax(0,1fr)] gap-x-3 px-5 hover:bg-card/60 ${first ? "mt-3 pt-1" : ""} ${reply?.id === m.id || editing?.id === m.id ? "bg-card" : ""}`}>
                      {m.reply && (
                        <p className="col-start-2 flex min-w-0 items-center gap-2 text-base text-muted-foreground">
                          <Icon name="arrow" className="size-4 shrink-0 -scale-x-100" />
                          <b className="shrink-0">{m.reply.mine ? "Staff" : name}</b>
                          <span className="min-w-0 truncate">{textOf(m.reply.text, "A file")}</span>
                        </p>
                      )}
                      {first
                        ? <Avatar src={face} name={m.mine ? m.by ?? "Staff" : name} className="row-span-3 mt-1 size-10" />
                        : <span className="pt-1 text-right text-xs text-muted-foreground opacity-0 group-hover:opacity-100" aria-hidden>{time(m.at)}</span>}
                      {first && (
                        <p className="col-start-2 flex flex-wrap items-baseline gap-x-2">
                          <b className="min-w-0 wrap-anywhere">{m.mine ? textOf(m.by, "Staff team") : name}</b>
                          {m.mine && !m.by && <span className="rounded-md bg-foreground px-1.5 text-xs font-bold text-background">BOT</span>}
                          <span className="text-base text-muted-foreground">{time(m.at)}</span>
                        </p>
                      )}
                      <div className="col-start-2 min-w-0 pb-0.5">
                        {m.text && <p className="wrap-anywhere whitespace-pre-wrap"><Mentions>{m.text}</Mentions>{m.edited && <span className="text-xs text-muted-foreground"> (edited)</span>}</p>}
                        {!m.text && !m.files.length && <p className="text-muted-foreground">This message has no text.</p>}
                        {m.files.map((f) => f.image
                          ? <a key={f.url} href={f.url} target="_blank" rel="noreferrer" className="mt-1 block w-fit max-w-full"><img src={f.url} alt={textOf(f.name, "Picture from the chat")} loading="lazy" className="max-h-72 max-w-full rounded-panel border" /></a>
                          : <a key={f.url} href={f.url} target="_blank" rel="noreferrer" className="mt-1 flex w-fit max-w-full items-center gap-2 rounded-panel border px-4 py-2"><Icon name="download" className="size-5" /><span className="text-link wrap-anywhere">{textOf(f.name, "File")}</span></a>)}
                        {m.reactions.length > 0 && (
                          <div className="mt-1 flex flex-wrap gap-1">
                            {m.reactions.map((r) => {
                              const key = `${m.id}:${r.emoji}`;
                              const mine = key in changes ? changes[key] : r.me;
                              const number = r.count + (mine === r.me ? 0 : mine ? 1 : -1);
                              return (
                                <button key={r.emoji} type="button" disabled={!data.can || !reactions.includes(r.emoji)} aria-pressed={mine} aria-label={`${r.emoji} ${number}${mine ? ", you reacted" : ""}`} onClick={() => react(m, r.emoji, !mine)}
                                  className={`flex cursor-pointer items-center gap-1 rounded-full border px-2 text-base disabled:cursor-default ${mine ? "border-foreground bg-card" : ""}`}>{r.emoji}<span>{number}</span></button>
                              );
                            })}
                          </div>
                        )}
                      </div>
                      {data.can && (
                        <div className={`absolute -top-4 right-5 z-10 flex rounded-full border bg-background shadow-sm group-hover:flex focus-within:flex ${picking === m.id ? "flex" : "hidden"}`}>
                          {picking === m.id
                            ? <>{reactions.map((e) => <Tool key={e} label={`React with ${e}`} onClick={() => { setPicking(undefined); react(m, e, true); }}>{e}</Tool>)}<Tool icon="close" label="Close" onClick={() => setPicking(undefined)} /></>
                            : <>
                              <Tool label="Add reaction" onClick={() => setPicking(m.id)}><span aria-hidden>🙂</span></Tool>
                              {!data.closed && <Tool icon="back" label="Reply" onClick={() => { setEditing(undefined); setReply(m); focus(); }} />}
                              {m.mine && <Tool icon="edit" label="Edit" onClick={() => { setReply(undefined); setEditing(m); setText(m.text); focus(); }} />}
                              {m.mine && <Sure small disabled={busy} loading={running === "unsend"} ask="Take it back?" onClick={() => act({ do: "unsend", application: id, message: m.id }, "unsend")}><span className="grid size-9 place-items-center" title="Take back"><Icon name="trash" className="size-5" /><span className="sr-only">Take back</span></span></Sure>}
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
                    <div className="min-w-0 grow">
                      <MentionField id="chat-field" aria-label={editing ? "Edit your question" : `Message ${name}`} placeholder={`Message @${name}`} maxLength={1500} value={text} rows={1}
                        className="min-h-12 max-h-48" onChange={(e) => write(e.target.value)}
                        onKeyDown={(e) => {
                          // Phones have no Shift, so there Enter makes a new line and the button sends
                          if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing && !matchMedia("(pointer: coarse)").matches) { e.preventDefault(); send(); }
                          if (e.key === "Escape") cancel();
                        }} />
                    </div>
                    <Button type="button" aria-label={editing ? "Save" : "Send"} loading={busy && (running === "ask" || running === "edit")} disabled={busy || !text.trim()} onClick={send} className="min-h-12"><Icon name={editing ? "check" : "arrow"} /></Button>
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
