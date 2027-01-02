"use client";

import { useState } from "react";
import { Icon } from "@/components/icon";
import { Button } from "@/components/ui/button";
import { box } from "@/components/ui/field";
import { Empty } from "@/components/ui/states";
import { toast } from "@/components/ui/toast";
import { all, panels, settingHash, settingId, type AnyFeature, type Area, type Dashboard as Data } from "@/lib/dashboard";
import { find, settingHits } from "@/lib/find";
import type { Values } from "@/lib/website";
import { post } from "./ask";
import { Desk, DetailHead, Row, Tag } from "./desk";
import { channelsOf, Select, Setting } from "./setting";
import { settings, views } from "./views";

/** Whether an address is still among the settings, where changes that aren't saved yet stay. */
export function inSettings({ pathname, hash }: URL | Location) {
  const name = hash.slice(1);
  const wanted = settingId(name);
  return pathname === "/dashboard" && (name === "settings" || (settings as string[]).includes(name) || all.some((f) => f.id === wanted));
}

/** Puts the message of a feature in a channel, such as the button that opens a ticket. */
function PostPanel({ feature, server, dirty }: { feature: AnyFeature; server: Data["server"]; dirty: boolean }) {
  const [channel, setChannel] = useState("");
  const [posting, setPosting] = useState(false);
  const id = `${feature.id}-post`;
  const send = async () => {
    if (posting) return;
    setPosting(true);
    const answer = await post<{ ok: true }>("/dashboard/post", { feature: feature.id, channel });
    if ("error" in answer) toast.error(answer.error);
    else toast.ok("Posted");
    setPosting(false);
  };
  return (
    <div className="grid gap-x-8 gap-y-3 border-t pt-6 @xl:grid-cols-2">
      <div>
        <label htmlFor={id} className="block font-bold">Post it in a channel</label>
        <p id={`${id}-hint`} className="max-w-[40ch] text-base text-muted-foreground">{dirty ? "Save your changes first." : "Members use this feature from that message."}</p>
      </div>
      <div className="grid justify-items-start gap-3">
        <div className="w-full"><Select id={id} aria-describedby={`${id}-hint`} value={channel} options={channelsOf(server)} onChange={setChannel} placeholder="Choose a channel" /></div>
        <Button variant="outline" loading={posting} disabled={!channel || dirty} onClick={send}>Post message</Button>
      </div>
    </div>
  );
}

const hrefOf = (feature: AnyFeature) => `#${settingHash(feature.id)}`;
const on = (values: Values) => ("on" in values ? (values.on ? "On" : "Off") : undefined);

/** Every feature of one part on the left, or what a search finds in all of them, and the open one beside it. */
export function SettingsPage({ data, part, feature, drafts, onDraft, onSubmit }: {
  data: Data;
  part: Area;
  feature?: AnyFeature;
  drafts: Record<string, Values>;
  onDraft: (feature: string, draft: Values) => void;
  onSubmit: (e: React.FormEvent) => void;
}) {
  const [query, setQuery] = useState("");
  const open = all.filter(({ area, id }) => data.areas.includes(area) && data.values[id]);
  const parts = settings.filter((area) => open.some((f) => f.area === area));
  const asked = query.trim();
  const listed = asked ? find(asked, settingHits(open)).flatMap((hit) => open.find((f) => hit.href.endsWith(hrefOf(f))) ?? []) : open.filter((f) => f.area === part);
  const dirty = (id: string) => Object.keys(drafts[id] ?? {}).length > 0;
  const saved = feature && data.values[feature.id];
  const draft = (feature && drafts[feature.id]) ?? {};
  const change = (id: string, value: Values[string]) => {
    if (!feature || !saved) return;
    const next = { ...draft, [id]: value };
    if (JSON.stringify(value) === JSON.stringify(saved[id])) delete next[id];
    onDraft(feature.id, next);
  };
  const missing = data.serverError && data.areas.includes("server") && <p className="prose flex items-start gap-2 font-bold"><Icon name="error" /><span>{data.serverError}</span></p>;
  return (
    <form id="settings-form" onSubmit={onSubmit} className="grid grid-cols-1 gap-6">
      {missing}
      <Desk
        open={feature?.id} back={`#${part}`} name={views[part].label}
        start={{ icon: "settings", title: "Choose what to change", text: "Its settings open here. Nothing changes until you save." }}
        list={
          <section>
            <div className="mb-6 grid gap-3">
              <div className="relative">
                <Icon name="search" className="pointer-events-none absolute inset-y-0 left-5 my-auto size-5 text-muted-foreground" />
                <input type="search" aria-label="Search the settings" placeholder="Search the settings" autoComplete="off" value={query} onChange={(e) => setQuery(e.target.value)} onKeyDown={(e) => e.key === "Enter" && e.preventDefault()} className={`${box} min-h-12 rounded-full py-2 pr-5 pl-13 placeholder:text-muted-foreground`} />
              </div>
              {!asked && parts.length > 1 && (
                <nav aria-label="Parts of the settings" className="flex flex-wrap gap-x-5 border-b px-3">
                  {parts.map((area) => <a key={area} href={`#${area}`} aria-current={area === part || undefined} className="-mb-px flex min-h-11 items-center border-b-3 border-transparent hover:border-border aria-[current]:border-foreground aria-[current]:font-bold">{views[area].label}</a>)}
                </nav>
              )}
            </div>
            {listed.length ? (
              <ul aria-label={asked ? "Found settings" : views[part].label}>
                {listed.map((f) => <Row key={f.id} id={f.id} href={hrefOf(f)} here={f === feature} lead={<Icon name={f.icon} className="mx-1 size-6" />} title={f.name} about={asked ? views[f.area].label : f.about} side={dirty(f.id) ? "Not saved" : on(data.values[f.id])} />)}
              </ul>
            ) : asked ? <Empty icon="search" title="Nothing found" text={`No setting matches “${asked}”. Try a shorter word.`} action={<Button variant="outline" onClick={() => setQuery("")}>Clear the search</Button>} />
            : <Empty icon="settings" title="Nothing to change here" text="These settings couldn’t be loaded. Reload the page to try again." />}
          </section>
        }
      >
        {feature && saved && (
          <>
            <DetailHead lead={<Icon name={feature.icon} className="size-10" />} title={feature.name} tag={dirty(feature.id) ? <Tag on>Not saved</Tag> : on(saved) && <Tag>{on(saved)}</Tag>}>{feature.about}</DetailHead>
            <div>
              {feature.fields.map((field) => (
                <Setting key={field.id} field={field} id={`${feature.id}-${field.id}`} value={field.id in draft ? draft[field.id] : saved[field.id]} server={data.server} onChange={(value) => change(field.id, value)} />
              ))}
              {panels.includes(feature.id) && <PostPanel key={feature.id} feature={feature} server={data.server} dirty={dirty(feature.id)} />}
            </div>
          </>
        )}
      </Desk>
    </form>
  );
}
