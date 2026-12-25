"use client";

import { useEffect, useRef, useState } from "react";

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
  const [failed, setFailed] = useState(false);
  const [turn, setTurn] = useState(0);

  useEffect(() => {
    let id: string | undefined, gone = false;
    const lost = (failed: boolean) => { onToken(undefined); setFailed(failed); };
    load().then((turnstile) => {
      if (gone) return;
      id = turnstile.render(box.current!, {
        sitekey: siteKey(), theme: "light", language: "en",
        // The wide one needs 300 pixels, which a small phone doesn't have.
        size: box.current!.clientWidth < 300 ? "compact" : "flexible",
        "response-field": false,
        callback: (token: string) => { onToken(token); setFailed(false); },
        "expired-callback": () => lost(false),
        "error-callback": () => lost(true),
      });
    }).catch(() => gone || lost(true));
    return () => {
      gone = true;
      onToken(undefined);
      if (id) window.turnstile?.remove(id);
    };
  }, [onToken, turn]);

  return (
    <div className="w-full max-w-sm">
      <div ref={box} />
      <p role="alert" className="mt-2 font-bold empty:hidden">
        {failed && <>The check that you’re not a bot didn’t work. If you use an ad blocker, switch it off for this page. <button type="button" onClick={() => { setFailed(false); setTurn((n) => n + 1); }} className="cursor-pointer underline underline-offset-4">Try again</button></>}
      </p>
    </div>
  );
}
