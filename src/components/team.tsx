"use client";

import { Popover } from "@base-ui/react/popover";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Icon } from "@/components/icon";
import { buttonVariants } from "@/components/ui/button";
import { reloadTeam, useMe, useTeamState, type Group } from "@/lib/live";

type Person = Group["people"][number];

/** A card like a profile on this site: who they are, and a way to talk when they allow it. */
function PersonCard({ person, role }: { person: Person; role: string }) {
  const me = useMe();
  const mine = me.id === person.id;
  const chat = `/chat?with=${person.id}`;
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
            <p className="text-base text-muted-foreground">{[(person.roles?.length ? person.roles : [role]).join(" • "), person.pronouns].filter(Boolean).join(" · ")}</p>
            {person.rating != null && person.ratings ? <p className="text-base"><span aria-label={`${person.rating} out of 5`}>★ {person.rating.toFixed(1)}</span> <span className="text-muted-foreground">from {person.ratings} {person.ratings === 1 ? "rating" : "ratings"}</span></p> : null}
            {person.messages && !mine && (
              me.name
                ? <Link href={chat} className={buttonVariants()}><Icon name="messages" />Message</Link>
                : <a href={`/login?to=${encodeURIComponent(chat)}`} className={buttonVariants()}><Icon name="messages" />Sign in to message</a>
            )}
            {mine && <Link href="/chat" className={buttonVariants({ variant: "outline" })}><Icon name="messages" />Your chats</Link>}
            {mine && (
              <p className="text-base text-muted-foreground">
                {person.messages
                  ? "Messages are open. People talk to you on this website, not on Discord."
                  : <>Messages are closed. Open them in <a href="/settings" className="text-link">Settings</a>.</>}
              </p>
            )}
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  );
}

/** The staff, kept up to date from their roles in Discord. A failed load is not shown as an empty team. */
export const Team = () => {
  const { state, groups } = useTeamState();
  const [late, setLate] = useState(false);
  useEffect(() => {
    if (state !== "loading") return;
    const timer = setTimeout(() => setLate(true), 500);
    return () => clearTimeout(timer);
  }, [state]);
  if (state === "loading") return late ? <p role="status" className="text-muted-foreground">Loading the team…</p> : null;
  if (state === "failed") {
    return (
      <div className="grid justify-items-start gap-4">
        <p className="prose">The team list could not be loaded. Discord or our server didn’t answer.</p>
        <button type="button" onClick={reloadTeam} className="min-h-11 cursor-pointer rounded-full border-2 border-foreground px-4 font-bold">Try again</button>
      </div>
    );
  }
  if (!groups.length) return <p className="prose">Nobody is listed on the team yet.</p>;
  return (
    <>
      <p className="prose">The people who run the server and the projects. Open someone to see their roles and, when people have rated them, their average rating. If they allow messages, you can talk with them here on the website.</p>
      <dl className="mt-6 border-b">
        {groups.map(({ role, people }) => (
          <div key={role} className="grid gap-x-16 gap-y-4 border-t py-5 md:grid-cols-2">
            <dt className="text-item font-bold">{role}</dt>
            <dd className="flex flex-wrap gap-3">
              {people.map((person) => <PersonCard key={person.id} person={person} role={role} />)}
            </dd>
          </div>
        ))}
      </dl>
    </>
  );
};
