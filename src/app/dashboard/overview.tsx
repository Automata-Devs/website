"use client";

import { useShown } from "@/components/loading";
import { Icon } from "@/components/icon";
import { buttonVariants } from "@/components/ui/button";
import { Bone, Empty, Problem, Skeleton } from "@/components/ui/states";
import { all, type Analytics, type Area, type Dashboard } from "@/lib/dashboard";
import type { IconName } from "@/lib/icons";
import { textOf } from "@/lib/format";
import { Chart, counted } from "./analytics";
import { Status, useAnswer, when } from "./ask";
import { Glide, Rolling } from "./motion";

type Views = Record<Area, { label: string; icon: IconName }>;
const turn = (i: number) => ({ "--i": i }) as React.CSSProperties;

/** How the server is now, next to the greeting. */
export const Now = ({ server }: { server: Dashboard["server"] }) => (
  <dl className="rise ink grid grid-cols-2 gap-4 rounded-panel p-6 [--i:2] md:p-8">
    {([["Members", server.members], ["Online now", server.online]] as const).map(([label, number]) => (
      <div key={label} className="flex min-w-0 flex-col-reverse justify-end">
        <dt className="wrap-anywhere">{label}</dt>
        <dd className="text-name font-bold"><Rolling value={number} /></dd>
      </div>
    ))}
  </dl>
);

/** One button per part where someone waits for an answer. Dark while there is something to do. */
const Todo = ({ waiting, views }: { waiting: Dashboard["waiting"]; views: Views }) => {
  const parts = Object.entries(waiting ?? {}) as [keyof typeof waiting, number][];
  if (!parts.length) return null;
  return (
    <section>
      <h2 className="rise text-section [--i:3]">{parts.some(([, n]) => n) ? "Waiting for a decision" : "Nothing is waiting for a decision"}</h2>
      <ul className="mt-6 grid gap-2 sm:grid-cols-[repeat(auto-fit,minmax(11rem,1fr))] sm:gap-4">
        {parts.map(([area, n], i) => (
          <li key={area} className="rise" style={turn(4 + i)}>
            {/* A row on a phone, a tile when there is room. */}
            <a href={`#${area}`} className={`group grid h-full grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1 rounded-panel px-5 py-3 transition-[scale,background-color,color] duration-300 ease-glide hover:scale-102 active:scale-98 active:duration-100 sm:grid-cols-[1fr_auto] sm:gap-y-0 sm:p-6 ${n ? "ink" : "bg-card"}`}>
              <Icon name={views[area].icon} className="row-span-2 size-8 sm:row-span-1" />
              <span className="col-start-2 row-start-1 min-w-0 font-bold wrap-anywhere sm:col-span-2 sm:row-start-3">{views[area].label}</span>
              <span className="col-start-2 row-start-2 min-w-0 text-item font-bold wrap-anywhere sm:col-span-2 sm:row-start-2 sm:mt-6 sm:text-name"><Rolling value={n} /></span>
              <Icon name="arrow" className="col-start-3 row-span-2 row-start-1 size-5 transition-[translate] duration-300 ease-glide group-hover:translate-x-1 sm:col-start-2 sm:row-span-1 sm:row-start-1" />
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
};

/** The last 30 days, for who may see the numbers. */
function Growth() {
  const { data, error, reload } = useAnswer<Analytics>("/dashboard/analytics", "counts visits");
  const pending = !data && !error;
  const shown = useShown(pending);
  // The room the charts take, so what is below stays where it is.
  if (pending || shown) {
    return (
      <section className="rise">
        <Skeleton show={shown} label="Loading the last 30 days…">
          <Bone className="h-9 w-56 max-w-full rounded-2xl" />
          <div className="mt-6 grid grid-cols-1 gap-x-10 gap-y-12 md:grid-cols-2">
            {[0, 1].map((i) => (
              <div key={i} className="grid gap-3 border-t-2 border-foreground pt-5">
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
    <section className="rise grid gap-4">
      <h2 className="text-section">The last 30 days</h2>
      {error && <Status note={{ ok: false, text: error }} onRetry={reload} />}
      {days.length ? (
        <div className="reveal mt-2 grid grid-cols-1 gap-x-10 gap-y-12 md:grid-cols-2">
          <Chart title="Website visits" hint={counted(data)} days={days} of={(d) => d.visits} total />
          <Chart title="New members" hint="Who joined and is still here." days={days} of={(d) => d.joined} total />
        </div>
      ) : (
        <Empty icon="poll" title="No days counted yet" text={counted(data)} />
      )}
      <a href="#analytics" className={`${buttonVariants({ variant: "outline" })} mt-2 self-start`}>Open analytics</a>
    </section>
  );
}

export const Overview = ({ data: { waiting, log, areas }, views }: { data: Dashboard; views: Views }) => {
  const audit = areas.includes("audit");
  return (
    <div className="grid grid-cols-1 gap-16">
      <Todo waiting={waiting} views={views} />
      {areas.includes("analytics") && <Growth />}
      <section>
        <h2 className="reveal text-section">Latest changes</h2>
        {log.length ? (
          <Glide as="ul" className="mt-6 border-b">
            {/* Who can open the audit log finds the rest there. */}
            {log.slice(0, audit ? 6 : undefined).map(({ id, at, name, area, feature, fields }) => {
              const about = all.find((f) => f.id === feature);
              const what = fields.length ? fields.map((id) => about?.fields.find((f) => f.id === id)?.label ?? id).join(", ") : "Other settings";
              return (
                // The last one can be near the end of the page, where there is less left to scroll.
                <li key={id} className="reveal grid gap-x-16 gap-y-1 border-t py-4 last:[animation-range:entry_0%_entry_5rem] md:grid-cols-2">
                  <div className="flex min-w-0 items-start gap-4">
                    <Icon name={about?.icon ?? views[area]?.icon ?? "settings"} className="mt-1 size-6" />
                    <p className="min-w-0 wrap-anywhere"><b className="font-bold">{textOf(name, "Someone")}</b> changed <b className="font-bold">{textOf(about?.name, textOf(feature, "a setting"))}</b><span className="block text-base text-muted-foreground">{when(at)}</span></p>
                  </div>
                  <p className="min-w-0 wrap-anywhere max-md:pl-10">{what}</p>
                </li>
              );
            })}
          </Glide>
        ) : (
          <Empty className="mt-6" icon="list" title="No changes in the last 90 days" text="When staff change a setting or take an action on the dashboard, it shows here. Entries stay for 90 days." />
        )}
        {audit && <a href="#audit" className={`${buttonVariants({ variant: "outline" })} mt-6`}>Open the audit log</a>}
      </section>
    </div>
  );
};
