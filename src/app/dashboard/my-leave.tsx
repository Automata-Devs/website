"use client";

import { useState } from "react";
import { useShown } from "@/components/loading";
import { BotCheck } from "@/components/bot-check";
import { Icon } from "@/components/icon";
import { Mentions } from "@/components/mentions";
import { Button } from "@/components/ui/button";
import { box } from "@/components/ui/field";
import { MentionField } from "@/components/ui/mention-field";
import { Missing, Pills, Required, Row } from "@/components/ui/question";
import { Select } from "@/components/ui/select";
import { Empty, FormSkeleton, Problem } from "@/components/ui/states";
import { toast } from "@/components/ui/toast";
import { textOf } from "@/lib/format";
import { addDays, daysProblem, kinds, lasts, maxLeave, period, reach, type Leave, type MyLeave } from "@/lib/leave";
import { post, Status, useAnswer } from "./ask";
import { Glide } from "./motion";

// worker/index.js answers with one of these when it can't take the request. post() knows the others.
const refusals: Record<string, string> = {
  staff: "Only staff can ask for leave, and your roles changed. Reload the page.",
  closed: "Leave requests were just switched off. Ask an administrator.",
  answers: "Something isn’t filled in right. Check the days and your answers.",
  open: "You already have an open request. Reload the page to see it.",
  decided: "There’s already an answer to this request. Reload the page to see it.",
  busy: "That was too many tries in a short time. Wait a minute and try again.",
  check: "We don’t know yet that you’re not a bot. Finish the check above the button, then send it again.",
};

/** Whether it worked. If not, a toast says why. */
const send = async (path: string, body: object, ok: string) => {
  const answer = await post<{ ok: true }>(path, body);
  if (!("error" in answer)) return !!toast.ok(ok);
  toast.error((typeof answer.error === "string" && refusals[answer.error]) || answer.error);
  return false;
};

const date = `${box} min-h-14 rounded-full px-6`;

function RequestForm({ done }: { done: () => void }) {
  // The day it is where this person lives
  const [now] = useState(() => new Date().toLocaleDateString("sv-SE"));
  const [starts, setStarts] = useState("");
  const [ends, setEnds] = useState("");
  const [kind, setKind] = useState("");
  const [tried, setTried] = useState<{ days?: string; kind: boolean; reach: boolean }>();
  const [sending, setSending] = useState(false);
  const [token, setToken] = useState<string>();
  const [tries, setTries] = useState(0);
  const days = daysProblem({ starts, ends });

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (sending) return;
    const form = new FormData(e.currentTarget);
    const missing = { days, kind: !kind, reach: !form.get("reach") };
    setTried(missing);
    const first = missing.days ? "starts" : missing.kind ? "kind" : missing.reach && "reach";
    if (first) return (first === "reach" ? e.currentTarget.querySelector<HTMLElement>("[name=reach]") : document.getElementById(first))?.focus();
    if (!token) return toast.error(refusals.check);
    setSending(true);
    const sent = await send("/leave/send", { starts, ends, kind, reach: form.get("reach"), text: form.get("text"), check: token }, "Request sent");
    setSending(false);
    if (sent) return done();
    // Each check works once
    setTries((n) => n + 1);
  };
  return (
    <form onSubmit={submit} onChange={(e) => tried?.reach && (e.target as HTMLElement).getAttribute("name") === "reach" && setTried({ ...tried, reach: false })} noValidate className="mt-6">
      <div className="border-b">
        <div role="group" aria-labelledby="days-ask" className="grid gap-x-16 gap-y-4 border-t py-8 md:grid-cols-2">
          <div className="max-w-[34ch]">
            <p id="days-ask" className="text-item font-bold">When are you away?<Required /></p>
            <p className="mt-1 text-muted-foreground">For one day, choose the same day twice.</p>
          </div>
          <div className="min-w-0">
            <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-1 xl:grid-cols-2">
              <div className="min-w-0">
                <label htmlFor="starts" className="mb-2 block font-bold">First day</label>
                <input id="starts" type="date" required min={now} max={addDays(now, 365)} value={starts} aria-invalid={!!tried?.days && !!days || undefined} aria-describedby="days-missing"
                  onChange={(e) => { setStarts(e.target.value); if (!ends || ends < e.target.value) setEnds(e.target.value); }} className={date} />
              </div>
              <div className="min-w-0">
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
        <Button type="submit" size="lg" loading={sending}>Send request</Button>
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
  const withdraw = async () => {
    if (busy) return;
    setBusy(true);
    const gone = await send("/leave/withdraw", { id: l.id }, "Request withdrawn");
    setBusy(false);
    if (gone) done();
  };
  const outcome = outcomes[l.status] ?? { icon: "pending" as const, text: textOf(l.status, "Status unknown") };
  return (
    <li className="grid gap-x-16 gap-y-5 border-t py-6 md:grid-cols-2">
      <div className="flex min-w-0 items-start gap-4">
        <Icon name="event" className="size-8" />
        <div className="min-w-0">
          <h3 className="text-item wrap-anywhere">{period(l)}</h3>
          <p className="wrap-anywhere">{lasts(l)}, {textOf(l.kind, "Leave request").toLowerCase()}</p>
        </div>
      </div>
      <div className="grid min-w-0 content-start justify-items-start gap-5">
        <p key={l.status} className="swap flex items-center gap-2 font-bold"><Icon name={outcome.icon} /><span>{outcome.text}</span></p>
        {l.text && <p className="prose wrap-anywhere whitespace-pre-wrap"><Mentions>{l.text}</Mentions></p>}
        {l.answer && <div className="min-w-0"><p className="text-base text-muted-foreground">Answer</p><p className="prose wrap-anywhere whitespace-pre-wrap"><Mentions>{l.answer}</Mentions></p></div>}
        {l.status === "open" && <Button variant="outline" loading={busy} onClick={withdraw}>Withdraw</Button>}
      </div>
    </li>
  );
}

/** Where staff ask for leave and see the answer. Who counts as staff is decided by worker/bot/leave.ts. */
export function MyLeavePage() {
  const { data, error, reload } = useAnswer<MyLeave>("/leave/me");
  const pending = !data && !error;
  const shown = useShown(pending);
  if (pending || shown) return <FormSkeleton show={shown} rows={4} label="Loading your leave requests…" />;
  if (!data) return <Problem title="Your leave requests didn’t load" text={error} onRetry={reload} reference />;
  const { on, leave } = data;
  const open = leave.some((l) => l.status === "open");
  return (
    <div className="grid grid-cols-1 gap-16">
      {error && <Status note={{ ok: false, text: error }} onRetry={reload} />}
      {!on ? (
        <Empty icon="lock" title="Leave requests are switched off" text="Ask an administrator if you need time off." />
      ) : !open && (
        <section>
          <h2 className="text-section">New request</h2>
          <RequestForm done={() => { reload(); scrollTo(0, 0); }} />
        </section>
      )}
      {leave.length > 0 ? (
        <section>
          <h2 className="text-section">Your requests</h2>
          <Glide as="ul" className="mt-6 border-b">{leave.map((l) => <LeaveItem key={l.id} leave={l} done={reload} />)}</Glide>
        </section>
      ) : on && !open ? (
        <Empty icon="event" title="No leave requests yet" text="When you ask for leave, it shows here with the answer from the team. You can also ask with /loa request in Discord." />
      ) : null}
    </div>
  );
}
