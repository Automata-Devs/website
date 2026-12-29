"use client";

import { Popover } from "@base-ui/react/popover";
import Link from "next/link";
import { useShown } from "@/components/loading";
import { Icon } from "@/components/icon";
import { Avatar } from "@/components/ui/avatar";
import { buttonVariants } from "@/components/ui/button";
import { Bone, Empty, Problem, Skeleton } from "@/components/ui/states";
import { count, numberOrNull, textOf } from "@/lib/format";
import { reloadTeam, useMe, useTeamState, type Group } from "@/lib/live";

type Person = Group["people"][number];

/** A card like a profile on this site: who they are, and a way to talk when they allow it. */
function PersonCard({ person, role }: { person: Person; role: string }) {
  const me = useMe();
  const mine = me.id === person.id;
  const chat = `/chat?with=${person.id}`;
  const name = textOf(person.name, "Team member");
  const rating = numberOrNull(person.rating);
  const ratings = numberOrNull(person.ratings);
  return (
    <Popover.Root>
      <Popover.Trigger className="flex max-w-full min-w-0 cursor-pointer items-center gap-3 rounded-full border py-1.5 pr-4 pl-1.5 transition-[background-color,scale] duration-300 ease-glide hover:bg-card active:scale-97">
        <Avatar src={person.picture} name={name} className="size-8" />
        <span className="min-w-0 truncate font-bold" title={name}>{name}</span>
        {person.pronouns && <span className="shrink-0 text-muted-foreground">{textOf(person.pronouns)}</span>}
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Positioner side="bottom" sideOffset={8} className="z-50">
          <Popover.Popup className="ink grid w-72 origin-(--transform-origin) gap-4 rounded-panel p-4 outline-none transition-[opacity,scale] duration-200 ease-glide data-ending-style:scale-97 data-ending-style:opacity-0 data-starting-style:scale-97 data-starting-style:opacity-0">
            <div className="flex items-center gap-3">
              <Avatar src={person.picture} name={name} className="size-16" />
              <div className="min-w-0">
                <p className="truncate text-item font-bold" title={name}>{name}</p>
                {person.username && <p className="truncate text-base text-muted-foreground" title={`@${person.username}`}>@{person.username}</p>}
              </div>
            </div>
            <p className="text-base text-muted-foreground wrap-anywhere">{[(person.roles?.length ? person.roles : [role]).map((r) => textOf(r)).filter(Boolean).join(" • "), textOf(person.pronouns)].filter(Boolean).join(" · ")}</p>
            {rating != null && rating >= 0 && rating <= 5 && ratings && ratings > 0 ? <p className="text-base"><span aria-label={`${rating.toFixed(1)} out of 5`}>★ {rating.toFixed(1)}</span> <span className="text-muted-foreground">from {count(ratings)} {ratings === 1 ? "rating" : "ratings"}</span></p> : null}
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
  const shown = useShown(state === "loading");
  if (state === "loading") {
    return (
      <Skeleton show={shown} label="Loading the team…">
        <Bone className="h-6 w-full max-w-[48ch]" />
        <Bone className="mt-2 h-6 w-3/4 max-w-[48ch]" />
        <div className="mt-6 border-b">
          {[0, 1, 2].map((row) => (
            <div key={row} className="grid gap-4 border-t py-5 md:grid-cols-2 md:gap-x-16">
              <Bone className="h-7 w-40" />
              <div className="flex flex-wrap gap-3">
                {Array.from({ length: row === 1 ? 1 : 3 }, (_, pill) => <Bone key={pill} className="h-11 w-36 max-w-full" />)}
              </div>
            </div>
          ))}
        </div>
      </Skeleton>
    );
  }
  if (state === "failed") {
    return (
      <Problem
        title="The team list didn’t load"
        text="Discord or our server didn’t answer. The rest of the page still works."
        onRetry={reloadTeam}
      />
    );
  }
  const listed = groups.filter((group) => (group.people ?? []).length > 0);
  if (!listed.length) {
    return <Empty icon="people" title="Nobody is listed on the team yet" text="Staff who run the server and the projects show here. Check again in a moment, or see the staff roles to learn what the team does." />;
  }
  return (
    <>
      <p className="prose">The people who run the server and the projects. Open someone to see their roles and, when people have rated them, their average rating. If they allow messages, you can talk with them here on the website.</p>
      <dl className="mt-6 border-b">
        {listed.map(({ role, people }) => (
          <div key={role} className="grid gap-x-16 gap-y-4 border-t py-5 md:grid-cols-2">
            <dt className="text-item font-bold wrap-anywhere">{textOf(role, "Team")}</dt>
            <dd className="flex min-w-0 flex-wrap gap-3">
              {people.map((person) => <PersonCard key={person.id} person={person} role={role} />)}
            </dd>
          </div>
        ))}
      </dl>
    </>
  );
};
