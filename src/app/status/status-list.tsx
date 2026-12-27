"use client";

import { useEffect, useState } from "react";
import { Icon } from "@/components/icon";
import { Rows } from "@/components/rows";
import { usesHour12 } from "@/lib/clock";
import { useMe } from "@/lib/live";

/** What worker/index.js answers on /status.json. */
type Health = { website: boolean; bot: { online: boolean; since: number | null }; checked: string };

const EVERY = 60e3;
const stamp = (hour12: boolean) => ({
  when: new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", hour12 }),
  time: new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", second: "2-digit", hour12 }),
});

const State = ({ up, text }: { up: boolean | null; text: string }) => (
  <span className="flex flex-col gap-1">
    <span className="flex items-center gap-2 font-bold">
      <Icon name={up === null ? "pending" : up ? "success" : "error"} />
      {up === null ? "Checking…" : up ? "Working" : "Not working"}
    </span>
    <span className="text-muted-foreground">{text}</span>
  </span>
);

/** Asks the Worker now and every minute. No answer at all means the website itself is down. */
export function StatusList() {
  const [health, setHealth] = useState<Health | "down" | null>(null);
  const { when, time } = stamp(useMe().clock === "12" || usesHour12());
  useEffect(() => {
    const check = () =>
      fetch("/status.json", { cache: "no-store", signal: AbortSignal.timeout(8000) })
        .then((res): Promise<Health | "down"> | "down" => (res.ok ? res.json() : "down"))
        .catch((): "down" => "down")
        .then(setHealth);
    check();
    const timer = setInterval(check, EVERY);
    return () => clearInterval(timer);
  }, []);
  const known = health && health !== "down" ? health : null;
  const website = health === null ? null : Boolean(known?.website);
  const bot = health === null ? null : Boolean(known?.bot.online);
  return (
    <section>
      <h2 className="text-section">Right now</h2>
      <Rows
        items={[
          { icon: "home", title: "Website", text: <State up={website} text={website === false ? "Pages may load, but applications, appeals and the dashboard can’t be used." : "Pages, applications, appeals and the staff dashboard."} /> },
          { icon: "bot", title: "Discord bot", text: <State up={bot} text={known?.bot.since ? `Online since ${when.format(known.bot.since)}.` : bot === false ? "The bot is offline or reconnecting. It tries again on its own." : "Commands, tickets and moderation in our server."} /> },
        ]}
      />
      {known && <p className="mt-4 text-base text-muted-foreground">Last checked at <time dateTime={known.checked}>{time.format(new Date(known.checked))}</time>.</p>}
    </section>
  );
}
