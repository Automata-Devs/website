import { useEffect, useState } from "react";
import { Icon } from "@/components/icon";
import { Button } from "@/components/ui/button";

const accounts = ["GitHub", "Google", "Discord"];
const PERIOD = 30;

/** Made-up digits that change every period, like real codes do. Not a real TOTP. */
const sampleCode = (period: number, account: number) => {
  const digits = String(((period % 9973) * (account * 7841 + 4391) * 97) % 1_000_000).padStart(6, "0");
  return `${digits.slice(0, 3)} ${digits.slice(3)}`;
};

export function KeykeepDemo() {
  const [seconds, setSeconds] = useState<number>();
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    const id = setInterval(() => setSeconds(Math.floor(Date.now() / 1000)), 250);
    return () => clearInterval(id);
  }, []);

  const left = seconds === undefined ? PERIOD : PERIOD - (seconds % PERIOD);

  return (
    <div className="flex flex-col gap-3">
      {accounts.map((name, i) => (
        <div key={name} className="flex flex-wrap items-center justify-between gap-x-4 rounded-2xl bg-background px-5 py-3">
          <span className="font-semibold">{name}</span>
          <span className="text-3xl font-extrabold tracking-wide tabular-nums sm:text-4xl">
            {[...(hidden || seconds === undefined ? "••• •••" : sampleCode(Math.floor(seconds / PERIOD), i))].map((digit, at) => (
              // A new key replays the animation, so only digits that change roll in.
              <span
                key={at + digit}
                className="inline-block animate-[roll_0.6s_var(--ease-glide)_both] whitespace-pre"
                style={{ animationDelay: `${at * 40}ms` }}
              >
                {digit}
              </span>
            ))}
          </span>
        </div>
      ))}
      <div aria-hidden className="mt-2 h-2 overflow-hidden rounded-full bg-border">
        <div
          className="h-full origin-left rounded-full bg-foreground transition-transform duration-1000 ease-linear"
          style={{ transform: `scaleX(${left / PERIOD})` }}
        />
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="tabular-nums">Sample codes, new ones in {left}s</p>
        <Button variant="outline" onClick={() => setHidden(!hidden)}>
          <Icon name={hidden ? "eye" : "hidden"} />
          {hidden ? "Show codes" : "Hide codes"}
        </Button>
      </div>
    </div>
  );
}
