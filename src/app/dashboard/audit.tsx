"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { all, type Area, type Audit, type AuditEntry, type Brief, type Dashboard } from "@/lib/dashboard";
import type { Field } from "@/lib/settings";
import { Status, useAnswer, Waiting, when } from "./ask";
import { Glide } from "./motion";
import { channelsOf, rolesOf } from "./setting";

type Server = Dashboard["server"];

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
  if (!setting) return id;
  if (before === undefined || after === undefined) return setting.label;
  const [old, now] = [said(setting, before, server), said(setting, after, server)];
  // Long texts are cut, so the difference can be in what is missing here
  return <><b className="font-bold">{setting.label}:</b> {old === now ? "changed" : <><span className="text-muted-foreground">{old}</span> <span aria-hidden>→</span><span className="sr-only">is now</span> {now}</>}</>;
}

export function AuditPage({ server, partOf }: { server: Server; partOf: (area: Area) => string }) {
  const [{ page, name, area }, show] = useState({ page: 0, name: "", area: "" });
  const { data, error, of } = useAnswer<Audit>(`/dashboard/audit?${new URLSearchParams({ page: String(page), name, area })}`);
  if (!data) return <Waiting error={error} />;
  const { entries, more, names, areas } = data;
  return (
    <section className="grid grid-cols-1 gap-6">
      <div className="grid gap-x-10 gap-y-4 md:grid-cols-2">
        <div>
          <label htmlFor="audit-name" className="block font-bold">Who</label>
          <div className="mt-2"><Select id="audit-name" value={name} options={[{ value: "", label: "Everyone" }, ...names.map((n) => ({ value: n, label: n }))]} onChange={(name) => show({ page: 0, name, area })} /></div>
        </div>
        <div>
          <label htmlFor="audit-area" className="block font-bold">Where</label>
          <div className="mt-2"><Select id="audit-area" value={area} options={[{ value: "", label: "Everywhere" }, ...areas.map((a) => ({ value: a, label: partOf(a) }))]} onChange={(area) => show({ page: 0, name, area })} /></div>
        </div>
      </div>
      {error && <Status note={{ ok: false, text: error }} />}
      {entries.length ? (
        <Glide as="ul" of={of} className="border-b">
          {entries.map((entry) => (
            <li key={entry.id} className="grid gap-x-16 gap-y-1 border-t py-4 md:grid-cols-2">
              <p><b className="font-bold">{entry.name}</b> in <b className="font-bold">{all.find((f) => f.id === entry.feature)?.name ?? entry.feature}</b><span className="block text-base text-muted-foreground">{when(entry.at)}</span></p>
              <ul className="min-w-0 wrap-anywhere">{entry.fields.map((field, at) => <li key={at}><What entry={entry} field={field} server={server} /></li>)}</ul>
            </li>
          ))}
        </Glide>
      ) : (
        <div className="grid justify-items-start gap-4">
          <p>{name || area ? "Nothing here for this choice." : "Nothing has been done here in the last 90 days."}</p>
          {(name || area) && <Button variant="outline" onClick={() => show({ page: 0, name: "", area: "" })}>Show everything</Button>}
        </div>
      )}
      {(page > 0 || more) && (
        <div className="flex gap-3">
          <Button variant="outline" disabled={!page} onClick={() => show({ page: page - 1, name, area })}>Newer</Button>
          <Button variant="outline" disabled={!more} onClick={() => show({ page: page + 1, name, area })}>Older</Button>
        </div>
      )}
    </section>
  );
}
