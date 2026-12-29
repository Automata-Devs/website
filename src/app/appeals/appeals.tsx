"use client";

import Link from "next/link";
import { useCallback, useEffect, useId, useState } from "react";
import { when } from "@/app/dashboard/ask";
import { problems } from "@/app/staff/staff-status";
import { BotCheck } from "@/components/bot-check";
import { Icon } from "@/components/icon";
import { useShown } from "@/components/loading";
import { Mentions } from "@/components/mentions";
import { Opening } from "@/components/opening";
import { SignInNote } from "@/components/privacy-note";
import { Rows, type Row } from "@/components/rows";
import { Button, buttonVariants } from "@/components/ui/button";
import { MentionField } from "@/components/ui/mention-field";
import { HeroSkeleton } from "@/components/ui/states";
import { maxAppeal, type Mine } from "@/lib/appeals";
import { textOf } from "@/lib/format";
import type { IconName } from "@/lib/icons";

type Case = Mine["cases"][number];

const steps: Row[] = [
  { icon: "discord", title: "Sign in", text: "Use the Discord account that was moderated. This also works when you were kicked or banned." },
  { icon: "edit", title: "Say why", text: "Choose the decision and tell us why you think it’s wrong. You can appeal each one once." },
  { icon: "messages", title: "Your answer", text: "Staff look at it again. The answer is on this page. If you’re still in the server, our bot messages you too." },
];

const kinds: Record<string, { icon: IconName; title: string }> = {
  warn: { icon: "error", title: "Warning" },
  timeout: { icon: "clock", title: "Timeout" },
  kick: { icon: "logout", title: "Kick" },
  ban: { icon: "blocked", title: "Ban" },
};
const kindOf = (kind: string) => kinds[kind] ?? { icon: "error" as const, title: "Decision" };

// worker/index.js answers with one of these when it can't take the appeal.
const refusals: Record<string, React.ReactNode> = {
  signin: <>Your sign-in has ended. Copy your text, <a href="/login?to=/appeals" className="underline underline-offset-4">sign in again</a> and send it once more.</>,
  answers: "Write why you think it’s wrong.",
  appealed: "You already appealed this, or it no longer exists. Reload the page to see how it is now.",
  busy: "That was too many tries in a short time. Your text is still here, so wait a minute and try again.",
  check: "We don’t know yet that you’re not a bot. Finish the check above, then send it again.",
  failed: "We couldn’t send your appeal. Your text is still here, so wait a moment and try again.",
};

function AppealForm({ id, done }: { id: number; done: () => void }) {
  const field = useId();
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [problem, setProblem] = useState<string>();
  const [token, setToken] = useState<string>();
  const [tries, setTries] = useState(0);
  const onToken = useCallback((value?: string) => {
    setToken(value);
    if (value) setProblem((now) => (now === "check" ? undefined : now));
  }, []);
  if (!open) return <div><Button variant="outline" onClick={() => setOpen(true)}>Appeal this</Button></div>;

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    if (sending) return;
    if (!text.trim()) return setProblem("answers");
    if (!token) return setProblem("check");
    setSending(true);
    setProblem(undefined);
    const error = await fetch("/appeals/send", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ id, text, check: token }) })
      .then(async (res) => (res.ok ? undefined : ((await res.json().catch(() => ({}))) as { error?: string }).error ?? "failed")).catch(() => "failed");
    setSending(false);
    if (error) {
      setTries((n) => n + 1);
      return setProblem(Object.hasOwn(refusals, error) ? error : "failed");
    }
    done();
  };
  return (
    <form onSubmit={send} noValidate className="grid gap-4">
      <div>
        <label htmlFor={field} className="font-bold">Why is this decision wrong?</label>
        <p id={`${field}-hint`} className="text-base text-muted-foreground">Only staff read this. You can send it once, so tell us everything.</p>
        <MentionField id={field} autoFocus placeholder="" required maxLength={maxAppeal} aria-describedby={`${field}-hint ${field}-problem`} aria-invalid={problem === "answers" || undefined} value={text} onChange={(e) => { setText(e.target.value); if (problem === "answers") setProblem(undefined); }}
          className="mt-2 min-h-32" />
      </div>
      <BotCheck key={tries} onToken={onToken} />
      <p id={`${field}-problem`} role="alert" className="flex items-center gap-2 font-bold empty:hidden">{problem && <><Icon name="error" className="size-5 shrink-0" /><span>{refusals[problem] ?? refusals.failed}</span></>}</p>
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
        <Button type="submit" loading={sending}>Send appeal</Button>
        <button type="button" disabled={sending} onClick={() => setOpen(false)} className="text-link cursor-pointer">Cancel</button>
      </div>
    </form>
  );
}

const outcomes = {
  open: { icon: "pending", text: "Staff are looking at your appeal." },
  accepted: { icon: "check", text: "Your appeal was accepted. This decision was taken back." },
  denied: { icon: "close", text: "Your appeal was denied. This decision stays." },
} as const;
const outcomeOf = (status: string) => outcomes[status as keyof typeof outcomes] ?? { icon: "pending" as const, text: textOf(status, "The appeal was updated.") };

const Quote = ({ title, children }: { title: string; children: string }) => (
  <div className="min-w-0">
    <p className="text-base text-muted-foreground">{title}</p>
    <p className="prose wrap-anywhere whitespace-pre-wrap"><Mentions>{textOf(children, "Nothing written.")}</Mentions></p>
  </div>
);

const CaseItem = ({ item: { id, kind, reason, by, until, at, appeal }, done }: { item: Case; done: () => void }) => {
  const look = kindOf(kind);
  const outcome = appeal ? outcomeOf(appeal.status) : undefined;
  return (
    <li className="grid gap-x-16 gap-y-5 border-t py-6 md:grid-cols-2">
      <div className="flex min-w-0 items-start gap-4">
        <Icon name={look.icon} className="size-8" />
        <div className="min-w-0">
          <h3 className="text-item">{look.title}</h3>
          <p className="wrap-anywhere">By <b className="font-bold">{textOf(by, "someone Discord no longer knows")}</b>{at && `, ${when(at)}`}</p>
          {(until || kind === "ban") && <p className="text-muted-foreground">{until ? `Until ${when(until)}` : "No end date"}</p>}
        </div>
      </div>
      <div className="grid min-w-0 content-start gap-5">
        {reason ? <Quote title="Reason">{reason}</Quote> : <p className="text-muted-foreground">No reason was given.</p>}
        {appeal && outcome ? (
          <>
            <Quote title="Your appeal">{appeal.text}</Quote>
            <p className="flex items-center gap-2 font-bold"><Icon name={outcome.icon} className="size-5 shrink-0" /><span className="min-w-0 wrap-anywhere">{outcome.text}</span></p>
            {appeal.answer && <Quote title="Answer from staff">{appeal.answer}</Quote>}
          </>
        ) : <AppealForm id={id} done={done} />}
      </div>
    </li>
  );
};

/** Where someone sees the moderation on them and appeals it. Shows a skeleton until it knows who is signed in. */
export function AppealsPage() {
  const [state, setState] = useState<{ mine?: Mine; problem?: string | null }>();
  const [turn, setTurn] = useState(0);
  const shown = useShown(!state);

  useEffect(() => {
    const stop = new AbortController();
    fetch("/appeals/me", { signal: AbortSignal.any([stop.signal, AbortSignal.timeout(15000)]) })
      .then(async (res) => {
        if (!res.ok) throw new Error(`appeals ${res.status}`);
        return res.json() as Promise<Mine>;
      })
      .then((mine) => ({ mine, problem: mine.name ? null : new URLSearchParams(location.search).get("problem") }))
      .catch(() => ({ problem: "ours" }))
      .then((next) => stop.signal.aborted || setState(next));
    return () => stop.abort();
  }, [turn]);

  const retry = () => { setState(undefined); setTurn((n) => n + 1); };
  if (!state) {
    return (
      <div aria-busy="true" className="page sections">
        <HeroSkeleton show={shown} label="Checking your moderation cases…" />
      </div>
    );
  }
  const { mine, problem } = state;
  const cases = Array.isArray(mine?.cases) ? mine.cases : [];
  const signIn = <><a href="/login?to=/appeals" className={buttonVariants({ size: "lg" })}><Icon name="discord" />Continue with Discord</a><SignInNote /></>;
  return (
    <div aria-busy={!state} className="page sections">
      {problem && Object.hasOwn(problems, problem) ? (
        <Opening title={["That", "didn’t", "work"]} icon="error" text={<p>{problems[problem]}</p>} actions={<Button size="lg" onClick={retry}>Try again</Button>} />
      ) : !mine?.name ? (
        <>
          <Opening title={["Appeal a", "decision"]} icon="gavel" text={<p>Were you warned, timed out, kicked or banned in our Discord server, and do you think that was wrong? Ask us to look at it again.</p>} actions={signIn} />
          <section>
            <h2 className="reveal text-section">How it works</h2>
            <Rows items={steps} />
          </section>
        </>
      ) : !cases.length ? (
        <Opening title={["Nothing", "to appeal"]} icon="success" text={<p>There are no warnings, timeouts, kicks or bans on your account from the last year.</p>} actions={<Link href="/" className={buttonVariants({ size: "lg" })}>Go to the home page</Link>} />
      ) : (
        <>
          <Opening title={["Appeal a", "decision"]} icon="gavel" text={<p>These are the decisions about you in our Discord server. If one is wrong, tell us why and staff look at it again.</p>} />
          <section>
            <h2 className="reveal text-section">About you</h2>
            <ul className="mt-6 border-b md:mt-8">{cases.map((c) => <CaseItem key={c.id} item={c} done={() => setTurn((n) => n + 1)} />)}</ul>
          </section>
        </>
      )}
      {mine?.name && (
        <p className="flex flex-wrap items-center gap-x-6 gap-y-2 border-t pt-4">
          <span className="min-w-0 wrap-anywhere">Signed in as {mine.name}.</span>
          <a href="/logout?to=/appeals" className="text-link">Sign out</a>
          <Link href="/privacy#your-data" className="text-link">Get or delete your data</Link>
        </p>
      )}
    </div>
  );
}
