"use client";

import { useEffect, useRef, useState } from "react";
import { Ring, useShown } from "@/components/loading";

type Turnstile = {
  render(box: HTMLElement, options: Record<string, unknown>): string;
  remove(id: string): void;
};
declare global {
  interface Window { turnstile?: Turnstile }
}

// Public, not a secret. The second one is Cloudflare's test key, which always passes and only works with its own test secret.
const siteKey = () => (["localhost", "127.0.0.1"].includes(location.hostname) ? "1x00000000000000000000AA" : "0x4AAAAAAHBLgHKm9UXYpSI2");

let loading: Promise<Turnstile> | undefined;
const load = () => (loading ??= new Promise<Turnstile>((resolve, reject) => {
  const script = document.createElement("script");
  script.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
  script.onload = () => (window.turnstile ? resolve(window.turnstile) : reject());
  script.onerror = () => { script.remove(); reject(); };
  document.head.append(script);
}).catch((error) => { loading = undefined; throw error; }));

/** Cloudflare Turnstile. worker/index.js checks the token, which works once: give this a new key after every try. `onToken` must stay the same function. */
export function BotCheck({ onToken }: { onToken: (token?: string) => void }) {
  const box = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<"loading" | "ready" | "failed" | "expired">("loading");
  const [turn, setTurn] = useState(0);
  const slow = useShown(state === "loading");
  const failed = state === "failed";

  useEffect(() => {
    let id: string | undefined, gone = false;
    const lost = (failed: boolean) => { onToken(undefined); setState(failed ? "failed" : "expired"); };
    load().then((turnstile) => {
      if (gone) return;
      id = turnstile.render(box.current!, {
        sitekey: siteKey(), theme: "light", language: "en",
        // The wide one needs 300 pixels, which a small phone doesn't have.
        size: box.current!.clientWidth < 300 ? "compact" : "flexible",
        "response-field": false,
        callback: (token: string) => { onToken(token); setState("ready"); },
        "expired-callback": () => lost(false),
        "error-callback": () => lost(true),
      });
      setState("ready");
    }).catch(() => gone || lost(true));
    return () => {
      gone = true;
      onToken(undefined);
      if (id) window.turnstile?.remove(id);
    };
  }, [onToken, turn]);

  return (
    <div className="w-full max-w-sm">
      <div className="relative min-h-[70px] w-full" aria-busy={state === "loading"}>
        <div ref={box} />
        {state === "loading" && (
          <p className={`pointer-events-none absolute inset-0 flex items-center gap-2 text-base text-muted-foreground transition-opacity duration-200 ${slow ? "opacity-100" : "opacity-0"}`}>
            <Ring className="size-4" /> Loading the bot check…
          </p>
        )}
        <p role="status" className="sr-only">{state === "loading" ? "Loading the bot check." : state === "ready" ? "Bot check ready." : ""}</p>
      </div>
      <p role="alert" className="mt-2 flex items-start gap-2 font-bold empty:hidden">
        {failed && <><span className="mt-1 shrink-0" aria-hidden="true">!</span><span>The check that you’re not a bot didn’t work. If you use an ad blocker, switch it off for this page. <button type="button" onClick={() => { setState("loading"); setTurn((n) => n + 1); }} className="cursor-pointer underline underline-offset-4">Try again</button></span></>}
      </p>
    </div>
  );
}
