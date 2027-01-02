"use client";

import { useState } from "react";
import { useShown } from "@/components/loading";
import { Avatar } from "@/components/ui/avatar";
import { Button, buttonVariants } from "@/components/ui/button";
import { Empty, Problem, RowsSkeleton } from "@/components/ui/states";
import type { Appeals, StaffAppeal } from "@/lib/appeals";
import { textOf } from "@/lib/format";
import { happened, Reason, useAct } from "./act";
import { Status, useAnswer, when } from "./ask";
import { Desk, DetailHead, Facts, ListTitle, Pager, Row, Tag } from "./desk";
import { Glide } from "./motion";

const outcomes = { open: "Waiting", accepted: "Accepted", denied: "Denied" };

function Decide({ appeal: { id, status, can }, done }: { appeal: StaffAppeal; done: () => void }) {
  const [reason, setReason] = useState("");
  const { act, running } = useAct(done);
  if (status !== "open") return null;
  if (!can) return <p className="text-muted-foreground">You can’t decide on this one. It takes the permission in Discord to do the same thing, and nobody decides on their own appeal.</p>;
  return (
    <div className="grid gap-5 border-t pt-6">
      <h3>Your decision</h3>
      <Reason title="Your answer" value={reason} max={1000} hint="Optional. They read it on the website, and in a message from the bot if they’re still in the server." onChange={setReason} />
      <div className="flex flex-wrap items-center gap-3">
        <Button type="button" loading={running === "accept"} disabled={!!running} onClick={() => act({ do: "appeal", appeal: id, accept: true, reason }, "accept")}>Accept</Button>
        <Button type="button" variant="outline" loading={running === "deny"} disabled={!!running} onClick={() => act({ do: "appeal", appeal: id, accept: false, reason }, "deny")}>Deny</Button>
      </div>
      <p className="text-base text-muted-foreground">Accepting ends a ban or timeout, and a warning no longer counts.</p>
    </div>
  );
}

export function AppealsPage({ open }: { open?: string }) {
  const [page, setPage] = useState(0);
  const { data, error, of, reload, refreshing } = useAnswer<Appeals>(`/dashboard/appeals?page=${page}`);
  const pending = !data && !error;
  const shown = useShown(pending);
  if (pending || shown) return <RowsSkeleton show={shown} rows={4} label="Loading the appeals…" />;
  if (!data) return <Problem title="The appeals didn’t load" text={error} onRetry={reload} reference />;
  const { appeals: all, more } = data;
  if (!all.length && !page) return <Empty icon="gavel" title="No appeals yet" text="When someone appeals a warning, timeout, kick or ban, it shows here for the team to look at again." />;
  const waiting = all.filter((one) => one.status === "open");
  const decided = all.filter((one) => one.status !== "open");
  const x = all.find((one) => String(one.id) === open);
  const next = waiting.find((one) => one !== x);
  const rows = (list: StaffAppeal[]) => list.map((one) => {
    const name = textOf(one.name, "Unknown member");
    return <Row key={one.id} id={String(one.id)} href={`#appeals=${one.id}`} here={one === x} lead={<Avatar name={name} />} title={name} about={`${happened(one.case)}`} side={one.status === "open" ? undefined : outcomes[one.status] ?? textOf(one.status, "Unknown")} />;
  });
  return (
    <Desk
      open={open} back="#appeals" name="Appeals"
      next={x && next && { href: `#appeals=${next.id}`, title: textOf(next.name, "the next one") }}
      start={waiting.length
        ? { icon: "gavel", title: "Choose an appeal", text: "You see what happened and what they say about it, and decide below that.", action: <a href={`#appeals=${waiting[0].id}`} className={buttonVariants()}>Open the newest</a> }
        : { icon: "check", title: "Every appeal has an answer", text: "Choose one to read it again." }}
      list={
        <section aria-busy={refreshing || undefined} className={`transition-opacity ${refreshing ? "opacity-60" : ""}`}>
          {error && <div className="mb-4 px-3"><Status note={{ ok: false, text: error }} onRetry={reload} /></div>}
          {!all.length && <Empty icon="gavel" title="No more appeals" text="You reached the end of the list." action={<Button variant="outline" onClick={() => setPage(0)}>Back to the newest</Button>} />}
          <div className="grid gap-8">
            {waiting.length > 0 && <div><ListTitle count={more && !decided.length ? undefined : waiting.length}>Waiting</ListTitle><Glide as="ul" of={of}>{rows(waiting)}</Glide></div>}
            {decided.length > 0 && <div><ListTitle>Decided</ListTitle><Glide as="ul" of={of}>{rows(decided)}</Glide></div>}
          </div>
          <Pager page={page} more={more} busy={refreshing} go={(to) => { setPage(to); if (open) location.hash = "appeals"; }} />
        </section>
      }
    >
      {x && (
        <>
          <DetailHead lead={<Avatar name={x.name} className="size-14 text-xl" />} title={textOf(x.name, "Unknown member")} tag={<Tag on={x.status === "open"}>{outcomes[x.status] ?? textOf(x.status, "Unknown")}</Tag>}>Appealed {when(x.at)}.</DetailHead>
          <Facts of={[["What happened", happened(x.case)], ["Reason", textOf(x.case.reason, "None given")], ["Their appeal", textOf(x.text, "None given")], ...(x.decider ? [["Decision", `${outcomes[x.status] ?? "Decided"} by ${x.decider}`] as [string, string]] : []), ...(x.answer ? [["Answer", x.answer] as [string, string]] : [])]} />
          <Decide key={x.id} appeal={x} done={reload} />
        </>
      )}
    </Desk>
  );
}
