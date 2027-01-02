"use client";

import { useState } from "react";
import { useShown } from "@/components/loading";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { Empty, Problem, RowsSkeleton } from "@/components/ui/states";
import { all, type Area, type Audit, type AuditEntry, type Brief, type Dashboard } from "@/lib/dashboard";
import { usesHour12 } from "@/lib/clock";
import { dateOf, textOf } from "@/lib/format";
import type { Field } from "@/lib/settings";
import { Status, useAnswer } from "./ask";
import { Glide } from "./motion";
import { channelsOf, rolesOf } from "./setting";

type Server = Dashboard["server"];

const day = (at: string) => dateOf(at)?.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" }) ?? "Unknown day";
const time = (at: string) => dateOf(at)?.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", hour12: usesHour12() }) ?? "";

/** A saved value in words. */
function said(field: Field, value: Brief, server: Server): string {
  const names = (options: readonly { value: string; label: string }[]) => [value].flat().filter(Boolean).map((v) => options.find((o) => o.value === v)?.label ?? "something deleted in Discord").join(", ");
  switch (field.type) {
    case "toggle": return value ? "On" : "Off";
    case "choice": case "choices": return names(field.options) || "nothing";
    case "channel": case "channels": return names(channelsOf(server, server.channels.map((c) => c.type))) || "nothing";
    case "role": case "roles": return names(rolesOf(server)) || "nothing";
    case "rows": return `${value} ${value === 1 ? "row" : "rows"}`;
    default: return String(value) || "nothing";
  }
}

function What({ entry: { feature }, field, server }: { entry: AuditEntry; field: AuditEntry["fields"][number]; server: Server }) {
  const [id, before, after] = typeof field === "string" ? [field] : field;
  const setting: Field | undefined = all.find((f) => f.id === feature)?.fields.find((f) => f.id === id);
  if (!setting) return <>{textOf(id, "Unknown setting")}</>;
  if (before === undefined || after === undefined) return <>{setting.label}</>;
  const [old, now] = [said(setting, before, server), said(setting, after, server)];
  // Long texts are cut, so the difference can be in what is missing here
  return <><b className="font-bold">{setting.label}:</b> {old === now ? "changed" : <><span className="text-muted-foreground">{old}</span> <span aria-hidden>→</span><span className="sr-only">is now</span> {now}</>}</>;
}

export function AuditPage({ server, partOf }: { server: Server; partOf: (area: Area) => string }) {
  const [{ page, name, area }, show] = useState({ page: 0, name: "", area: "" });
  const { data, error, of, reload, refreshing } = useAnswer<Audit>(`/dashboard/audit?${new URLSearchParams({ page: String(page), name, area })}`);
  const pending = !data && !error;
  const shown = useShown(pending);
  if (pending || shown) return <RowsSkeleton show={shown} rows={5} label="Loading the audit log…" />;
  if (!data) return <Problem title="The audit log didn’t load" text={error} onRetry={reload} reference />;
  const { entries, more, names, areas } = data;
  const filtered = !!(name || area);
  const stale = refreshing && !!data;
  return (
    <section aria-busy={refreshing || undefined} className="grid grid-cols-1 gap-6">
      <div className="grid gap-4 sm:grid-cols-2 xl:max-w-3xl">
        <div className="min-w-0">
          <label htmlFor="audit-name" className="block font-bold">Who</label>
          <div className="mt-2"><Select id="audit-name" value={name} options={[{ value: "", label: "Everyone" }, ...names.map((n) => ({ value: n, label: textOf(n, "Unknown") }))]} onChange={(name) => show({ page: 0, name, area })} /></div>
        </div>
        <div className="min-w-0">
          <label htmlFor="audit-area" className="block font-bold">Where</label>
          <div className="mt-2"><Select id="audit-area" value={area} options={[{ value: "", label: "Everywhere" }, ...areas.map((a) => ({ value: a, label: partOf(a) }))]} onChange={(area) => show({ page: 0, name, area })} /></div>
        </div>
      </div>
      {error && <Status note={{ ok: false, text: error }} onRetry={reload} />}
      {entries.length ? (
        <div className={`grid gap-8 transition-opacity ${stale ? "opacity-60" : ""}`}>
          {[...Map.groupBy(entries, (entry) => day(entry.at))].map(([title, part]) => (
            <section key={title}>
              <h2 className="mb-2 text-base font-bold tracking-normal">{title}</h2>
              <Glide as="ul" of={of} className="border-b">
                {part.map((entry) => (
                  <li key={entry.id} className="grid gap-x-6 gap-y-1 border-t py-3 md:grid-cols-[3.5rem_minmax(0,15rem)_minmax(0,1fr)]">
                    <span className="text-base text-muted-foreground max-md:order-last">{time(entry.at)}</span>
                    <p className="min-w-0 wrap-anywhere"><b className="font-bold">{textOf(entry.name, "Someone")}</b> in {textOf(all.find((f) => f.id === entry.feature)?.name, textOf(entry.feature, "a setting"))}</p>
                    <ul className="min-w-0 wrap-anywhere">{entry.fields.map((field, at) => <li key={at}><What entry={entry} field={field} server={server} /></li>)}</ul>
                  </li>
                ))}
              </Glide>
            </section>
          ))}
        </div>
      ) : filtered ? (
        <Empty
          icon="search"
          title="No entries match these filters"
          text={`Nothing by ${[name && textOf(name, "that person"), area && partOf(area as Area)].filter(Boolean).join(" in ")} in the last 90 days. Try a wider choice.`}
          action={<Button type="button" variant="outline" onClick={() => show({ page: 0, name: "", area: "" })}>Show everything</Button>}
        />
      ) : (
        <Empty icon="list" title="No activity yet" text="When staff change a setting or take an action on the dashboard, it shows here. Entries stay for 90 days." />
      )}
      {(page > 0 || more) && (
        <div className="flex gap-3">
          <Button variant="outline" disabled={!page || refreshing} onClick={() => show({ page: page - 1, name, area })}>Newer</Button>
          <Button variant="outline" disabled={!more || refreshing} onClick={() => show({ page: page + 1, name, area })}>Older</Button>
        </div>
      )}
    </section>
  );
}
