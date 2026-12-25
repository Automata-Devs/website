"use client";

import { Accordion } from "@base-ui/react/accordion";
import { useState } from "react";
import { Mentions } from "@/components/mentions";
import { Button } from "@/components/ui/button";
import { lasts, period, type LeaveList, type StaffLeave } from "@/lib/leave";
import { Status, useAnswer, Waiting, when } from "./ask";
import { Glide } from "./motion";
import { Item, Reason, useAct } from "./people";

const outcomes = { open: "Open", approved: "Approved", denied: "Denied" };

function Decide({ leave: { id, status, can }, done }: { leave: StaffLeave; done: () => void }) {
  const [reason, setReason] = useState("");
  const { act, busy } = useAct(done);
  if (status !== "open") return null;
  if (!can) return <p className="text-muted-foreground">This is your own request, so someone else has to decide.</p>;
  return (
    <div className="grid gap-5 border-t pt-6">
      <Reason title="Your answer" value={reason} max={1000} hint="Optional. They read it on the dashboard and in a message from the bot." onChange={setReason} />
      <div className="flex flex-wrap items-center gap-3">
        <Button type="button" disabled={busy} onClick={() => act({ do: "leave", leave: id, approve: true, reason })}>Approve</Button>
        <Button type="button" variant="outline" disabled={busy} onClick={() => act({ do: "leave", leave: id, approve: false, reason })}>Deny</Button>
      </div>
    </div>
  );
}

export function LeavePage() {
  const [page, setPage] = useState(0);
  const { data, error, of, reload } = useAnswer<LeaveList>(`/dashboard/leave?page=${page}`);
  if (!data) return <Waiting error={error} />;
  const { leave, more } = data;
  if (!leave.length && !page) return <p>Nobody has asked for leave. Staff do that with /loa request in Discord, or here under Your leave.</p>;
  return (
    <section className="grid grid-cols-1 gap-6">
      {error && <Status note={{ ok: false, text: error }} />}
      <Accordion.Root multiple className="border-b">
        <Glide of={of}>{leave.map((l) => (
          <Item key={l.id} value={String(l.id)} title={l.name} about={`${period(l)} · ${lasts(l)}`} side={outcomes[l.status]}>
            <dl className="grid gap-4">
              {[["Reason", l.kind], ...(l.text ? [["In their words", l.text]] : []), ["Can we reach them?", l.reach], ["Asked", when(l.at)], ...(l.decider ? [["Decision", `${outcomes[l.status]} by ${l.decider}`]] : []), ...(l.answer ? [["Answer", l.answer]] : [])].map(([name, value]) => (
                <div key={name} className="grid gap-x-16 md:grid-cols-[14rem_1fr]">
                  <dt className="font-bold">{name}</dt>
                  <dd className="wrap-anywhere whitespace-pre-wrap"><Mentions>{value}</Mentions></dd>
                </div>
              ))}
            </dl>
            <Decide leave={l} done={reload} />
          </Item>
        ))}</Glide>
      </Accordion.Root>
      {(page > 0 || more) && (
        <div className="flex gap-3">
          <Button variant="outline" disabled={!page} onClick={() => setPage(page - 1)}>Newer</Button>
          <Button variant="outline" disabled={!more} onClick={() => setPage(page + 1)}>Older</Button>
        </div>
      )}
    </section>
  );
}
