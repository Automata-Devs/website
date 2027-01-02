"use client";

import { Icon } from "@/components/icon";
import { useShown } from "@/components/loading";
import { Star } from "@/components/logo";
import { Bone, Empty, Problem, Skeleton } from "@/components/ui/states";
import { all, type Analytics, type Dashboard } from "@/lib/dashboard";
import type { IconName } from "@/lib/icons";
import { textOf } from "@/lib/format";
import { Chart, counted } from "./analytics";
import { Status, useAnswer, when } from "./ask";
import { Glide, Rolling } from "./motion";
import { views, type View } from "./views";

/** What someone waits for, in words: [one, more]. */
const tasks = {
  applications: ["application to decide", "applications to decide"],
  leave: ["leave request to answer", "leave requests to answer"],
  appeals: ["appeal to look at", "appeals to look at"],
  support: ["person who asked for support", "people who asked for support"],
} as const;

/** The one dark place of the page: what waits for an answer, and the way there. */
function Todo({ waiting }: { waiting: Dashboard["waiting"] }) {
  const parts = (Object.keys(tasks) as (keyof typeof tasks)[]).flatMap((area) => (waiting[area] ? [[area, waiting[area]] as const] : []));
  if (!parts.length) {
    return (
      <section className="flex min-h-48 flex-col justify-between gap-8 rounded-panel bg-card p-6 md:p-8">
        <Star className="size-10" />
        <div><h2 className="text-section">All caught up</h2><p className="text-muted-foreground">Nobody waits for an answer from you. New ones show up here by themselves.</p></div>
      </section>
    );
  }
  return (
    <section className="ink rounded-panel p-3 pt-6 md:p-5 md:pt-8">
      <h2 className="px-3 pb-4 text-item"><Rolling value={parts.reduce((sum, [, n]) => sum + n, 0)} /> waiting for an answer</h2>
      <ul>
        {parts.map(([area, n]) => (
          <li key={area}>
            <a href={`#${area}`} className="group flex min-h-16 items-center gap-4 rounded-2xl px-3 py-2 transition-colors duration-200 hover:bg-card focus-visible:outline-offset-0">
              <span className="min-w-12 text-section font-bold"><Rolling value={n} /></span>
              <span className="min-w-0 grow">{tasks[area][n === 1 ? 0 : 1]}</span>
              <Icon name="arrow" className="size-5 transition-[translate] duration-300 ease-glide group-hover:translate-x-1" />
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** What people come for most, when nothing waits. */
const actions: [view: View, label: string, icon: IconName][] = [["members", "Find a member", "search"], ["messages", "Post a message", "promote"], ["talks", "Read your chats", "messages"], ["my-leave", "Ask for leave", "event"], ["settings", "Change a setting", "settings"]];
const Actions = ({ shown }: { shown: View[] }) => (
  <ul className="grid gap-1">
    {actions.filter(([view]) => shown.includes(view)).slice(0, 4).map(([view, label, icon]) => (
      <li key={view}>
        <a href={`#${view}`} className="group flex min-h-12 items-center gap-3 rounded-2xl px-3 transition-colors duration-200 hover:bg-card focus-visible:outline-offset-0">
          <Icon name={icon} className="size-5" /><span className="grow font-bold">{label}</span>
          <Icon name="arrow" className="size-4 transition-[translate] duration-300 ease-glide group-hover:translate-x-1" />
        </a>
      </li>
    ))}
  </ul>
);

/** The last 30 days, for who may see the numbers. */
function Growth() {
  const { data, error, reload } = useAnswer<Analytics>("/dashboard/analytics", "counts visits");
  const pending = !data && !error;
  const shown = useShown(pending);
  // The room the charts take, so what is below stays where it is.
  if (pending || shown) {
    return (
      <section>
        <Skeleton show={shown} label="Loading the last 30 days…">
          <Bone className="h-9 w-56 max-w-full rounded-2xl" />
          <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
            {[0, 1].map((i) => (
              <div key={i} className="grid gap-3 rounded-panel border p-5 md:p-6">
                <Bone className="h-6 w-40" />
                <Bone className="h-4 w-3/5" />
                <Bone className="mt-3 h-36 rounded-2xl" />
              </div>
            ))}
          </div>
        </Skeleton>
      </section>
    );
  }
  if (!data) return <Problem compact title="The last 30 days didn’t load" text={error} onRetry={reload} />;
  const days = data.days.slice(-30);
  return (
    <section className="grid gap-4">
      <div className="flex flex-wrap items-center justify-between gap-x-4"><h2 className="text-item">The last 30 days</h2><a href="#analytics" className="text-link">All numbers</a></div>
      {error && <Status note={{ ok: false, text: error }} onRetry={reload} />}
      {days.length ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <Chart title="Website visits" hint={counted(data)} days={days} of={(d) => d.visits} total />
          <Chart title="New members" hint="Who joined and is still here." days={days} of={(d) => d.joined} total />
        </div>
      ) : (
        <Empty icon="poll" title="No days counted yet" text={counted(data)} />
      )}
    </section>
  );
}

function Changes({ log, audit }: { log: Dashboard["log"]; audit: boolean }) {
  return (
    <section>
      <div className="flex min-h-11 flex-wrap items-center justify-between gap-x-4"><h2 className="text-item">Latest changes</h2>{audit && <a href="#audit" className="text-link">Whole audit log</a>}</div>
      {log.length ? (
        <Glide as="ul" className="mt-2 border-b">
          {/* Who can open the audit log finds the rest there. */}
          {log.slice(0, audit ? 5 : undefined).map(({ id, at, name, area, feature, fields }) => {
            const about = all.find((f) => f.id === feature);
            const what = fields.length ? fields.map((id) => about?.fields.find((f) => f.id === id)?.label ?? id).join(", ") : "Other settings";
            return (
              <li key={id} className="flex items-start gap-4 border-t py-3">
                <Icon name={about?.icon ?? views[area]?.icon ?? "settings"} className="mt-1 size-5" />
                <div className="min-w-0 grow">
                  <p className="wrap-anywhere"><b className="font-bold">{textOf(name, "Someone")}</b> changed {textOf(about?.name, textOf(feature, "a setting"))}</p>
                  <p className="text-base text-muted-foreground wrap-anywhere">{what}</p>
                </div>
                <span className="shrink-0 text-right text-base text-muted-foreground max-sm:max-w-20">{when(at)}</span>
              </li>
            );
          })}
        </Glide>
      ) : (
        <Empty className="mt-4" icon="list" title="No changes in the last 90 days" text="When staff change a setting or take an action on the dashboard, it shows here. Entries stay for 90 days." />
      )}
    </section>
  );
}

export const Overview = ({ data: { waiting, log, areas, server }, shown }: { data: Dashboard; shown: View[] }) => (
  <div className="grid grid-cols-1 gap-10">
    <div className="grid grid-cols-1 gap-4 md:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
      <Todo waiting={waiting} />
      <section className="flex flex-col gap-4 rounded-panel border p-3 pt-6">
        <dl className="grid grid-cols-2 gap-4 px-3">
          {([["Members", server.members], ["Online now", server.online]] as const).map(([label, number]) => (
            <div key={label} className="flex min-w-0 flex-col-reverse justify-end"><dt className="text-base text-muted-foreground wrap-anywhere">{label}</dt><dd className="text-section font-bold"><Rolling value={number} /></dd></div>
          ))}
        </dl>
        <nav aria-label="Shortcuts" className="border-t pt-3"><Actions shown={shown} /></nav>
      </section>
    </div>
    {areas.includes("analytics") && <Growth />}
    {areas.length > 0 && <Changes log={log} audit={areas.includes("audit")} />}
  </div>
);
