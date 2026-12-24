import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import { Icon } from "@/components/icon";
import { Button } from "@/components/ui/button";

const commands = [
  {
    name: "/warn",
    title: "Warned Noah",
    rows: [["Case", "#12"], ["Reason", "Spamming links"], ["Told by DM", "Yes"]],
  },
  {
    name: "/rank",
    title: "Your rank",
    rows: [["Rank", "#4"], ["Level", "9"], ["Total XP", "4,310"]],
  },
  {
    name: "/leaderboard",
    title: "Most active members",
    rows: [["1st", "Ava"], ["2nd", "Noah"], ["3rd", "Lin"]],
  },
];

export function CogwrightDemo() {
  const [picked, setPicked] = useState(0);
  const { name, title, rows } = commands[picked];

  return (
    <div className="flex flex-col gap-6">
      <div role="group" aria-label="Try a command" className="flex flex-wrap gap-2">
        {commands.map((c, i) => (
          <Button
            key={c.name}
            variant={i === picked ? "default" : "outline"}
            aria-pressed={i === picked}
            onClick={() => setPicked(i)}
          >
            {c.name}
          </Button>
        ))}
      </div>
      <div className="flex gap-3" aria-live="polite">
        <span aria-hidden className="grid size-10 shrink-0 place-items-center rounded-full bg-foreground text-background">
          <Icon name="cogwright" className="size-6" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-bold">Cogwright</p>
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.div
              key={name}
              initial={{ opacity: 0, y: 24, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0 }}
              transition={{ type: "spring", stiffness: 320, damping: 28 }}
              className="mt-2 rounded-2xl bg-background p-5"
            >
              <p className="text-2xl font-extrabold tracking-tight">{title}</p>
              <dl className="mt-3">
                {rows.map(([label, value]) => (
                  <div key={label} className="flex justify-between gap-4 border-t py-2">
                    <dt className="text-muted-foreground">{label}</dt>
                    <dd className="font-semibold">{value}</dd>
                  </div>
                ))}
              </dl>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
