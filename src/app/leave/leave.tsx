"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { problems } from "@/app/staff/staff-status";
import { BotCheck } from "@/components/bot-check";
import { Icon } from "@/components/icon";
import { Loading } from "@/components/loading";
import { Mentions } from "@/components/mentions";
import { Opening } from "@/components/opening";
import { SignInNote } from "@/components/privacy-note";
import { Button, buttonVariants } from "@/components/ui/button";
import { box } from "@/components/ui/field";
import { MentionField } from "@/components/ui/mention-field";
import { Missing, Pills, Required, Row } from "@/components/ui/question";
import { Select } from "@/components/ui/select";
import { addDays, daysProblem, kinds, lasts, maxLeave, period, reach, type Leave, type MyLeave } from "@/lib/leave";

// worker/index.js answers with one of these when it can't take the request.
const refusals: Record<string, React.ReactNode> = {
  signin: <>Your sign-in has ended. <a href="/login?to=/leave" className="underline underline-offset-4">Sign in again</a> and send it once more.</>,
  staff: "Only staff can ask for leave, and your roles changed. Reload the page.",
  closed: "Leave requests were just switched off. Ask an administrator.",
  answers: "Something isn’t filled in right. Check the days and your answers.",
  open: "You already have an open request. Reload the page to see it.",
  decided: "There’s already an answer to this request. Reload the page to see it.",
  busy: "That was too many tries in a short time. Wait a minute and try again.",
  check: "We don’t know yet that you’re not a bot. Finish the check above, then send it again.",
  failed: "We couldn’t send that. Wait a moment and try again.",
};

const send = (path: string, body: object): Promise<string | undefined> =>
  fetch(path, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) })
    .then(async (res) => (res.ok ? undefined : ((await res.json()) as { error: string }).error)).catch(() => "failed")
    .then((error) => (error && !Object.hasOwn(refusals, error) ? "failed" : error));

const date = `${box} min-h-14 rounded-full px-6`;

function RequestForm({ done }: { done: () => void }) {
  // The day it is where this person lives
  const [now] = useState(() => new Date().toLocaleDateString("sv-SE"));
  const [starts, setStarts] = useState("");
  const [ends, setEnds] = useState("");
  const [kind, setKind] = useState("");
  const [tried, setTried] = useState<{ days?: string; kind: boolean; reach: boolean }>();
  const [sending, setSending] = useState(false);
  const [problem, setProblem] = useState<string>();
  const [token, setToken] = useState<string>();
  const [tries, setTries] = useState(0);
  const days = daysProblem({ starts, ends });

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const missing = { days, kind: !kind, reach: !form.get("reach") };
    setTried(missing);
    const first = missing.days ? "starts" : missing.kind ? "kind" : missing.reach && "reach";
    if (first) return (first === "reach" ? e.currentTarget.querySelector<HTMLElement>("[name=reach]") : document.getElementById(first))?.focus();
    if (!token) return setProblem("check");
    setSending(true);
    setProblem(undefined);
    const error = await send("/leave/send", { starts, ends, kind, reach: form.get("reach"), text: form.get("text"), check: token });
    setSending(false);
    if (!error) return done();
    // Each check works once
    setTries((n) => n + 1);
    setProblem(error);
  };
  return (
    <form onSubmit={submit} onChange={(e) => tried?.reach && (e.target as HTMLElement).getAttribute("name") === "reach" && setTried({ ...tried, reach: false })} noValidate className="mt-6 md:mt-8">
      <div className="border-b">
        <div role="group" aria-labelledby="days-ask" className="grid gap-x-16 gap-y-4 border-t py-8 md:grid-cols-2">
          <div className="max-w-[34ch]">
            <p id="days-ask" className="text-item font-bold">When are you away?<Required /></p>
            <p className="mt-1 text-muted-foreground">For one day, choose the same day twice.</p>
          </div>
          <div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="starts" className="mb-2 block font-bold">First day</label>
                <input id="starts" type="date" required min={now} max={addDays(now, 365)} value={starts} aria-invalid={!!tried?.days && !!days || undefined} aria-describedby="days-missing"
                  onChange={(e) => { setStarts(e.target.value); if (!ends || ends < e.target.value) setEnds(e.target.value); }} className={date} />
              </div>
              <div>
                <label htmlFor="ends" className="mb-2 block font-bold">Last day</label>
                <input id="ends" type="date" required min={starts || now} value={ends} aria-invalid={!!tried?.days && !!days || undefined} aria-describedby="days-missing" onChange={(e) => setEnds(e.target.value)} className={date} />
              </div>
            </div>
            {!days && <p role="status" className="mt-3 text-muted-foreground">{lasts({ starts, ends })}, {period({ starts, ends })}</p>}
            <Missing id="days" show={!!tried?.days && !!days}>{days}</Missing>
          </div>
        </div>
        <Row id="kind" ask="Why do you need leave?">
          <Select id="kind" required placeholder="Choose a reason" value={kind} options={kinds.map((k) => ({ value: k, label: k }))} onChange={setKind} aria-invalid={(tried?.kind && !kind) || undefined} aria-describedby="kind-missing" />
          <Missing id="kind" show={!!tried?.kind && !kind}>Choose a reason.</Missing>
        </Row>
        <Row id="reach" ask="Can we reach you while you’re away?" group>
          <Pills id="reach" options={reach} />
          <Missing id="reach" show={!!tried?.reach}>Choose one.</Missing>
        </Row>
        <Row id="text" ask="Anything else we should know?" hint="Such as who takes over your work. Other staff may read this, so leave out private things such as your health." optional>
          <MentionField id="text" name="text" maxLength={maxLeave} aria-describedby="text-hint" className="min-h-32" />
        </Row>
      </div>
      <div className="mt-8 grid justify-items-start gap-5">
        <BotCheck key={tries} onToken={setToken} />
        <p role="alert" className="prose font-bold empty:hidden">{problem && refusals[problem]}</p>
        <Button type="submit" size="lg" disabled={sending}>{sending ? "Sending…" : "Send request"}</Button>
      </div>
    </form>
  );
}

const outcomes = {
  open: { icon: "pending", text: "Waiting for an answer." },
  approved: { icon: "check", text: "Approved." },
  denied: { icon: "close", text: "Denied." },
} as const;

function LeaveItem({ leave: l, done }: { leave: Leave; done: () => void }) {
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string>();
  const withdraw = async () => {
    setBusy(true);
    const error = await send("/leave/withdraw", { id: l.id });
    setBusy(false);
    setProblem(error);
    if (!error) done();
  };
  return (
    <li className="grid gap-x-16 gap-y-5 border-t py-6 md:grid-cols-2">
      <div className="flex items-start gap-4">
        <Icon name="event" className="size-8" />
        <div>
          <h3 className="text-item">{period(l)}</h3>
          <p>{lasts(l)}, {l.kind.toLowerCase()}</p>
        </div>
      </div>
      <div className="grid min-w-0 content-start justify-items-start gap-5">
        <p className="flex items-center gap-2 font-bold"><Icon name={outcomes[l.status].icon} /><span>{outcomes[l.status].text}</span></p>
        {l.text && <p className="prose wrap-anywhere whitespace-pre-wrap"><Mentions>{l.text}</Mentions></p>}
        {l.answer && <div><p className="text-base text-muted-foreground">Answer</p><p className="prose wrap-anywhere whitespace-pre-wrap"><Mentions>{l.answer}</Mentions></p></div>}
        {l.status === "open" && <Button variant="outline" disabled={busy} onClick={withdraw}>Withdraw</Button>}
        <p role="alert" className="font-bold empty:hidden">{problem && refusals[problem]}</p>
      </div>
    </li>
  );
}

/** Where staff ask for leave and see the answer. Who counts as staff is decided by worker/bot/leave.ts. */
export function LeavePage() {
  const [state, setState] = useState<{ mine?: MyLeave; problem?: string | null }>();
  const [turn, setTurn] = useState(0);
  const reload = () => setTurn((n) => n + 1);

  useEffect(() => {
    const stop = new AbortController();
    fetch("/leave/me", { signal: AbortSignal.any([stop.signal, AbortSignal.timeout(15000)]) })
      .then((res) => (res.ok ? (res.json() as Promise<MyLeave>) : Promise.reject()))
      .then((mine) => ({ mine, problem: mine.name ? null : new URLSearchParams(location.search).get("problem") }))
      .catch(() => ({ problem: "ours" }))
      .then((next) => stop.signal.aborted || setState(next));
    return () => stop.abort();
  }, [turn]);

  if (!state) return <Loading className="min-h-[70svh]" />;
  const { mine, problem } = state;
  const signIn = <><a href="/login?to=/leave" className={buttonVariants({ size: "lg" })}><Icon name="discord" />Continue with Discord</a><SignInNote /></>;
  const open = mine?.leave.some((l) => l.status === "open");
  return (
    <div className="page sections">
      {problem && Object.hasOwn(problems, problem) ? (
        <Opening title={["That", "didn’t", "work"]} icon="error" text={<p>{problems[problem]}</p>} actions={mine ? signIn : <Button size="lg" onClick={() => location.reload()}>Try again</Button>} />
      ) : !mine?.name ? (
        <Opening title={["Staff", "leave"]} icon="event" text={<p>Are you on our staff team and do you need some time off? Sign in to ask for it.</p>} actions={signIn} />
      ) : !mine.staff ? (
        <Opening title={["Staff", "only"]} icon="lock" text={<p>You’re signed in as {mine.name}, but this account isn’t on our staff team. If it should be, ask an administrator.</p>} actions={<Link href="/" className={buttonVariants({ size: "lg" })}>Go to the home page</Link>} />
      ) : (
        <>
          <Opening title={["Staff", "leave"]} icon="event" text={<p>{!mine.on ? "Leave requests are switched off right now. Ask an administrator if you need time off." : open ? "Your request was sent. You see the answer here, and our bot messages you too." : "Need some time off? Tell us when and why. You see the answer here, and our bot messages you too."}</p>} />
          {mine.on && !open && (
            <section>
              <h2 className="text-section">New request</h2>
              <RequestForm done={() => { reload(); scrollTo(0, 0); }} />
            </section>
          )}
          {mine.leave.length > 0 && (
            <section>
              <h2 className="text-section">Your requests</h2>
              <ul className="mt-6 border-b md:mt-8">{mine.leave.map((l) => <LeaveItem key={l.id} leave={l} done={reload} />)}</ul>
            </section>
          )}
        </>
      )}
      {mine?.name && (
        <p className="flex flex-wrap items-center gap-x-6 border-t pt-4">
          Signed in as {mine.name}.
          <a href="/logout?to=/leave" className="text-link">Sign out</a>
          <Link href="/privacy#your-data" className="text-link">Get or delete your data</Link>
        </p>
      )}
    </div>
  );
}
