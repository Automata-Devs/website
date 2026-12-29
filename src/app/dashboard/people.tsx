"use client";

import { Accordion } from "@base-ui/react/accordion";
import { AlertDialog } from "@base-ui/react/alert-dialog";
import { CSPProvider } from "@base-ui/react/csp-provider";
import { useId, useState } from "react";
import { Icon } from "@/components/icon";
import { useShown, Ring } from "@/components/loading";
import { Star } from "@/components/logo";
import { Mentions } from "@/components/mentions";
import { Button, buttonVariants, choiceVariants } from "@/components/ui/button";
import { box, cover, Tick } from "@/components/ui/field";
import { Empty, Problem, RowsSkeleton, Skeleton } from "@/components/ui/states";
import type { ShownCase } from "@/lib/appeals";
import { fileSize, questionNamed } from "@/lib/application";
import { dateOf, textOf } from "@/lib/format";
import { MentionField } from "@/components/ui/mention-field";
import { toast } from "@/components/ui/toast";
import type { Action, Answers, Application, Applications, Banned, Bans, Can, Case, Dashboard, Members, Person, Scan } from "@/lib/dashboard";
import { Numbers, post, Status, useAnswer, when } from "./ask";
import { Glide, Swap } from "./motion";
import { rolesOf, Select } from "./setting";

type Server = Dashboard["server"];

/** Sends one action at a time and says how it went. `running` is the key of the button that waits, so only that one shows the ring. */
export function useAct(done: () => void) {
  const [busy, setBusy] = useState(false);
  const [running, setRunning] = useState<string>();
  const act = async (action: Action, key?: string) => {
    if (busy) return;
    setBusy(true);
    setRunning(key ?? action.do);
    const sending = post<{ ok: true; text: string }>("/dashboard/act", action);
    const id = toast.busy("One moment…");
    const answer = await sending;
    setBusy(false);
    setRunning(undefined);
    if ("error" in answer) return toast.error(answer.error, { id });
    toast.ok(answer.text, { id });
    done();
  };
  return { act, busy, running };
}

/** A button for something that can't simply be undone: a pop-up asks once more. */
export function Sure({ children, ask, small, className, disabled, loading, onClick }: { children: React.ReactNode; ask: string; small?: boolean; className?: string; disabled: boolean; loading?: boolean; onClick: () => void }) {
  return (
    // The pop-up would otherwise bring its own <style>, which our security headers block.
    <CSPProvider disableStyleElements>
      <AlertDialog.Root>
        <AlertDialog.Trigger
          disabled={disabled || loading}
          render={small
            ? <button type="button" className="text-link cursor-pointer" />
            : <Button type="button" variant="outline" className={className} loading={loading} />}
        >{children}</AlertDialog.Trigger>
        <AlertDialog.Portal>
          <AlertDialog.Backdrop className="fixed inset-0 z-50 bg-foreground/40 transition-opacity duration-200 ease-glide data-ending-style:opacity-0 data-starting-style:opacity-0" />
          <AlertDialog.Popup className="fixed top-1/2 left-1/2 z-50 w-[min(28rem,calc(100vw-2rem))] -translate-1/2 rounded-panel border-2 border-foreground bg-background p-6 text-foreground outline-none transition-[opacity,scale] duration-200 ease-glide data-ending-style:scale-97 data-ending-style:opacity-0 data-starting-style:scale-97 data-starting-style:opacity-0">
            <AlertDialog.Title className="text-item wrap-anywhere">{ask}</AlertDialog.Title>
            <div className="mt-6 flex flex-wrap items-center justify-end gap-3">
              <AlertDialog.Close render={<Button type="button" variant="outline" />}>Cancel</AlertDialog.Close>
              <AlertDialog.Close render={<Button type="button" disabled={disabled} loading={loading} />} onClick={onClick}>Yes</AlertDialog.Close>
            </div>
          </AlertDialog.Popup>
        </AlertDialog.Portal>
      </AlertDialog.Root>
    </CSPProvider>
  );
}

export const Item = ({ value, title, about, side, children }: { value: string; title: React.ReactNode; about: string; side?: string; children: React.ReactNode }) => (
  <Accordion.Item value={value} className="border-t">
    <Accordion.Header render={<h2 />}>
      <Accordion.Trigger className="group flex w-full cursor-pointer items-center gap-4 py-4 text-left">
        <span className="min-w-0 flex-1">
          <span className="block text-item wrap-anywhere">{title}</span>
          <span className="block text-base font-normal tracking-normal text-muted-foreground wrap-anywhere">{about}</span>
        </span>
        {side && <span className="max-w-[40%] shrink-0 text-right text-base font-normal tracking-normal wrap-anywhere"><Swap>{side}</Swap></span>}
        <Star className="size-6 shrink-0 transition-[rotate,scale] duration-350 ease-glide group-aria-expanded:scale-140 group-aria-expanded:rotate-90" />
      </Accordion.Trigger>
    </Accordion.Header>
    <Accordion.Panel className="h-(--accordion-panel-height) overflow-hidden transition-[height] duration-350 ease-glide data-ending-style:h-0 data-starting-style:h-0">
      {/* Room for the outlines, which the closing panel would cut off. */}
      <div className="grid gap-6 px-2 pt-2 pb-8">{children}</div>
    </Accordion.Panel>
  </Accordion.Item>
);

export const Reason = ({ title = "Reason", value, hint, max, onChange }: { title?: string; value: string; hint: string; max: number; onChange: (value: string) => void }) => {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="font-bold">{title}</label>
      <p id={`${id}-hint`} className="text-base text-muted-foreground">{hint}</p>
      <MentionField id={id} aria-describedby={`${id}-hint`} maxLength={max} value={value} onChange={(e) => onChange(e.target.value)} className="mt-2 max-h-[40svh]" />
    </div>
  );
};

const Choice = ({ label, ...props }: { label: string } & Omit<React.ComponentProps<typeof Select>, "id">) => {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="mb-2 block font-bold">{label}</label>
      <Select id={id} {...props} />
    </div>
  );
};

/* ---- Applications ---- */

export const decisions: Record<string, string> = { approved: "Approved", denied: "Denied", blacklisted: "Denied for good", fired: "Left the team", fired_blocked: "Removed for good" };
const decisionName = (decision: string | null | undefined) => (decision ? decisions[decision] ?? textOf(decision, "Decided") : "Open");

function Decide({ application, can, give, server, done }: { application: Application; can: Can; give: string[]; server: Server; done: () => void }) {
  const [role, setRole] = useState("");
  const [reason, setReason] = useState("");
  const { act, busy, running } = useAct(done);
  if (application.decision) return null;
  if (!can.decide) return <p className="text-muted-foreground">You need the Manage Server permission in Discord to decide.</p>;
  const more = { application: application.id, reason };
  return (
    <div className="grid gap-5 border-t pt-6">
      {can.approve && <Choice label="Role when approved" placeholder="Choose a role" options={rolesOf(server).filter((r) => give.includes(r.value))} value={role} onChange={setRole} />}
      <Reason value={reason} max={1000} hint="Optional. The applicant reads it in the message from the bot." onChange={setReason} />
      <div className="flex flex-wrap items-center gap-3">
        {can.approve && <Button type="button" loading={running === "approve"} disabled={busy || !role} onClick={() => act({ do: "approve", role, ...more }, "approve")}>Approve</Button>}
        <Button type="button" variant="outline" loading={running === "deny"} disabled={busy} onClick={() => act({ do: "deny", again: true, ...more }, "deny")}>Deny</Button>
        <Sure disabled={busy} loading={running === "deny-forever"} ask="They can never apply again?" onClick={() => act({ do: "deny", again: false, ...more }, "deny-forever")}>Deny for good</Sure>
      </div>
    </div>
  );
}

/** Works for every application, also after a decision. */
function Remove({ application: { id, name, decision }, done }: { application: Application; done: () => void }) {
  const { act, busy, running } = useAct(done);
  return (
    <div className="grid gap-3 border-t pt-6">
      <p className="text-base text-muted-foreground wrap-anywhere">Removing deletes the application with its answers and files. {textOf(name, "The applicant")} can then apply again{decision === "approved" && ", and loses the staff role from this application"}.</p>
      <div><Sure disabled={busy} loading={running === "remove"} ask="Remove it? This can’t be undone." onClick={() => act({ do: "remove", application: id }, "remove")}>Remove application</Sure></div>
    </div>
  );
}

export function AnswerList({ id }: { id: string }) {
  const { data, error, reload } = useAnswer<Answers>(`/dashboard/applications?id=${encodeURIComponent(id)}`, false);
  const pending = !data && !error;
  const shown = useShown(pending);
  if (pending || shown) {
    return (
      <Skeleton show={shown} label="Loading the answers…">
        <div className="grid gap-4">
          {[0, 1, 2].map((i) => (
            <div key={i} className="grid gap-2 md:grid-cols-[14rem_1fr] md:gap-x-16">
              <span className="block h-5 w-32 rounded-full bg-card" />
              <div className="grid gap-2">
                <span className="block h-5 w-4/5 rounded-full bg-card" />
                {i === 1 && <span className="block h-5 w-3/5 rounded-full bg-card" />}
              </div>
            </div>
          ))}
        </div>
      </Skeleton>
    );
  }
  if (!data) return <Problem compact title="The answers didn’t load" text={error} onRetry={reload} />;
  if (!data.answers) {
    return <Empty compact icon="search" title="The answers aren’t available" text="They aren’t in the staff channel anymore, or the bot can’t read that channel." />;
  }
  if (!data.answers.length && !data.files?.length) {
    return <Empty compact icon="apply" title="No answers were saved" text="This application came in without answers or files." />;
  }
  return (
    <dl className="grid gap-4">
      {data.answers.map(({ name, value }) => {
        const question = questionNamed(name);
        const options = question?.options && question.options.length <= 8 ? question.options : undefined;
        const title = textOf(name, "Question");
        const answer = textOf(value, "No answer given");
        return (
          <div key={name} className="grid gap-x-16 md:grid-cols-[14rem_1fr]">
            <dt className="font-bold wrap-anywhere">{title}</dt>
            <dd className="min-w-0 wrap-anywhere whitespace-pre-wrap">
              {options ? (
                <ul aria-label={`${question!.ask}: ${answer}`} className="grid gap-2">
                  {options.map((o) => {
                    const chosen = o === value;
                    return (
                      <li key={o} className={`flex items-center gap-3 ${chosen ? "" : "text-muted-foreground"}`}>
                        <span aria-hidden className={`grid size-5 shrink-0 place-items-center rounded-full border-2 ${chosen ? "border-foreground" : "border-muted-foreground"}`}>
                          <span className={`size-2.5 rounded-full bg-foreground ${chosen ? "" : "scale-0"}`} />
                        </span>
                        <span className={`min-w-0 wrap-anywhere ${chosen ? "font-bold" : ""}`}>{o}{chosen && <span className="sr-only"> (chosen)</span>}</span>
                      </li>
                    );
                  })}
                </ul>
              ) : <Mentions>{answer}</Mentions>}
            </dd>
          </div>
        );
      })}
      {data.files && data.files.length > 0 && (
        <div className="grid gap-x-16 md:grid-cols-[14rem_1fr]">
          <dt className="font-bold">Files</dt>
          <dd className="min-w-0">
            <ul className="grid gap-2">{data.files.map(({ name, size, url }) => <li key={url} className="wrap-anywhere"><a href={url} target="_blank" rel="noreferrer" className="text-link">{textOf(name, "File")}</a> ({fileSize(size)})</li>)}</ul>
            <p className="mt-2 text-base text-muted-foreground">These come from the applicant, so only open what you expect.</p>
          </dd>
        </div>
      )}
    </dl>
  );
}

function ScanButton({ done }: { done: (scans: Scan[]) => void }) {
  const [busy, setBusy] = useState(false);
  const scan = async () => {
    if (busy) return;
    setBusy(true);
    const id = toast.busy("The AI is reading the open applications…");
    const answer = await post<{ ok: true; text: string; scans?: Scan[] }>("/dashboard/act", { do: "scan" } satisfies Action);
    setBusy(false);
    if ("error" in answer) return toast.error(answer.error, { id });
    toast.ok(answer.text, { id });
    done(answer.scans ?? []);
  };
  return (
    <div className="grid gap-2">
      <div><Button type="button" variant="outline" loading={busy} onClick={scan}>Scan open applications with the AI</Button></div>
      <p className="text-base text-muted-foreground">The AI reads the answers of up to 5 open applications and says whether they look good enough. It decides nothing.</p>
    </div>
  );
}

/** Another edit after the first one needs a request with a reason, which staff here can allow or decline. */
function EditAsk({ application, done }: { application: Application; done: () => void }) {
  const { act, busy, running } = useAct(done);
  const request = application.editRequest;
  if (!request) return null;
  return (
    <div className="grid gap-3 rounded-panel border-2 border-foreground p-4">
      <p className="font-bold wrap-anywhere">{textOf(application.name, "The applicant")} wants to edit the application again.</p>
      <p className="text-muted-foreground wrap-anywhere">Their reason: “<Mentions>{textOf(request.reason, "No reason given")}</Mentions>”</p>
      <div className="flex flex-wrap items-center gap-3">
        <Button type="button" loading={running === "allowEdit"} disabled={busy} onClick={() => act({ do: "allowEdit", application: application.id }, "allowEdit")}>Allow one edit</Button>
        <Button type="button" variant="outline" loading={running === "denyEdit"} disabled={busy} onClick={() => act({ do: "denyEdit", application: application.id }, "denyEdit")}>Decline</Button>
      </div>
    </div>
  );
}

export function ApplicationsPage({ server }: { server: Server }) {
  const [page, setPage] = useState(0);
  const [scans, setScans] = useState<Scan[]>([]);
  const { data, error, of, reload, refreshing } = useAnswer<Applications>(`/dashboard/applications?page=${page}`);
  const pending = !data && !error;
  const shown = useShown(pending);
  if (pending || shown) return <RowsSkeleton show={shown} rows={4} label="Loading applications…" />;
  if (!data) return <Problem title="The applications didn’t load" text={error} onRetry={reload} reference />;
  const { applications, more, can, give } = data;
  if (!applications.length && !page) {
    return (
      <Empty
        icon="apply"
        title="No applications yet"
        text="When someone applies for staff, their application shows here. New ones appear by themselves while you have this page open."
      />
    );
  }
  const found = new Map(scans.map((scan) => [scan.id, scan]));
  const stale = refreshing && !!data;
  return (
    <section aria-busy={refreshing || undefined} className="grid grid-cols-1 gap-6">
      <ScanButton done={setScans} />
      {scans.length > 0 && (
        <ul className="grid gap-3">
          {scans.map((scan) => (
            <li key={scan.id} className="border-t pt-3">
              <p className="font-bold wrap-anywhere">{textOf(scan.name, "Applicant")} · {textOf(scan.said, "No answer")}</p>
              <p className="text-muted-foreground wrap-anywhere">{textOf(scan.role, "Role")}. {textOf(scan.summary, "No summary.")}</p>
            </li>
          ))}
        </ul>
      )}
      {error && <Status note={{ ok: false, text: error }} onRetry={reload} />}
      {!applications.length ? (
        <Empty icon="apply" title="No more applications" text="You reached the end of the list." action={<Button variant="outline" onClick={() => setPage(0)}>Back to the newest</Button>} />
      ) : (
        <Accordion.Root multiple className={`border-b transition-opacity ${stale ? "opacity-60" : ""}`}>
          <Glide of={of}>{applications.map((a) => (
            <Item key={a.id} value={a.id} title={textOf(a.name, "Unknown applicant")} about={`Applied ${when(a.at)}${a.edits > 0 ? ` · Edited ${a.edits} time${a.edits === 1 ? "" : "s"}` : ""}`} side={decisionName(a.decision)}>
              {a.decision && <p className="wrap-anywhere">{decisionName(a.decision)}{a.role && ` as ${a.role}`}{a.by && ` by ${a.by}`}.</p>}
              {found.get(a.id) && <p className="wrap-anywhere"><strong>{textOf(found.get(a.id)!.said, "No answer")}.</strong> {textOf(found.get(a.id)!.summary, "No summary.")}</p>}
              <AnswerList id={a.id} />
              {!a.decision && <EditAsk application={a} done={reload} />}
              <div><a href={`#chat=${encodeURIComponent(a.id)}`} className={`${buttonVariants({ variant: "outline" })} min-w-0`}><Icon name="messages" /><span className="truncate">Chat with {textOf(a.name, "the applicant")}</span></a></div>
              <Decide application={a} can={can} give={give} server={server} done={reload} />
              {can.decide && <Remove application={a} done={reload} />}
            </Item>
          ))}</Glide>
        </Accordion.Root>
      )}
      {(page > 0 || more) && (
        <div className="flex gap-3">
          <Button variant="outline" disabled={!page || refreshing} onClick={() => setPage(page - 1)}>Newer</Button>
          <Button variant="outline" disabled={!more || refreshing} onClick={() => setPage(page + 1)}>Older</Button>
        </div>
      )}
    </section>
  );
}

/* ---- Members ---- */

const kinds: Record<string, string> = { warn: "Warned", timeout: "Timed out", untimeout: "Timeout ended", kick: "Kicked", ban: "Banned", unban: "Unbanned" };
const options = (list: [number, string][]) => list.map(([value, label]) => ({ value: String(value), label }));
const lengths = options([[10, "10 minutes"], [60, "1 hour"], [1440, "1 day"], [10080, "7 days"], [40320, "28 days"]]);
const banLengths = options([[0, "For good"], [1440, "1 day"], [10080, "7 days"], [43200, "30 days"], [129600, "90 days"], [525600, "1 year"]]);
const wipes = options([[0, "No"], [1, "From the last hour"], [24, "From the last day"], [168, "From the last 7 days"]]);

/** What was done to someone, by whom and when. */
export const happened = (c: ShownCase) => `${kinds[c.kind] ?? textOf(c.kind, "Decision")} by ${textOf(c.by, "someone Discord no longer knows")}${c.at ? `, ${when(c.at)}` : ""}${c.until ? `, until ${when(c.until)}` : ""}`;
const appealed = { open: "Appeal open.", accepted: "Taken back after an appeal.", denied: "Appeal denied." };

/** The same choices as the bot's /ban. */
function Ban({ user, name, reason, busy, running, act }: { user: string; name: string; reason: string; busy: boolean; running?: string; act: (action: Action, key?: string) => void }) {
  const [length, setLength] = useState("0");
  const [wipe, setWipe] = useState("0");
  return (
    <div className="flex flex-wrap items-end gap-3">
      <div className="w-52 max-w-full"><Choice label="Ban" value={length} options={banLengths} onChange={setLength} /></div>
      <div className="w-64 max-w-full"><Choice label="Delete their messages" value={wipe} options={wipes} onChange={setWipe} /></div>
      <Sure className="min-h-14" disabled={busy || !user} loading={running === "ban"} ask={`Ban ${textOf(name, "this user")}?`} onClick={() => act({ do: "ban", user, reason, wipe: Number(wipe), ...(length !== "0" && { minutes: Number(length) }) }, "ban")}>Ban</Sure>
    </div>
  );
}

function Cases({ user, can }: { user: string; can: Can }) {
  const { data, error, reload } = useAnswer<{ cases: Case[] }>(`/dashboard/members?id=${user}`);
  const { act, busy, running } = useAct(reload);
  const pending = !data && !error;
  const shown = useShown(pending);
  return (
    <div className="border-t pt-6">
      <h3>Cases</h3>
      {pending || shown ? (
        <Skeleton show={shown} label="Loading cases…" className="mt-2">
          <div className="grid gap-3">
            {[0, 1].map((i) => (
              <div key={i} className="grid gap-2">
                <span className="block h-5 w-3/5 rounded-full bg-card" />
                <span className="block h-4 w-4/5 rounded-full bg-card" />
              </div>
            ))}
          </div>
        </Skeleton>
      ) : !data ? (
        <Problem compact className="mt-2" title="The cases didn’t load" text={error} onRetry={reload} />
      ) : !data.cases.length ? (
        <Empty compact className="mt-2" icon="check" title="No cases in the last year" text="Nothing was recorded against this member in the last year." />
      ) : (
        <>
          {error && <Status note={{ ok: false, text: error }} onRetry={reload} />}
          <Glide as="ul" className="mt-2 grid gap-3">
            {data.cases.map((c) => (
              <li key={c.id} className="min-w-0 wrap-anywhere">
                {happened(c)}{c.appeal && <>. <b className="font-bold">{appealed[c.appeal] ?? textOf(c.appeal, "Appeal updated.")}</b></>}
                {c.reason && <span className="block wrap-anywhere text-muted-foreground"><Mentions>{c.reason}</Mentions></span>}
                {can.decide && <span className="block"><Sure small disabled={busy} loading={running === `forget:${c.id}`} ask={c.appeal ? "Delete this case and its appeal?" : "Delete this case?"} onClick={() => act({ do: "forget", user, case: c.id }, `forget:${c.id}`)}>Delete<span className="sr-only"> case {c.id}</span></Sure></span>}
              </li>
            ))}
          </Glide>
        </>
      )}
    </div>
  );
}

function Member({ person, can, give, server, done }: { person: Person; can: Can; give: string[]; server: Server; done: () => void }) {
  const [reason, setReason] = useState("");
  const [length, setLength] = useState("60");
  const [again, setAgain] = useState(true);
  const [turn, setTurn] = useState(0);
  const { act, busy, running } = useAct(() => { setReason(""); setTurn((n) => n + 1); done(); });
  const all = rolesOf(server);
  const user = person.id;
  const mine = all.filter((r) => person.roles.includes(r.value));
  const free = all.filter((r) => give.includes(r.value) && !person.roles.includes(r.value));
  const joined = dateOf(person.joined);
  const joinedText = joined ? joined.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" }) : "an unknown date";
  const name = textOf(person.name, "This member");

  return (
    <>
      <p className="text-muted-foreground wrap-anywhere">Joined {joinedText}{person.timeout && `. Timed out until ${when(person.timeout)}`}. User ID {textOf(user, "unknown")}.</p>
      <div>
        <h3>Roles</h3>
        {mine.length ? (
          <ul className="mt-2 flex flex-wrap gap-2">
            {mine.map((r) => (
              <li key={r.value} className={`flex min-h-11 max-w-full items-center rounded-full bg-foreground pl-4 text-base text-background ${give.includes(r.value) ? "" : "pr-4"}`}>
                <span className="min-w-0 truncate" title={r.label}>{r.label}</span>
                {give.includes(r.value) && (
                  <button type="button" aria-label={`Take ${r.label} away`} disabled={busy} onClick={() => act({ do: "take", user, role: r.value }, `take:${r.value}`)} className="grid size-11 shrink-0 cursor-pointer place-items-center rounded-full -outline-offset-6 focus-visible:outline-background">
                    {running === `take:${r.value}` ? <Ring className="size-4" /> : <Icon name="close" className="size-4" />}
                  </button>
                )}
              </li>
            ))}
          </ul>
        ) : <p>No roles.</p>}
        {free.length > 0 && (
          <div className="mt-3 max-w-sm">
            <Select aria-label="Give a role" value="" disabled={busy} options={free} onChange={(role) => act({ do: "give", user, role }, `give:${role}`)} placeholder="Give a role" />
          </div>
        )}
      </div>
      {!person.bot && (can.timeout || can.kick || can.ban || can.fire) && (
        <div className="grid gap-5 border-t pt-6">
          <h3>Moderate</h3>
          <Reason value={reason} max={400} hint="The member can read this. A warning needs one." onChange={setReason} />
          {can.timeout && (
            <div className="flex flex-wrap items-end gap-3">
              <div className="w-52 max-w-full"><Choice label="Timeout" value={length} options={lengths} onChange={setLength} /></div>
              <Button type="button" variant="outline" loading={running === "timeout"} disabled={busy} className="min-h-14" onClick={() => act({ do: "timeout", user, minutes: Number(length), reason }, "timeout")}>Time out</Button>
              {person.timeout && <Button type="button" variant="outline" loading={running === "untimeout"} disabled={busy} className="min-h-14" onClick={() => act({ do: "untimeout", user, reason }, "untimeout")}>End timeout</Button>}
            </div>
          )}
          <div className="flex flex-wrap items-center gap-3">
            {can.timeout && <Button type="button" variant="outline" loading={running === "warn"} disabled={busy || !reason.trim()} onClick={() => act({ do: "warn", user, reason }, "warn")}>Warn</Button>}
            {can.kick && <Sure disabled={busy} loading={running === "kick"} ask={`Kick ${name}?`} onClick={() => act({ do: "kick", user, reason }, "kick")}>Kick</Sure>}
          </div>
          {can.ban && <Ban user={user} name={name} reason={reason} busy={busy} running={running} act={act} />}
          {can.fire && person.staff && (
            <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
              <Sure disabled={busy} loading={running === "fire"} ask={`Remove ${name} from staff?`} onClick={() => act({ do: "fire", user, again, reason }, "fire")}>Remove from staff</Sure>
              <label className="relative flex min-h-11 cursor-pointer items-center gap-3">
                <input type="checkbox" checked={again} onChange={(e) => setAgain(e.target.checked)} className={cover} />
                <Tick />
                <span>They can apply again</span>
              </label>
            </div>
          )}
        </div>
      )}
      {can.timeout && !person.bot && <Cases key={turn} user={user} can={can} />}
    </>
  );
}

function Unban({ person, can, done }: { person: Banned; can: Can; done: () => void }) {
  const [reason, setReason] = useState("");
  const { act, busy, running } = useAct(done);
  return (
    <>
      <p className="text-muted-foreground wrap-anywhere">User ID {textOf(person.id, "unknown")}.</p>
      {person.reason && <p className="wrap-anywhere"><Mentions>{person.reason}</Mentions></p>}
      <Reason value={reason} max={400} hint="Optional. It is saved with the case." onChange={setReason} />
      <div><Sure disabled={busy} loading={running === "unban"} ask={`Unban ${textOf(person.name, "this user")}? They can come back with an invite.`} onClick={() => act({ do: "unban", user: person.id, reason }, "unban")}>Unban</Sure></div>
      {can.timeout && <Cases user={person.id} can={can} />}
    </>
  );
}

/** For someone who already left, or never came in. */
function BanById({ done }: { done: () => void }) {
  const [user, setUser] = useState("");
  const [reason, setReason] = useState("");
  const { act, busy, running } = useAct(() => { setUser(""); setReason(""); done(); });
  const id = useId();
  return (
    <Accordion.Root className="border-b">
      <Item value="new" title="Ban by user ID" about="For someone who isn’t in the server.">
        <div>
          <label htmlFor={id} className="font-bold">User ID</label>
          <p id={`${id}-hint`} className="text-base text-muted-foreground">In Discord, switch on Developer Mode, right-click the person and choose Copy User ID.</p>
          <input id={id} aria-describedby={`${id}-hint`} inputMode="numeric" autoComplete="off" maxLength={21} value={user} onChange={(e) => setUser(e.target.value.trim())} className={`${box} mt-2 min-h-14`} />
        </div>
        <Reason value={reason} max={400} hint="Optional. They can read it when they appeal." onChange={setReason} />
        <Ban user={user} name={user} reason={reason} busy={busy} running={running} act={act} />
      </Item>
    </Accordion.Root>
  );
}

function BannedList({ can, typed, query, changed, onClear }: { can: Can; typed: string; query: string; changed: () => void; onClear: () => void }) {
  const { data, error, reload } = useAnswer<Bans>("/dashboard/members?banned");
  const pending = !data && !error;
  const shown = useShown(pending);
  if (pending || shown) return <RowsSkeleton show={shown} rows={3} label="Loading banned members…" />;
  if (!data) return <Problem title="The banned members didn’t load" text={error} onRetry={reload} reference />;
  const found = data.bans.filter((b) => matches(b, typed));
  return (
    <>
      {error && <Status note={{ ok: false, text: error }} onRetry={reload} />}
      {/* The person may still have been in the server. */}
      <BanById done={() => { reload(); changed(); }} />
      {found.length ? (
        <Accordion.Root multiple className="border-b">
          <Glide of={typed}>{found.map((b) => (
            <Item key={b.id} value={b.id} title={textOf(b.name, "Unknown user")} about={b.until ? `Banned until ${when(b.until)}` : "Banned for good"}>
              <Unban person={b} can={can} done={reload} />
            </Item>
          ))}</Glide>
        </Accordion.Root>
      ) : typed ? (
        <Empty
          icon="search"
          title="Nobody found"
          text={<>No banned member matches “{query}”. Check the spelling, or search by user ID.</>}
          action={<Button variant="outline" onClick={onClear}>Clear the search</Button>}
        />
      ) : (
        <Empty icon="check" title="Nobody is banned" text="When someone is banned in the server, they show here so you can unban them. To look someone up, use Ban by user ID above." />
      )}
    </>
  );
}

const matches = ({ name, shown = "", id }: { name: string; shown?: string; id: string }, typed: string) => [name, shown, id].some((text) => textOf(text).toLowerCase().includes(typed));

const STEP = 50;
export function MembersPage({ server }: { server: Server }) {
  const { data, error, reload, refreshing } = useAnswer<Members>("/dashboard/members");
  const [search, setSearch] = useState("");
  const [view, setView] = useState("Everyone");
  const [length, setLength] = useState(STEP);
  const pending = !data && !error;
  const shown = useShown(pending);
  if (pending || shown) return <RowsSkeleton show={shown} rows={5} label="Loading members…" />;
  if (!data) return <Problem title="The members didn’t load" text={error} onRetry={reload} reference />;
  const { members, can, give } = data;
  const people = members.filter((m) => !m.bot);
  const staff = members.filter((m) => m.staff);
  const typed = search.trim().toLowerCase();
  const found = (view === "Staff" ? staff : members).filter((m) => matches(m, typed));
  const roleNames = new Map((server.roles ?? []).map((r) => [r.id, r.name]));
  const views = ["Everyone", "Staff", ...(can.ban ? ["Banned"] : [])];

  return (
    <section aria-busy={refreshing || undefined} className="grid grid-cols-1 gap-8">
      <Numbers of={[["Members", people.length], ["Staff", staff.length], ["Bots", members.length - people.length]]} />
      {error && <Status note={{ ok: false, text: error }} onRetry={reload} />}
      <div className="flex flex-wrap items-end gap-4">
        <div className="relative min-w-60 flex-1">
          <Icon name="search" className="pointer-events-none absolute inset-y-0 left-5 my-auto size-6 text-muted-foreground" />
          <label className="sr-only" htmlFor="member-search">Search members</label>
          <input id="member-search" type="search" aria-label="Search members" placeholder="Search" autoComplete="off" value={search} onChange={(e) => { setSearch(e.target.value); setLength(STEP); }} className={`${box} min-h-14 rounded-full pr-6 pl-14 placeholder:text-muted-foreground`} />
        </div>
        <div role="group" aria-label="Who to show" className="flex flex-wrap gap-2">
          {views.map((label) => (
            <button key={label} type="button" aria-pressed={view === label} className={choiceVariants({ selected: view === label })} onClick={() => { setView(label); setLength(STEP); }}>{label}</button>
          ))}
        </div>
      </div>
      {view === "Banned" ? <BannedList can={can} typed={typed} query={search.trim()} changed={reload} onClear={() => setSearch("")} /> : found.length ? (
        <>
          {refreshing && <p role="status" className="sr-only">Updating the list…</p>}
          <Accordion.Root multiple className={`border-b transition-opacity ${refreshing ? "opacity-60" : ""}`}>
            <Glide of={`${view} ${length} ${typed}`}>{found.slice(0, length).map((m) => (
              <Item key={m.id} value={m.id} title={textOf(m.name, "Unknown member")} side={m.bot ? "Bot" : m.staff ? "Staff" : undefined}
                about={[m.shown !== m.name && textOf(m.shown), m.roles.map((r) => roleNames.get(r)).filter(Boolean).join(", ") || "No roles"].filter(Boolean).join(" · ")}>
                <Member person={m} can={can} give={give} server={server} done={reload} />
              </Item>
            ))}</Glide>
          </Accordion.Root>
        </>
      ) : typed ? (
        <Empty
          icon="search"
          title="Nobody found"
          text={<>No member matches “{search.trim()}”{view === "Staff" ? " in the staff list" : ""}. Check the spelling, or try a different view.</>}
          action={<Button variant="outline" onClick={() => setSearch("")}>Clear the search</Button>}
        />
      ) : view === "Staff" ? (
        <Empty icon="roles" title="No staff yet" text="Choose which roles count as staff under Access on the dashboard. Everyone with one of those roles shows here." />
      ) : (
        <Empty icon="people" title="No members to show" text="The server has no members yet, or the bot can’t see them. Check that the bot is in the server and has the Server Members Intent." action={<Button variant="outline" onClick={reload}>Check again</Button>} />
      )}
      {view !== "Banned" && found.length > length && (
        <div className="flex flex-wrap items-center gap-4">
          <Button variant="outline" disabled={refreshing} onClick={() => setLength(length + STEP)}>Show more</Button>
          <p className="text-base text-muted-foreground">Showing {Math.min(length, found.length)} of {found.length}.</p>
        </div>
      )}
    </section>
  );
}
