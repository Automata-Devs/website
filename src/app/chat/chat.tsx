"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { Icon } from "@/components/icon";
import { Opening } from "@/components/opening";
import { Button, buttonVariants } from "@/components/ui/button";
import { box } from "@/components/ui/field";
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

const when = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
const idOf = (value: string | null) => (value && /^\d{17,20}$/.test(value) ? value : null);

/** The list of people you have a chat with. */
function Inbox() {
  const [talks, setTalks] = useState<Talk[]>();
  const [problem, setProblem] = useState(false);
  useEffect(() => {
    const stop = new AbortController();
    fetch("/talk", { signal: AbortSignal.any([stop.signal, AbortSignal.timeout(8000)]) })
      .then((res) => (res.ok ? res.json() as Promise<{ talks: Talk[] }> : Promise.reject()))
      .then((body) => setTalks(body.talks))
      .catch(() => stop.signal.aborted || setProblem(true));
    return () => stop.abort();
  }, []);
  return (
    <div className="page sections">
      <Opening title={["Your", "chats"]} icon="messages" text={<p>Private conversations on this website. Nothing here is sent to Discord.</p>} actions={<Link href="/about" className={buttonVariants({ variant: "outline" })}>The team</Link>} />
      <section>
        {problem && <p role="alert" className="font-bold">We couldn’t load your chats. Reload the page.</p>}
        {talks && !talks.length && <p className="prose">Nobody has written yet. Open someone on the About page who allows messages.</p>}
        {!!talks?.length && (
          <ul className="border-b">
            {talks.map((talk) => (
              <li key={talk.with} className="border-t">
                <Link href={`/chat?with=${talk.with}`} className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-4 py-6">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={talk.picture} alt="" width={56} height={56} className="size-14 rounded-full bg-card object-cover" />
                  <span className="min-w-0">
                    <span className="block text-item font-bold">{talk.name}</span>
                    <span className="block truncate text-muted-foreground">{talk.text}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

/** One conversation. New lines arrive on their own while this page is open. */
function Thread({ id }: { id: string }) {
  const field = useId();
  const [person, setPerson] = useState<Person>();
  const [lines, setLines] = useState<Line[]>([]);
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [problem, setProblem] = useState<string>();
  const [missing, setMissing] = useState(false);

  useEffect(() => {
    const stop = new AbortController();
    fetch(`/talk?with=${id}`, { signal: AbortSignal.any([stop.signal, AbortSignal.timeout(8000)]) })
      .then(async (res) => (res.ok ? res.json() as Promise<Person> : Promise.reject(await res.json().catch(() => ({})))))
      .then((body) => { setPerson(body); setLines(body.lines); setOpen(body.open); })
      .catch(() => stop.signal.aborted || setMissing(true));
    return () => stop.abort();
  }, [id]);

  const last = useRef(0);
  useEffect(() => { last.current = lines.at(-1)?.id ?? 0; }, [lines]);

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

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return setProblem("text");
    setSending(true);
    setProblem(undefined);
    const error = await fetch("/talk", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ with: id, text }) })
      .then(async (res) => (res.ok ? (await res.json() as { line: Line }).line : ((await res.json()) as { error: string }).error)).catch(() => "failed");
    setSending(false);
    if (typeof error !== "object") return setProblem(Object.hasOwn(problems, error) ? error : "failed");
    setLines((now) => (now.some((line) => line.id === error.id) ? now : [...now, error]));
    setText("");
  };

  if (missing) {
    return (
      <div className="page sections">
        <Opening title={["Not", "open"]} icon="lock" text={<p>This chat isn’t available. They may have messages switched off, or the address is wrong.</p>} actions={<Link href="/about" className={buttonVariants({ variant: "outline" })}>The team</Link>} />
      </div>
    );
  }

  return (
    <div className="page sections">
      <section className="grid items-center gap-8 md:grid-cols-[auto_minmax(0,1fr)]">
        {person
          ? (
            <>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={person.picture} alt="" width={96} height={96} className="size-24 rounded-full bg-card object-cover" />
              <div>
                <h1 className="text-section">{person.name}</h1>
                <p className="mt-3 max-w-[42ch] font-sub text-item text-pretty">{[person.pronouns, person.username && `@${person.username}`].filter(Boolean).join(" · ") || "A chat on this website."}</p>
              </div>
            </>
          )
          : <h1 className="text-section">Chat</h1>}
        <p className="md:col-start-2"><Link href="/chat" className="text-link">All chats</Link></p>
      </section>
      <section aria-live="polite" className="grid gap-4">
        {person && !lines.length && <p className="prose">Nothing here yet. Write the first line.</p>}
        {lines.map((line) => (
          <article key={line.id} className={line.mine ? "rounded-panel bg-card px-6 py-6 md:px-8" : "border-y px-1 py-6"}>
            <p className="font-bold">{line.mine ? "You" : person?.name ?? "Them"}<span className="ml-3 font-normal text-muted-foreground">{when.format(line.at)}</span></p>
            <p className="mt-2 max-w-[46ch] text-pretty whitespace-pre-wrap">{line.text}</p>
          </article>
        ))}
      </section>
      {person && (open ? (
        <form onSubmit={send} className="grid items-end gap-4 md:grid-cols-[minmax(0,36rem)_auto]">
          <div>
            <label htmlFor={field} className="font-bold">Your line</label>
            <textarea id={field} maxLength={1000} value={text} onChange={(e) => { setText(e.target.value); setProblem(undefined); }} placeholder="Write here. It stays on this website." className={`${box} mt-3 min-h-32`} />
          </div>
          <Button type="submit" disabled={sending}><Icon name="messages" />{sending ? "Sending…" : "Send"}</Button>
          <p role="alert" className="font-bold empty:hidden md:col-span-2">{problem && problems[problem]}</p>
        </form>
      ) : <p className="font-bold">They aren’t taking messages right now.</p>)}
    </div>
  );
}

/** Inbox, or one chat when the address names who it is with. */
export function ChatPage() {
  const me = useMe();
  const withId = idOf(useSearchParams().get("with"));
  const back = withId ? `/chat?with=${withId}` : "/chat";
  if (me.picture === undefined) {
    return (
      <div aria-busy="true" className="page sections">
        <Opening title={["Your", "chats"]} icon="messages" text={<p>Private conversations on this website.</p>} />
      </div>
    );
  }
  if (!me.name) {
    return (
      <div className="page sections">
        <Opening title={["Your", "chats"]} icon="messages" text={<p>Sign in with Discord to talk with someone on the team. The chat stays on this website.</p>} actions={<a href={`/login?to=${encodeURIComponent(back)}`} className={buttonVariants()}><Icon name="discord" />Log in with Discord</a>} />
      </div>
    );
  }
  return withId ? <Thread id={withId} /> : <Inbox />;
}
