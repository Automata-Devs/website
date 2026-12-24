import { motion } from "motion/react";
import { useState } from "react";
import { Icon } from "@/components/icon";

const start = [
  { label: "Night", votes: 3 },
  { label: "Sunset", votes: 2 },
  { label: "Storm", votes: 1 },
];

const Message = ({ from, className, children }: { from: string; className: string; children: React.ReactNode }) => (
  <div className={`fade-up flex gap-3 ${className}`}>
    <span aria-hidden className="grid size-10 shrink-0 place-items-center rounded-full bg-foreground font-bold text-background">
      {from[0]}
    </span>
    <div className="min-w-0 flex-1">
      <p className="font-bold">{from}</p>
      {children}
    </div>
  </div>
);

export function TeamChatDemo() {
  const [vote, setVote] = useState<number>();
  const total = 6 + (vote === undefined ? 0 : 1);

  return (
    <div className="flex flex-col gap-5">
      <Message from="Mika" className="[--i:4]">
        <p>
          I moved the bridge. Look at <span className="rounded bg-foreground px-1.5 text-background">#OldBridge</span>
        </p>
      </Message>
      <Message from="Sam" className="[--i:11]">
        <p>Which sky do we ship?</p>
        <div className="mt-3 flex flex-col gap-2">
          {start.map(({ label, votes }, i) => {
            const count = votes + (vote === i ? 1 : 0);
            return (
              <button
                key={label}
                type="button"
                aria-pressed={vote === i}
                onClick={() => setVote(vote === i ? undefined : i)}
                className="relative flex min-h-12 cursor-pointer items-center justify-between overflow-hidden rounded-xl bg-background px-4 font-semibold"
              >
                <motion.span
                  aria-hidden
                  className="absolute inset-0 origin-left bg-border"
                  initial={false}
                  animate={{ scaleX: count / total }}
                  transition={{ type: "spring", stiffness: 180, damping: 24 }}
                />
                <span className="relative flex items-center gap-2">
                  {vote === i && <Icon name="check" />}
                  {label}{vote === i && ", your vote"}
                </span>
                <span className="relative tabular-nums">{count}</span>
              </button>
            );
          })}
        </div>
      </Message>
    </div>
  );
}
