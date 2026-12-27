"use client";

import { Accordion } from "@base-ui/react/accordion";
import { useState } from "react";
import { Mentions } from "@/components/mentions";
import { Button } from "@/components/ui/button";
import type { Appeals, StaffAppeal } from "@/lib/appeals";
import { Status, useAnswer, Waiting, when } from "./ask";
import { Glide } from "./motion";
import { happened, Item, Reason, useAct } from "./people";

const outcomes = { open: "Open", accepted: "Accepted", denied: "Denied" };

function Decide({ appeal: { id, status, can }, done }: { appeal: StaffAppeal; done: () => void }) {
  const [reason, setReason] = useState("");
  const { act, busy } = useAct(done);
  if (status !== "open") return null;
  if (!can) return <p className="text-muted-foreground">You can’t decide on this one. It takes the permission in Discord to do the same thing, and nobody decides on their own appeal.</p>;
  return (
    <div className="grid gap-5 border-t pt-6">
      <Reason title="Your answer" value={reason} max={1000} hint="Optional. They read it on the website, and in a message from the bot if they’re still in the server." onChange={setReason} />
      <div className="flex flex-wrap items-center gap-3">
        <Button type="button" disabled={busy} onClick={() => act({ do: "appeal", appeal: id, accept: true, reason })}>Accept</Button>
        <Button type="button" variant="outline" disabled={busy} onClick={() => act({ do: "appeal", appeal: id, accept: false, reason })}>Deny</Button>
      </div>
      <p className="text-base text-muted-foreground">Accepting ends a ban or timeout, and a warning no longer counts.</p>
    </div>
  );
}

export function AppealsPage() {
  const [page, setPage] = useState(0);
  const { data, error, of, reload } = useAnswer<Appeals>(`/dashboard/appeals?page=${page}`);
  if (!data) return <Waiting error={error} />;
  const { appeals, more } = data;
  if (!appeals.length && !page) return <p>There are no appeals. New ones show up here when someone appeals a decision.</p>;
  return (
    <section className="grid grid-cols-1 gap-6">
      {error && <Status note={{ ok: false, text: error }} />}
      <Accordion.Root multiple className="border-b">
        <Glide of={of}>{appeals.map((a) => (
          <Item key={a.id} value={String(a.id)} title={a.name} about={`${happened(a.case)} · appealed ${when(a.at)}`} side={outcomes[a.status]}>
            <dl className="grid gap-4">
              {[["What happened", happened(a.case)], ["Reason", a.case.reason ?? "None given"], ["Their appeal", a.text], ...(a.decider ? [["Decision", `${outcomes[a.status]} by ${a.decider}`]] : []), ...(a.answer ? [["Answer", a.answer]] : [])].map(([name, value]) => (
                <div key={name} className="grid gap-x-16 md:grid-cols-[14rem_1fr]">
                  <dt className="font-bold">{name}</dt>
                  <dd className="wrap-anywhere whitespace-pre-wrap"><Mentions>{value}</Mentions></dd>
                </div>
              ))}
            </dl>
            <Decide appeal={a} done={reload} />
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
