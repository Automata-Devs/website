"use client";

import { Accordion } from "@base-ui/react/accordion";
import { useState } from "react";
import { useShown } from "@/components/loading";
import { Mentions } from "@/components/mentions";
import { Button } from "@/components/ui/button";
import { Empty, Problem, RowsSkeleton } from "@/components/ui/states";
import { lasts, period, type LeaveList, type StaffLeave } from "@/lib/leave";
import { textOf } from "@/lib/format";
import { Status, useAnswer, when } from "./ask";
import { Glide } from "./motion";
import { Item, Reason, useAct } from "./people";

const outcomes = { open: "Open", approved: "Approved", denied: "Denied" };

function Decide({ leave: { id, status, can }, done }: { leave: StaffLeave; done: () => void }) {
  const [reason, setReason] = useState("");
  const { act, running } = useAct(done);
  if (status !== "open") return null;
  if (!can) return <p className="text-muted-foreground">This is your own request, so someone else has to decide.</p>;
  return (
    <div className="grid gap-5 border-t pt-6">
      <Reason title="Your answer" value={reason} max={1000} hint="Optional. They read it on the dashboard and in a message from the bot." onChange={setReason} />
      <div className="flex flex-wrap items-center gap-3">
        <Button type="button" loading={running === "approve"} disabled={!!running} onClick={() => act({ do: "leave", leave: id, approve: true, reason }, "approve")}>Approve</Button>
        <Button type="button" variant="outline" loading={running === "deny"} disabled={!!running} onClick={() => act({ do: "leave", leave: id, approve: false, reason }, "deny")}>Deny</Button>
      </div>
    </div>
  );
}

export function LeavePage() {
  const [page, setPage] = useState(0);
  const { data, error, of, reload, refreshing } = useAnswer<LeaveList>(`/dashboard/leave?page=${page}`);
  const pending = !data && !error;
  const shown = useShown(pending);
  if (pending || shown) return <RowsSkeleton show={shown} rows={4} label="Loading leave requests…" />;
  if (!data) return <Problem title="The leave requests didn’t load" text={error} onRetry={reload} reference />;
  const { leave, more } = data;
  const stale = refreshing && !!data;
  if (!leave.length && !page) {
    return (
      <Empty
        icon="event"
        title="No leave requests yet"
        text="When staff ask for time off with /loa request in Discord, or here under Your leave, it shows here for the team to decide."
      />
    );
  }
  return (
    <section aria-busy={refreshing || undefined} className="grid grid-cols-1 gap-6">
      {error && <Status note={{ ok: false, text: error }} onRetry={reload} />}
      {!leave.length && page > 0 && (
        <Empty icon="event" title="No more leave requests" text="You reached the end of the list." action={<Button variant="outline" onClick={() => setPage(0)}>Back to the newest</Button>} />
      )}
      {leave.length > 0 && (
        <Accordion.Root multiple className={`border-b transition-opacity ${stale ? "opacity-60" : ""}`}>
          <Glide of={of}>{leave.map((l) => (
            <Item key={l.id} value={String(l.id)} title={textOf(l.name, "Unknown staff member")} about={`${period(l)} · ${lasts(l)}`} side={outcomes[l.status] ?? textOf(l.status, "Unknown")}>
              <dl className="grid gap-4">
                {[["Reason", textOf(l.kind, "Not given")], ...(l.text ? [["In their words", l.text]] : []), ["Can we reach them?", textOf(l.reach, "Not given")], ["Asked", when(l.at)], ...(l.decider ? [["Decision", `${outcomes[l.status] ?? "Decided"} by ${l.decider}`]] : []), ...(l.answer ? [["Answer", l.answer]] : [])].map(([name, value]) => (
                  <div key={name} className="grid gap-x-16 md:grid-cols-[14rem_1fr]">
                    <dt className="font-bold">{name}</dt>
                    <dd className="min-w-0 wrap-anywhere whitespace-pre-wrap"><Mentions>{value}</Mentions></dd>
                  </div>
                ))}
              </dl>
              <Decide leave={l} done={reload} />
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
