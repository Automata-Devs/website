"use client";

import { Accordion } from "@base-ui/react/accordion";
import { useState } from "react";
import { useShown } from "@/components/loading";
import { Mentions } from "@/components/mentions";
import { Button } from "@/components/ui/button";
import { Empty, Problem, RowsSkeleton } from "@/components/ui/states";
import type { Appeals, StaffAppeal } from "@/lib/appeals";
import { textOf } from "@/lib/format";
import { Status, useAnswer, when } from "./ask";
import { Glide } from "./motion";
import { happened, Item, Reason, useAct } from "./people";

const outcomes = { open: "Open", accepted: "Accepted", denied: "Denied" };

function Decide({ appeal: { id, status, can }, done }: { appeal: StaffAppeal; done: () => void }) {
  const [reason, setReason] = useState("");
  const { act, running } = useAct(done);
  if (status !== "open") return null;
  if (!can) return <p className="text-muted-foreground">You can’t decide on this one. It takes the permission in Discord to do the same thing, and nobody decides on their own appeal.</p>;
  return (
    <div className="grid gap-5 border-t pt-6">
      <Reason title="Your answer" value={reason} max={1000} hint="Optional. They read it on the website, and in a message from the bot if they’re still in the server." onChange={setReason} />
      <div className="flex flex-wrap items-center gap-3">
        <Button type="button" loading={running === "accept"} disabled={!!running} onClick={() => act({ do: "appeal", appeal: id, accept: true, reason }, "accept")}>Accept</Button>
        <Button type="button" variant="outline" loading={running === "deny"} disabled={!!running} onClick={() => act({ do: "appeal", appeal: id, accept: false, reason }, "deny")}>Deny</Button>
      </div>
      <p className="text-base text-muted-foreground">Accepting ends a ban or timeout, and a warning no longer counts.</p>
    </div>
  );
}

export function AppealsPage() {
  const [page, setPage] = useState(0);
  const { data, error, of, reload, refreshing } = useAnswer<Appeals>(`/dashboard/appeals?page=${page}`);
  const pending = !data && !error;
  const shown = useShown(pending);
  if (pending || shown) return <RowsSkeleton show={shown} rows={4} label="Loading appeals…" />;
  if (!data) return <Problem title="The appeals didn’t load" text={error} onRetry={reload} reference />;
  const { appeals, more } = data;
  const stale = refreshing && !!data;
  if (!appeals.length && !page) {
    return (
      <Empty
        icon="gavel"
        title="No appeals yet"
        text="When someone appeals a warning, timeout, kick or ban, it shows here for the team to look at again."
      />
    );
  }
  return (
    <section aria-busy={refreshing || undefined} className="grid grid-cols-1 gap-6">
      {error && <Status note={{ ok: false, text: error }} onRetry={reload} />}
      {!appeals.length && page > 0 && (
        <Empty icon="gavel" title="No more appeals" text="You reached the end of the list." action={<Button variant="outline" onClick={() => setPage(0)}>Back to the newest</Button>} />
      )}
      {appeals.length > 0 && (
        <Accordion.Root multiple className={`border-b transition-opacity ${stale ? "opacity-60" : ""}`}>
          <Glide of={of}>{appeals.map((a) => (
            <Item key={a.id} value={String(a.id)} title={textOf(a.name, "Unknown member")} about={`${happened(a.case)} · appealed ${when(a.at)}`} side={outcomes[a.status] ?? textOf(a.status, "Unknown")}>
              <dl className="grid gap-4">
                {[["What happened", happened(a.case)], ["Reason", textOf(a.case.reason, "None given")], ["Their appeal", textOf(a.text, "None given")], ...(a.decider ? [["Decision", `${outcomes[a.status] ?? "Decided"} by ${a.decider}`]] : []), ...(a.answer ? [["Answer", a.answer]] : [])].map(([name, value]) => (
                  <div key={name} className="grid gap-x-16 md:grid-cols-[14rem_1fr]">
                    <dt className="font-bold">{name}</dt>
                    <dd className="min-w-0 wrap-anywhere whitespace-pre-wrap"><Mentions>{value}</Mentions></dd>
                  </div>
                ))}
              </dl>
              <Decide appeal={a} done={reload} />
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
