"use client";

import { Popover } from "@base-ui/react/popover";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { box } from "@/components/ui/field";
import { useMe, useTeam, type Group } from "@/lib/live";

type Person = Group["people"][number];

const problems: Record<string, string> = {
  text: "Write a message, up to 500 characters.",
  signin: "Your sign-in has ended. Sign in again, then send it.",
  closed: "They aren’t taking messages.",
  busy: "That was too many messages in a short time. Wait a minute.",
  failed: "We couldn’t send that. Try again.",
};

/** A card like a Discord profile: who they are, and a message when they allow one. */
function PersonCard({ person, role }: { person: Person; role: string }) {
  const me = useMe();
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [problem, setProblem] = useState<string>();
  const [sent, setSent] = useState(false);
  const mine = me.id === person.id;
  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    if (mine || !text.trim()) return setProblem(mine ? undefined : "text");
    setSending(true);
    setProblem(undefined);
    const error = await fetch("/team/message", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ id: person.id, text }) })
      .then(async (res) => (res.ok ? undefined : ((await res.json()) as { error: string }).error)).catch(() => "failed");
    setSending(false);
    if (error) return setProblem(Object.hasOwn(problems, error) ? error : "failed");
    setText("");
    setSent(true);
  };
  return (
    <Popover.Root>
      <Popover.Trigger className="flex cursor-pointer items-center gap-3 rounded-full border py-1.5 pr-4 pl-1.5 transition-[background-color,scale] duration-300 ease-glide hover:bg-card active:scale-97">
        {/* eslint-disable-next-line @next/next/no-img-element -- a small picture from our own Worker, no resizing needed */}
        <img src={person.picture} alt="" width={32} height={32} loading="lazy" className="size-8 rounded-full bg-foreground/10" />
        {person.name}
        {person.pronouns && <span className="text-muted-foreground">{person.pronouns}</span>}
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Positioner side="bottom" sideOffset={8} className="z-50">
          <Popover.Popup className="ink grid w-72 origin-(--transform-origin) gap-4 rounded-panel p-4 outline-none transition-[opacity,scale] duration-200 ease-glide data-ending-style:scale-97 data-ending-style:opacity-0 data-starting-style:scale-97 data-starting-style:opacity-0">
            <div className="flex items-center gap-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={person.picture} alt="" width={64} height={64} className="size-16 rounded-full bg-card object-cover" />
              <div className="min-w-0">
                <p className="truncate text-item font-bold">{person.name}</p>
                {person.username && <p className="truncate text-base text-muted-foreground">@{person.username}</p>}
              </div>
            </div>
            <p className="text-base text-muted-foreground">{[role, person.pronouns].filter(Boolean).join(" · ")}</p>
            {person.messages && (mine || me.name) && (
              <form onSubmit={send} className="grid gap-3">
                <label className="font-bold" htmlFor={`note-${person.id}`}>Message</label>
                <textarea id={`note-${person.id}`} maxLength={500} disabled={mine} value={text} onChange={(e) => { setText(e.target.value); setSent(false); }} placeholder={mine ? "Other people write here." : "They get this on Discord."} className={`${box} min-h-24 text-base disabled:opacity-60`} />
                {mine
                  ? <p className="text-base text-muted-foreground">Messages are open. This is what other people can send you.</p>
                  : (
                    <div className="flex flex-wrap items-center gap-3">
                      <Button type="submit" disabled={sending}>{sending ? "Sending…" : "Send"}</Button>
                      <p role="status" className="text-base empty:hidden">{sent && "Sent."}</p>
                    </div>
                  )}
                <p role="alert" className="text-base font-bold empty:hidden">{problem && problems[problem]}</p>
              </form>
            )}
            {person.messages && !mine && !me.name && <a href="/login?to=/about" className="text-link">Sign in to send a message</a>}
            {mine && !person.messages && <p className="text-base text-muted-foreground">Messages are closed. Open them in <a href="/settings" className="text-link">Settings</a>.</p>}
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  );
}

/** The staff, kept up to date from their roles in Discord. Gone when nobody is listed. */
export const Team = () => {
  const groups = useTeam();
  return groups.length > 0 && (
    <section>
      <h2 className="text-section">The team</h2>
      <p className="prose mt-4">The people who run the server and the projects. Open someone to see them. A message reaches them on Discord when they allow it.</p>
      <dl className="mt-6 border-b md:mt-8">
        {groups.map(({ role, people }) => (
          <div key={role} className="grid gap-x-16 gap-y-4 border-t py-6 md:grid-cols-2">
            <dt className="text-item font-bold">{role}</dt>
            <dd className="flex flex-wrap gap-3">
              {people.map((person) => <PersonCard key={person.id} person={person} role={role} />)}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
};
