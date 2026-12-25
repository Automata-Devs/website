"use client";

import { Icon } from "@/components/icon";
import { buttonVariants } from "@/components/ui/button";
import { all, type Analytics, type Area, type Dashboard } from "@/lib/dashboard";
import type { IconName } from "@/lib/icons";
import { Chart, counted } from "./analytics";
import { useAnswer, Waiting, when } from "./ask";
import { Glide, Rolling } from "./motion";

type Views = Record<Area, { label: string; icon: IconName }>;
const turn = (i: number) => ({ "--i": i }) as React.CSSProperties;

/** How the server is now, next to the greeting. */
export const Now = ({ server }: { server: Dashboard["server"] }) => (
  <dl className="rise ink grid grid-cols-2 gap-4 rounded-panel p-6 [--i:2] md:p-8">
    {([["Members", server.members], ["Online now", server.online]] as const).map(([label, number]) => (
      <div key={label} className="flex flex-col-reverse justify-end">
        <dt>{label}</dt>
        <dd className="text-name font-bold tabular-nums"><Rolling value={number} /></dd>
      </div>
    ))}
  </dl>
);

/** One button per part where someone waits for an answer. Dark while there is something to do. */
const Todo = ({ waiting, views }: { waiting: Dashboard["waiting"]; views: Views }) => {
  const parts = Object.entries(waiting) as [keyof typeof waiting, number][];
  if (!parts.length) return null;
  return (
    <section>
      <h2 className="rise text-section [--i:3]">{parts.some(([, n]) => n) ? "Waiting for a decision" : "Nothing is waiting for a decision"}</h2>
      <ul className="mt-6 grid gap-2 sm:grid-cols-[repeat(auto-fit,minmax(11rem,1fr))] sm:gap-4">
        {parts.map(([area, n], i) => (
          <li key={area} className="rise" style={turn(4 + i)}>
            {/* A row on a phone, a tile when there is room. */}
            <a href={`#${area}`} className={`group grid h-full grid-cols-[auto_1fr_auto_auto] items-center gap-x-4 rounded-panel px-5 py-3 transition-[scale,background-color,color] duration-300 ease-glide hover:scale-102 active:scale-98 active:duration-100 sm:grid-cols-[1fr_auto] sm:p-6 ${n ? "ink" : "bg-card"}`}>
              <Icon name={views[area].icon} className="size-8" />
              <span className="font-bold sm:col-span-2 sm:row-start-3">{views[area].label}</span>
              <span className="text-name font-bold tabular-nums sm:col-span-2 sm:row-start-2 sm:mt-6"><Rolling value={n} /></span>
              <Icon name="arrow" className="size-5 transition-[translate] duration-300 ease-glide group-hover:translate-x-1 sm:col-start-2 sm:row-start-1" />
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
};

/** The last 30 days, for who may see the numbers. */
function Growth() {
  const { data, error } = useAnswer<Analytics>("/dashboard/analytics", "counts visits");
  // The room the charts take, so what is below stays where it is.
  if (!data) return <div className="min-h-[49rem] md:min-h-[28rem]"><Waiting error={error} /></div>;
  const days = data.days.slice(-30);
  return (
    <section className="rise">
      <h2 className="text-section">The last 30 days</h2>
      <div className="reveal mt-6 grid grid-cols-1 gap-x-10 gap-y-12 md:grid-cols-2">
        <Chart title="Website visits" hint={counted(data)} days={days} of={(d) => d.visits} total />
        <Chart title="New members" hint="Who joined and is still here." days={days} of={(d) => d.joined} total />
      </div>
      <a href="#analytics" className={`${buttonVariants({ variant: "outline" })} mt-6`}>Open analytics</a>
    </section>
  );
}

export const Overview = ({ data: { waiting, log, areas }, views, sections }: { data: Dashboard; views: Views; sections: React.ReactNode }) => {
  const audit = areas.includes("audit");
  return (
    <div className="grid grid-cols-1 gap-16">
      <Todo waiting={waiting} views={views} />
      {sections}
      {areas.includes("analytics") && <Growth />}
      <section>
        <h2 className="reveal text-section">Latest changes</h2>
        {log.length ? (
          <Glide as="ul" className="mt-6 border-b">
            {/* Who can open the audit log finds the rest there. */}
            {log.slice(0, audit ? 6 : undefined).map(({ id, at, name, area, feature, fields }) => {
              const about = all.find((f) => f.id === feature);
              return (
                // The last one can be near the end of the page, where there is less left to scroll.
                <li key={id} className="reveal grid gap-x-16 gap-y-1 border-t py-4 last:[animation-range:entry_0%_entry_5rem] md:grid-cols-2">
                  <div className="flex items-start gap-4">
                    <Icon name={about?.icon ?? views[area].icon} className="mt-1 size-6" />
                    <p className="min-w-0 wrap-anywhere"><b className="font-bold">{name}</b> changed <b className="font-bold">{about?.name ?? feature}</b><span className="block text-base text-muted-foreground">{when(at)}</span></p>
                  </div>
                  <p className="min-w-0 wrap-anywhere max-md:pl-10">{fields.map((id) => about?.fields.find((f) => f.id === id)?.label ?? id).join(", ")}</p>
                </li>
              );
            })}
          </Glide>
        ) : <p className="mt-4">Nothing has been changed here in the last 90 days.</p>}
        {audit && <a href="#audit" className={`${buttonVariants({ variant: "outline" })} mt-6`}>Open the audit log</a>}
      </section>
    </div>
  );
};
