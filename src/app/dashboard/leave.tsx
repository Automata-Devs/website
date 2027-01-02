"use client";

import { useState } from "react";
import { useShown } from "@/components/loading";
import { Avatar } from "@/components/ui/avatar";
import { Button, buttonVariants } from "@/components/ui/button";
import { Empty, Problem, RowsSkeleton } from "@/components/ui/states";
import { textOf } from "@/lib/format";
import { dayName, lasts, period, type LeaveList, type StaffLeave } from "@/lib/leave";
import { Reason, useAct } from "./act";
import { Status, useAnswer, when } from "./ask";
import { Desk, DetailHead, Facts, ListTitle, Pager, Row, Tag } from "./desk";
import { Glide } from "./motion";

const outcomes = { open: "Waiting", approved: "Approved", denied: "Denied" };

function Decide({ leave: { id, status, can }, done }: { leave: StaffLeave; done: () => void }) {
  const [reason, setReason] = useState("");
  const { act, running } = useAct(done);
  if (status !== "open") return null;
  if (!can) return <p className="text-muted-foreground">This is your own request, so someone else has to decide.</p>;
  return (
    <div className="grid gap-5 border-t pt-6">
      <h3>Your decision</h3>
      <Reason title="Your answer" value={reason} max={1000} hint="Optional. They read it on the dashboard and in a message from the bot." onChange={setReason} />
      <div className="flex flex-wrap items-center gap-3">
        <Button type="button" loading={running === "approve"} disabled={!!running} onClick={() => act({ do: "leave", leave: id, approve: true, reason }, "approve")}>Approve</Button>
        <Button type="button" variant="outline" loading={running === "deny"} disabled={!!running} onClick={() => act({ do: "leave", leave: id, approve: false, reason }, "deny")}>Deny</Button>
      </div>
    </div>
  );
}

export function LeavePage({ open }: { open?: string }) {
  const [page, setPage] = useState(0);
  const { data, error, of, reload, refreshing } = useAnswer<LeaveList>(`/dashboard/leave?page=${page}`);
  const pending = !data && !error;
  const shown = useShown(pending);
  if (pending || shown) return <RowsSkeleton show={shown} rows={4} label="Loading the leave requests…" />;
  if (!data) return <Problem title="The leave requests didn’t load" text={error} onRetry={reload} reference />;
  const { leave: all, more } = data;
  if (!all.length && !page) return <Empty icon="event" title="No leave requests yet" text="When staff ask for time off with /loa request in Discord, or here under Your leave, it shows here for the team to decide." />;
  const waiting = all.filter((one) => one.status === "open");
  const decided = all.filter((one) => one.status !== "open");
  const x = all.find((one) => String(one.id) === open);
  const next = waiting.find((one) => one !== x);
  const rows = (list: StaffLeave[]) => list.map((one) => {
    const name = textOf(one.name, "Unknown staff member");
    return <Row key={one.id} id={String(one.id)} href={`#leave=${one.id}`} here={one === x} lead={<Avatar name={name} />} title={name} about={`${dayName(one.starts)}, ${lasts(one)}`} side={one.status === "open" ? undefined : outcomes[one.status] ?? textOf(one.status, "Unknown")} />;
  });
  return (
    <Desk
      open={open} back="#leave" name="Leave requests"
      next={x && next && { href: `#leave=${next.id}`, title: textOf(next.name, "the next one") }}
      start={waiting.length
        ? { icon: "event", title: "Choose a request", text: "You see the days and the reason here, and decide below them.", action: <a href={`#leave=${waiting[0].id}`} className={buttonVariants()}>Open the newest</a> }
        : { icon: "check", title: "Every request has an answer", text: "Choose one to read it again." }}
      list={
        <section aria-busy={refreshing || undefined} className={`transition-opacity ${refreshing ? "opacity-60" : ""}`}>
          {error && <div className="mb-4 px-3"><Status note={{ ok: false, text: error }} onRetry={reload} /></div>}
          {!all.length && <Empty icon="event" title="No more leave requests" text="You reached the end of the list." action={<Button variant="outline" onClick={() => setPage(0)}>Back to the newest</Button>} />}
          <div className="grid gap-8">
            {waiting.length > 0 && <div><ListTitle count={more && !decided.length ? undefined : waiting.length}>Waiting</ListTitle><Glide as="ul" of={of}>{rows(waiting)}</Glide></div>}
            {decided.length > 0 && <div><ListTitle>Decided</ListTitle><Glide as="ul" of={of}>{rows(decided)}</Glide></div>}
          </div>
          <Pager page={page} more={more} busy={refreshing} go={(to) => { setPage(to); if (open) location.hash = "leave"; }} />
        </section>
      }
    >
      {x && (
        <>
          <DetailHead lead={<Avatar name={x.name} className="size-14 text-xl" />} title={textOf(x.name, "Unknown staff member")} tag={<Tag on={x.status === "open"}>{outcomes[x.status] ?? textOf(x.status, "Unknown")}</Tag>}>{period(x)}, {lasts(x)}.</DetailHead>
          <Facts of={[["Reason", textOf(x.kind, "Not given")], ...(x.text ? [["In their words", x.text] as [string, string]] : []), ["Can we reach them?", textOf(x.reach, "Not given")], ["Asked", when(x.at)], ...(x.decider ? [["Decision", `${outcomes[x.status] ?? "Decided"} by ${x.decider}`] as [string, string]] : []), ...(x.answer ? [["Answer", x.answer] as [string, string]] : [])]} />
          <Decide key={x.id} leave={x} done={reload} />
        </>
      )}
    </Desk>
  );
}
