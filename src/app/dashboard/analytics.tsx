"use client";

import { useState } from "react";
import { useShown } from "@/components/loading";
import { choiceVariants } from "@/components/ui/button";
import { Bone, Empty, Problem, Skeleton } from "@/components/ui/states";
import type { Analytics, Day } from "@/lib/dashboard";
import { count, dateOf } from "@/lib/format";
import { Numbers, Status, useAnswer } from "./ask";
import { Rolling } from "./motion";

const date = (day: string) => dateOf(day)?.toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" }) ?? "Unknown day";

export const counted = ({ since }: Analytics) => (since ? `Counted since ${date(since)}.` : "Counting starts with the next visit.");

/** One bar per day. Point at a bar to read it, or open the table. */
export function Chart({ title, hint, days, of, total }: { title: string; hint: string; days: Day[]; of: (day: Day) => number | null; total?: boolean }) {
  const [at, setAt] = useState<number>();
  const values = days.map((day) => {
    const value = of(day);
    return typeof value === "number" && Number.isFinite(value) ? value : null;
  });
  const top = Math.max(1, ...values.map((v) => v ?? 0));
  const sum = values.reduce<number>((all, v) => all + (v ?? 0), 0);
  const picked = at === undefined ? undefined : days[at];
  const first = days[0];
  const point = (e: React.PointerEvent) => {
    if (!days.length) return;
    const { left, width } = e.currentTarget.getBoundingClientRect();
    if (!width) return;
    setAt(Math.min(days.length - 1, Math.max(0, Math.floor(((e.clientX - left) / width) * days.length))));
  };
  return (
    <section className="min-w-0 border-t-2 border-foreground pt-5">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2 className="text-item wrap-anywhere">{title}</h2>
        <p className="shrink-0 text-base">
          {picked ? (
            <>{date(picked.day)}: <b className="font-bold">{at !== undefined && values[at] !== null ? count(values[at]) : "not counted"}</b></>
          ) : total ? (
            <><b className="font-bold"><Rolling value={sum} /></b> in total</>
          ) : null}
        </p>
      </div>
      <p className="text-base text-muted-foreground wrap-anywhere">{hint}</p>
      <div className="mt-4 flex gap-3">
        <div onPointerMove={point} onPointerDown={point} onPointerLeave={() => setAt(undefined)} aria-hidden className={`flex h-36 min-w-0 flex-1 touch-pan-y items-end border-t border-b ${days.length > 40 ? "gap-px" : "gap-0.5"}`}>
          {values.map((v, i) => (
            <span key={days[i]?.day ?? i} className={`min-w-0 flex-1 rounded-t-sm bg-foreground transition-[height] duration-700 ease-glide ${at !== undefined && at !== i ? "opacity-35" : ""}`} style={{ height: v ? `max(3px, ${(v / top) * 100}%)` : 0 }} />
          ))}
        </div>
        <div aria-hidden className="flex w-8 flex-col justify-between text-sm leading-none text-muted-foreground"><span>{count(top)}</span><span>0</span></div>
      </div>
      {first && <p aria-hidden className="mt-1 mr-11 flex justify-between text-sm text-muted-foreground"><span>{date(first.day)}</span><span>Today</span></p>}
      {days.length > 0 && (
        <details className="mt-1">
          <summary className="inline-flex min-h-11 cursor-pointer items-center text-base underline underline-offset-4">Show as a table</summary>
          <div className="max-h-72 overflow-y-auto">
            <table className="w-full text-left text-base">
              <thead><tr><th scope="col" className="font-bold">Day</th><th scope="col" className="font-bold">{title}</th></tr></thead>
              <tbody>{days.map((d, i) => <tr key={d.day ?? i} className="border-t"><td className="py-1">{date(d.day)}</td><td>{values[i] !== null ? count(values[i]) : "Not counted"}</td></tr>).reverse()}</tbody>
            </table>
          </div>
        </details>
      )}
    </section>
  );
}

const List = ({ title, hint, names, of }: { title: string; hint: string; names: Record<string, string>; of: Record<string, number> | undefined }) => (
  <section className="min-w-0 border-t-2 border-foreground pt-5">
    <h2 className="text-item wrap-anywhere">{title}</h2>
    <p className="text-base text-muted-foreground wrap-anywhere">{hint}</p>
    <dl className="mt-3">
      {Object.entries(names).map(([id, name]) => {
        const value = of?.[id];
        return (
          <div key={id} className="flex justify-between gap-4 border-t py-2">
            <dt className="min-w-0 wrap-anywhere">{name}</dt>
            <dd className="shrink-0 font-bold">{typeof value === "number" && Number.isFinite(value) ? <Rolling value={value} /> : "—"}</dd>
          </div>
        );
      })}
    </dl>
  </section>
);

/** The shape of the page while its numbers come in, so nothing jumps when they arrive. */
function Loading() {
  return (
    <div className="grid gap-10">
      <div className="grid grid-cols-3 items-start gap-4 border-y-2 border-foreground py-8">
        {[0, 1, 2].map((i) => (
          <div key={i} className="grid gap-3">
            <Bone className="h-5 w-2/3" />
            <Bone className="h-10 w-3/4 rounded-2xl" />
          </div>
        ))}
      </div>
      <div className="flex gap-2">{[0, 1].map((i) => <Bone key={i} className="h-11 w-24" />)}</div>
      <div className="grid grid-cols-1 gap-x-10 gap-y-12 md:grid-cols-2">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="grid gap-3 border-t-2 border-foreground pt-5">
            <Bone className="h-6 w-40" />
            <Bone className="h-4 w-3/5" />
            <Bone className="mt-3 h-36 rounded-2xl" />
          </div>
        ))}
      </div>
    </div>
  );
}

export function AnalyticsPage() {
  const { data, error, reload } = useAnswer<Analytics>("/dashboard/analytics", "counts visits");
  const [length, setLength] = useState(30);
  const pending = !data && !error;
  const shown = useShown(pending);
  if (pending || shown) return <Skeleton show={shown} label="Loading analytics…"><Loading /></Skeleton>;
  if (!data) return <Problem title="The numbers didn’t load" text={error} onRetry={reload} reference />;
  const days = data.days.slice(-length);
  return (
    <div className="grid grid-cols-1 gap-10">
      {error && <Status note={{ ok: false, text: error }} onRetry={reload} />}
      <Numbers of={[["Members", data.members], ["Online now", data.online], ["Staff", data.staff]]} />
      <div role="group" aria-label="Period" className="flex gap-2">
        {[30, 90].map((n) => <button key={n} type="button" aria-pressed={n === length} className={choiceVariants({ selected: n === length })} onClick={() => setLength(n)}>{n} days</button>)}
      </div>
      {days.length ? (
        <div className="grid grid-cols-1 gap-x-10 gap-y-12 md:grid-cols-2">
          <Chart title="Website visits" hint={`How often someone opened the website. ${counted(data)}`} days={days} of={(d) => d.visits} total />
          <Chart title="Members" hint={`At the end of each day. ${counted(data)}`} days={days} of={(d) => d.members} />
          <Chart title="New members" hint="Who joined and is still here." days={days} of={(d) => d.joined} total />
          <Chart title="Staff applications" hint="When they came in." days={days} of={(d) => d.applied} total />
        </div>
      ) : (
        <Empty icon="poll" title="No days counted yet" text={counted(data)} />
      )}
      <div className="grid grid-cols-1 gap-x-10 gap-y-12 md:grid-cols-3">
        <List title="Applications" hint="All of them." of={data.decisions} names={{ open: "Open", approved: "Approved", denied: "Denied", blacklisted: "Denied for good", fired: "Left the team", fired_blocked: "Removed for good" }} />
        <List title="Moderation" hint="In the last 30 days." of={data.cases} names={{ warn: "Warnings", timeout: "Timeouts", kick: "Kicks", ban: "Bans" }} />
        <List title="Tickets" hint="Closed ones count for 3 months." of={data.tickets} names={{ open: "Open", closed: "Closed" }} />
      </div>
    </div>
  );
}
