"use client";

import { useCallback, useState } from "react";
import { BotCheck } from "@/components/bot-check";
import { Icon } from "@/components/icon";
import { Opening } from "@/components/opening";
import { buttonVariants } from "@/components/ui/button";
import { site } from "@/lib/site";

// What worker/index.js answers when it can't let someone in. After the last two, the check can be done again on this page.
const problems: Record<string, string> = {
  link: "This link is too old or not complete. Press the button under the rules again to get a new one.",
  join: "You’re not in our Discord server anymore. Join it again, then press the button under the rules.",
  role: "You passed the check, but our bot couldn’t open the server for you. Please message a moderator.",
  busy: "That was too many tries in a short time. Wait a minute, then press the button under the rules again.",
  check: "The check didn’t go through. Please do it again.",
  failed: "Something went wrong on our side. Please do the check again.",
};

const Rules = ({ children }: { children: React.ReactNode }) => <a href={site.rules} className={buttonVariants({ size: "lg" })}><Icon name="discord" />{children}</a>;

export function Verify() {
  const [state, setState] = useState<"check" | "sending" | "done" | keyof typeof problems>("check");
  const [tries, setTries] = useState(0);

  const send = useCallback(async (token?: string) => {
    if (!token) return;
    setState("sending");
    const error = await fetch("/verify/check", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ pass: location.hash.slice(1), check: token }) })
      .then(async (response) => (response.ok ? "" : ((await response.json()) as { error: string }).error))
      .catch(() => "failed");
    setState(error ? (Object.hasOwn(problems, error) ? error : "failed") : "done");
    // Each token works once
    if (["check", "failed"].includes(error)) setTries((n) => n + 1);
  }, []);

  if (state === "done") return <Opening title={["You’re", "in"]} icon="success" text={<p>Thanks for agreeing to the rules. The whole server is open to you now.</p>} actions={<Rules>Back to the server</Rules>} />;
  if (["link", "join", "role", "busy"].includes(state)) {
    return <Opening title={["That", "didn’t", "work"]} icon="error" text={<p>{problems[state]}</p>}
      actions={state === "join" ? <a href={site.discord} className={buttonVariants({ size: "lg" })}><Icon name="discord" />Join the server</a> : <Rules>Open the rules</Rules>} />;
  }
  return (
    <Opening
      title={["Are you", "human?"]}
      icon="shield"
      text={<><p>One quick check, and the rest of our Discord server opens for you.</p>{tries > 0 && state !== "sending" && <p role="alert" className="font-bold">{problems[state]}</p>}</>}
      actions={<><BotCheck key={tries} onToken={send} /><p role="status" className="basis-full empty:hidden">{state === "sending" && "Opening the server…"}</p></>}
    />
  );
}
