"use client";

import { useState } from "react";
import { useShown } from "@/components/loading";
import { Button, buttonVariants, choiceVariants } from "@/components/ui/button";
import { box, cover, ring, Tick } from "@/components/ui/field";
import { MentionField } from "@/components/ui/mention-field";
import { Empty, FormSkeleton, Problem } from "@/components/ui/states";
import { toast } from "@/components/ui/toast";
import { limits, type Messages } from "@/lib/dashboard";
import { useMe } from "@/lib/live";
import { post, useAnswer } from "./ask";
import { Sure } from "./people";
import { Select } from "./setting";

type Kind = "announcement" | "message";
type Draft = { kind: Kind; channel: string; title: string; text: string; link: string; ping: boolean; news: boolean; picture?: File };
export const blank: Draft = { kind: "announcement", channel: "", title: "", text: "", link: "", ping: false, news: false };
const kinds: Record<Kind, string> = { announcement: "Announcement", message: "Plain message" };

/** What it is on the left, the field on the right, like a setting. */
const Line = ({ label, id, hint, children }: { label: string; id: string; hint?: string; children: React.ReactNode }) => (
  <div className="grid gap-x-16 gap-y-3 border-t py-6 md:grid-cols-2">
    <div className="min-w-0">
      <label htmlFor={id} className="block font-bold wrap-anywhere">{label}</label>
      {hint && <p id={`${id}-hint`} className="max-w-[40ch] text-base text-muted-foreground">{hint}</p>}
    </div>
    <div className="min-w-0">{children}</div>
  </div>
);

/** The draft lives in the dashboard, so it is still there after a look at another part. */
export function MessagesPage({ draft, setDraft }: { draft: Draft; setDraft: (draft: Draft) => void }) {
  const { data, error, reload } = useAnswer<Messages>("/dashboard/messages");
  const [posting, setPosting] = useState(false);
  const confirm = useMe().confirm !== false;
  const pending = !data && !error;
  const shown = useShown(pending);
  if (pending || shown) return <FormSkeleton show={shown} rows={4} label="Loading where you can post…" />;
  if (!data) return <Problem title="The channels didn’t load" text={error} onRetry={reload} reference />;
  if (!data.channels.length) {
    return (
      <Empty
        icon="messages"
        title="No channel you can post in"
        text="None of the channels that you can see in Discord are channels the bot can write in. Ask an administrator to check the bot’s access, or try again after it changes."
        action={<Button variant="outline" onClick={reload}>Check again</Button>}
      />
    );
  }

  const announcement = data.announce && draft.kind === "announcement";
  const kind = announcement ? "announcement" : "message";
  const { channel, title, text, link, picture } = draft;
  const ping = announcement && !!data.role && draft.ping;
  const place = data.channels.find((c) => c.id === channel)?.name;
  const full = text.trim() || (!announcement && picture);
  const change = (part: Partial<Draft>) => setDraft({ ...draft, ...part });

  const send = async () => {
    if (posting) return;
    setPosting(true);
    const form = new FormData();
    for (const [name, value] of Object.entries({ kind, channel, text, ...(announcement && { title, link, ping: ping ? "yes" : "", news: draft.news ? "yes" : "" }) })) form.set(name, value);
    if (picture) form.set("picture", picture);
    const answer = await post<{ url: string }>("/dashboard/messages", form);
    if ("error" in answer) toast.error(answer.error);
    else {
      setDraft({ ...blank, kind, channel });
      toast.ok(`Posted in #${place}`, { action: <a href={answer.url} target="_blank" rel="noreferrer" className="text-link shrink-0 text-base">Open</a> });
    }
    setPosting(false);
  };

  return (
    <section>
      {data.announce ? (
        <fieldset disabled={posting} className="mb-8 flex flex-wrap gap-3">
          <legend className="sr-only">What to post</legend>
          {(Object.keys(kinds) as Kind[]).map((k) => (
            <label key={k} className="relative inline-flex">
              <input type="radio" name="kind" checked={kind === k} onChange={() => change({ kind: k })} className={cover} />
              <span className={`${choiceVariants({ selected: kind === k, off: posting })} ${ring}`}>{kinds[k]}</span>
            </label>
          ))}
        </fieldset>
      ) : <p className="mb-8 text-muted-foreground">Announcements are switched off in the settings of the bot, so this posts plain messages.</p>}
      <fieldset disabled={posting} className="min-w-0 border-b">
        <Line id="message-channel" label="Channel" hint="Only channels that you can see in Discord.">
          <Select id="message-channel" aria-describedby="message-channel-hint" disabled={posting} value={channel} options={data.channels.map((c) => ({ value: c.id, label: `#${c.name}` }))} onChange={(v) => change({ channel: v })} placeholder="Choose a channel" />
        </Line>
        {announcement && (
          <Line id="message-title" label="Title" hint="Optional.">
            <input id="message-title" aria-describedby="message-title-hint" maxLength={limits.title} value={title} onChange={(e) => change({ title: e.target.value })} className={`${box} min-h-14 rounded-full px-6`} />
          </Line>
        )}
        <Line id="message-text" label="Text" hint="Discord formatting such as **bold** works. Mentions become links and notify nobody.">
          <MentionField id="message-text" aria-describedby="message-text-hint" maxLength={limits[kind]} value={text} onChange={(e) => change({ text: e.target.value })} />
          {text.length > limits[kind] && <p role="status" className="mt-2 text-base font-bold">That is {text.length - limits[kind]} characters too long for a plain message.</p>}
        </Line>
        <Line id="message-picture" label="Picture" hint="Optional. PNG, JPG, WebP or GIF, at most 10 MB.">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <span className="relative inline-flex max-w-full">
              {/* Empty after each choice, so the same file can be chosen again. */}
              <input id="message-picture" type="file" accept="image/png,image/jpeg,image/webp,image/gif" aria-describedby="message-picture-hint" onChange={(e) => { const file = e.target.files?.[0]; if (file) change({ picture: file }); e.target.value = ""; }} className={cover} />
              <span aria-hidden className={`${buttonVariants({ variant: "outline" })} ${posting ? "border-border bg-none text-muted-foreground" : ""} ${ring}`}>{picture ? "Choose another" : "Choose a picture"}</span>
            </span>
            {picture && <><span className="min-w-0 truncate" title={picture.name}>{picture.name}</span><button type="button" onClick={() => change({ picture: undefined })} className="text-link cursor-pointer">Remove</button></>}
          </div>
        </Line>
        {announcement && (
          <>
            <Line id="message-link" label="Link for a button" hint="Optional. The button says “Read more”.">
              <input id="message-link" type="url" inputMode="url" placeholder="https://" aria-describedby="message-link-hint" maxLength={limits.link} value={link} onChange={(e) => change({ link: e.target.value })} className={`${box} min-h-14 rounded-full px-6 placeholder:text-muted-foreground`} />
            </Line>
            {data.role && (
              <Line id="message-ping" label={`Notify ${data.role}`} hint="Everyone with this role gets a notification.">
                <span className="relative flex min-h-11 w-fit max-w-full items-center gap-4">
                  <input id="message-ping" type="checkbox" aria-describedby="message-ping-hint" checked={ping} onChange={(e) => change({ ping: e.target.checked })} className={cover} />
                  <Tick />
                  <span aria-hidden className="min-w-0 wrap-anywhere">Notify them</span>
                </span>
              </Line>
            )}
            <Line id="message-news" label="News page" hint="Also shows it on the news page of the website, where anyone can read it.">
              <span className="relative flex min-h-11 w-fit items-center gap-4">
                <input id="message-news" type="checkbox" aria-describedby="message-news-hint" checked={draft.news} onChange={(e) => change({ news: e.target.checked })} className={cover} />
                <Tick />
                <span aria-hidden>Show it there</span>
              </span>
            </Line>
          </>
        )}
      </fieldset>
      <div className="mt-6">
        {/* A change after the first press asks again. */}
        {confirm
          ? <Sure key={JSON.stringify([draft, picture?.name])} disabled={posting || !place || !full || text.length > limits[kind]} loading={posting} ask={`Post this in #${place}${ping ? ` and notify ${data.role}` : ""}${announcement && draft.news ? " and on the news page" : ""}?`} onClick={send}>Post as the bot</Sure>
          : <Button type="button" loading={posting} disabled={!place || !full || text.length > limits[kind]} onClick={send}>Post as the bot</Button>}
      </div>
    </section>
  );
}
