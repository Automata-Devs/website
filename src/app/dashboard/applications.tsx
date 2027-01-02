"use client";

import { useState } from "react";
import { Icon } from "@/components/icon";
import { useShown } from "@/components/loading";
import { Mentions } from "@/components/mentions";
import { Avatar } from "@/components/ui/avatar";
import { Button, buttonVariants } from "@/components/ui/button";
import { Empty, Problem, RowsSkeleton, Skeleton } from "@/components/ui/states";
import { toast } from "@/components/ui/toast";
import { fileSize, questionNamed } from "@/lib/application";
import type { Action, Answers, Application, Applications, Can, Dashboard, Scan } from "@/lib/dashboard";
import { textOf } from "@/lib/format";
import { Choice, Reason, Sure, useAct } from "./act";
import { post, Status, useAnswer, when } from "./ask";
import { Desk, DetailHead, ListTitle, Pager, Row, Tag } from "./desk";
import { Glide } from "./motion";
import { rolesOf } from "./setting";

type Server = Dashboard["server"];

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
      <h3>Your decision</h3>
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
            <div key={i} className="grid gap-2 @xl:grid-cols-[11rem_minmax(0,1fr)] @xl:gap-x-8">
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
          <div key={name} className="grid gap-x-8 @xl:grid-cols-[11rem_minmax(0,1fr)]">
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
        <div className="grid gap-x-8 @xl:grid-cols-[11rem_minmax(0,1fr)]">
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
    <div className="mx-3 mb-6 grid gap-2">
      <div><Button type="button" variant="outline" loading={busy} onClick={scan}>Ask the AI for advice</Button></div>
      <p className="text-base text-muted-foreground">It reads up to 5 open applications and says whether they look good enough. It decides nothing.</p>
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

const hrefOf = (a: Application) => `#applications=${encodeURIComponent(a.id)}`;

export function ApplicationsPage({ server, open }: { server: Server; open?: string }) {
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
  const waiting = applications.filter((a) => !a.decision);
  const decided = applications.filter((a) => a.decision);
  const said = new Map(scans.map((scan) => [scan.id, scan]));
  const elsewhere = scans.filter((scan) => !applications.some((a) => a.id === scan.id));
  const a = applications.find((one) => encodeURIComponent(one.id) === open);
  const scan = a && said.get(a.id);
  const next = waiting.find((one) => one !== a);
  const rows = (list: Application[]) => list.map((one) => {
    const name = textOf(one.name, "Unknown applicant");
    const advice = said.get(one.id);
    return (
      <Row key={one.id} id={encodeURIComponent(one.id)} href={hrefOf(one)} here={one === a} lead={<Avatar name={name} />} title={name}
        about={advice ? `AI: ${textOf(advice.said, "No answer")}` : one.editRequest ? "Wants to edit it again" : when(one.at)} side={one.decision ? decisionName(one.decision) : undefined} />
    );
  });
  return (
    <Desk
      open={open} back="#applications" name="Applications"
      next={a && next && { href: hrefOf(next), title: textOf(next.name, "the next one") }}
      start={waiting.length
        ? { icon: "apply", title: "Choose an application", text: "You read the answers here, and decide below them.", action: <a href={hrefOf(waiting[0])} className={buttonVariants()}>Open the newest</a> }
        : { icon: "check", title: "Every application has an answer", text: "Choose one to read it again." }}
      list={
        <section aria-busy={refreshing || undefined} className={`transition-opacity ${refreshing ? "opacity-60" : ""}`}>
          {error && <div className="mb-4 px-3"><Status note={{ ok: false, text: error }} onRetry={reload} /></div>}
          {waiting.length > 0 && <ScanButton done={setScans} />}
          {elsewhere.length > 0 && (
            <ul className="mx-3 mb-6 grid gap-3">
              {elsewhere.map((one) => <li key={one.id} className="text-base wrap-anywhere"><b className="font-bold">{textOf(one.name, "Applicant")}: {textOf(one.said, "No answer")}.</b> {textOf(one.summary, "No summary.")}</li>)}
            </ul>
          )}
          {!applications.length && <Empty icon="apply" title="No more applications" text="You reached the end of the list." action={<Button variant="outline" onClick={() => setPage(0)}>Back to the newest</Button>} />}
          <div className="grid gap-8">
            {waiting.length > 0 && <div><ListTitle count={more && !decided.length ? undefined : waiting.length}>Waiting</ListTitle><Glide as="ul" of={of}>{rows(waiting)}</Glide></div>}
            {decided.length > 0 && <div><ListTitle>Decided</ListTitle><Glide as="ul" of={of}>{rows(decided)}</Glide></div>}
          </div>
          <Pager page={page} more={more} busy={refreshing} go={(to) => { setPage(to); if (open) location.hash = "applications"; }} />
        </section>
      }
    >
      {a && (
        <>
          <DetailHead
            lead={<Avatar name={a.name} className="size-14 text-xl" />} title={textOf(a.name, "Unknown applicant")} tag={<Tag on={!a.decision}>{a.decision ? decisionName(a.decision) : "Waiting"}</Tag>}
            action={<a href={`#chat=${encodeURIComponent(a.id)}`} className={buttonVariants({ variant: "outline" })}><Icon name="messages" />Chat</a>}
          >
            Applied {when(a.at)}{a.edits > 0 && `, edited ${a.edits} time${a.edits === 1 ? "" : "s"}`}.{a.decision && ` ${decisionName(a.decision)}${a.role ? ` as ${a.role}` : ""}${a.by ? ` by ${a.by}` : ""}.`}
          </DetailHead>
          {scan && <p className="rounded-panel bg-card p-4 wrap-anywhere"><b className="font-bold">The AI says: {textOf(scan.said, "No answer")}.</b> {textOf(scan.summary, "No summary.")}</p>}
          {!a.decision && <EditAsk application={a} done={reload} />}
          <AnswerList id={a.id} />
          <Decide application={a} can={can} give={give} server={server} done={reload} />
          {can.decide && <Remove application={a} done={reload} />}
        </>
      )}
    </Desk>
  );
}
