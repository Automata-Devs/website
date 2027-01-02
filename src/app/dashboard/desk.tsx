"use client";

import { useLayoutEffect, useRef } from "react";
import { Icon } from "@/components/icon";
import { Button, buttonVariants } from "@/components/ui/button";
import { Mentions } from "@/components/mentions";
import { Empty } from "@/components/ui/states";
import type { IconName } from "@/lib/icons";

/** Whether something still waits (filled) or is done (outlined). */
export const Tag = ({ on, children }: { on?: boolean; children: React.ReactNode }) => (
  <span className={`inline-flex shrink-0 items-center rounded-full border px-3 py-0.5 text-base ${on ? "border-foreground bg-foreground font-bold text-background" : "border-muted-foreground"}`}>{children}</span>
);

/** One line of a list. It opens at its own address, so the back button and a shared link work. */
export const Row = ({ id, href, here, lead, title, about, side }: { id: string; href: string; here: boolean; lead: React.ReactNode; title: string; about?: string; side?: string }) => (
  <li>
    <a id={`row-${id}`} href={href} aria-current={here || undefined} className="flex min-h-16 items-center gap-3 rounded-2xl px-3 py-2 transition-colors duration-200 hover:bg-card focus-visible:outline-offset-0 aria-[current]:bg-foreground aria-[current]:text-background">
      {lead}
      <span className="min-w-0 grow">
        <span className="block truncate font-bold" title={title}>{title}</span>
        {about && <span className="block truncate text-base opacity-75" title={about}>{about}</span>}
      </span>
      {side && <span className="max-w-2/5 shrink-0 text-right text-base wrap-anywhere">{side}</span>}
    </a>
  </li>
);

/** The name above a part of a list, with how many are in it. */
export const ListTitle = ({ children, count }: { children: React.ReactNode; count?: number }) => (
  <h2 className="flex items-baseline gap-2 px-3 pb-2 text-base font-bold tracking-normal">{children}{count !== undefined && <span className="font-normal text-muted-foreground">{count}</span>}</h2>
);

/** What is known about something: the names on the left, what they are on the right. */
export const Facts = ({ of }: { of: [name: string, value: string][] }) => (
  <dl className="grid gap-4">
    {of.map(([name, value]) => (
      <div key={name} className="grid gap-x-8 @xl:grid-cols-[11rem_minmax(0,1fr)]">
        <dt className="font-bold">{name}</dt>
        <dd className="min-w-0 wrap-anywhere whitespace-pre-wrap"><Mentions>{value}</Mentions></dd>
      </div>
    ))}
  </dl>
);

/** The top of what is open: a picture or icon, who or what it is, and a button beside it. */
export const DetailHead = ({ lead, title, tag, children, action }: { lead: React.ReactNode; title: string; tag?: React.ReactNode; children?: React.ReactNode; action?: React.ReactNode }) => (
  <div className="flex flex-wrap items-start gap-x-4 gap-y-4">
    {lead}
    <div className="min-w-0 flex-1 basis-48">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1"><h2 className="text-item wrap-anywhere">{title}</h2>{tag}</div>
      {children && <p className="text-base text-muted-foreground wrap-anywhere">{children}</p>}
    </div>
    {action}
  </div>
);

export const Pager = ({ page, more, busy, go }: { page: number; more: boolean; busy?: boolean; go: (page: number) => void }) => (page > 0 || more) && (
  <div className="mt-6 flex gap-3 px-3">
    <Button variant="outline" disabled={!page || busy} onClick={() => go(page - 1)}>Newer</Button>
    <Button variant="outline" disabled={!more || busy} onClick={() => go(page + 1)}>Older</Button>
  </div>
);

/**
 * A list with what is open beside it. Without room for both, what is open takes the place of the list.
 * `open` is the id of what is open, `back` the address of the list, and `next` another one that still waits.
 * `start` stands beside the list while nothing is open.
 */
export function Desk({ open, back, name, list, next, start, children }: {
  open?: string;
  back: string;
  /** Of the list, such as "Applications". */
  name: string;
  list: React.ReactNode;
  next?: { href: string; title: string };
  start: { icon: IconName; title: string; text: string; action?: React.ReactNode };
  children?: React.ReactNode;
}) {
  const side = useRef<HTMLDivElement>(null);
  const detail = useRef<HTMLElement>(null);
  const was = useRef(open);
  const y = useRef(0);
  useLayoutEffect(() => {
    const before = was.current;
    was.current = open;
    if (before === open) return;
    // Without room the two take turns, so the page goes to the top, and later back to where the list was.
    const alone = !side.current?.offsetParent;
    if (open) {
      if (alone) scrollTo({ top: 0, behavior: "instant" });
      detail.current?.focus({ preventScroll: true });
    } else {
      scrollTo({ top: y.current, behavior: "instant" });
      document.getElementById(`row-${before}`)?.focus({ preventScroll: true });
    }
  }, [open]);
  return (
    <div className="@container">
      <div className="grid grid-cols-1 items-start gap-8 @3xl:grid-cols-[minmax(0,21rem)_minmax(0,1fr)]">
        <div ref={side} onClickCapture={() => { y.current = scrollY; }} className={`min-w-0 ${open ? "@max-3xl:hidden" : ""}`}>{list}</div>
        {open ? (
          <section key={open} ref={detail} tabIndex={-1} aria-label="Details" className="@container min-w-0 rounded-panel border-2 border-foreground @3xl:sticky @3xl:top-6 @3xl:max-h-[calc(100svh-3rem)] @3xl:overflow-y-auto">
            <div className="flex items-center justify-between gap-x-6 border-b px-5">
              <a href={back} className="text-link shrink-0 gap-2"><Icon name="arrow" className="size-4 -scale-x-100" />{name}</a>
              {next && <a href={next.href} className="text-link min-w-0 gap-2"><span className="min-w-0 truncate" title={next.title}>Next: {next.title}</span><Icon name="arrow" className="size-4" /></a>}
            </div>
            <div className="grid grid-cols-1 gap-8 p-5 @xl:p-8">
              {children ?? <Empty compact icon="search" title="This one isn’t in the list" text="It may have been removed, or it is on another page of the list." action={<a href={back} className={buttonVariants({ variant: "outline" })}>Back to the list</a>} />}
            </div>
          </section>
        ) : (
          <div className="grid min-h-96 place-content-center justify-items-center gap-3 rounded-panel bg-card p-8 text-center @max-3xl:hidden @3xl:sticky @3xl:top-6">
            <Icon name={start.icon} className="size-10" />
            <p className="text-item font-bold">{start.title}</p>
            <p className="max-w-[36ch] text-muted-foreground">{start.text}</p>
            {start.action && <div className="mt-2">{start.action}</div>}
          </div>
        )}
      </div>
    </div>
  );
}
