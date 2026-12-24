import { motion } from "motion/react";
import { useId, useState } from "react";
import { Icon } from "@/components/icon";
import { Button } from "@/components/ui/button";

export function RefractDemo() {
  const id = useId();
  const [name, setName] = useState("Robin");
  const [dark, setDark] = useState(false);
  const shown = name.trim() || "Your name";

  return (
    <div className="flex flex-col gap-5">
      <motion.div
        layout
        className={`${dark ? "ink" : "bg-background"} rounded-3xl px-5 py-7 text-center transition-colors duration-500`}
      >
        <span aria-hidden className="mx-auto grid size-16 place-items-center rounded-full bg-foreground text-3xl font-extrabold text-background">
          {shown[0].toUpperCase()}
        </span>
        <p className="mt-3 text-3xl font-extrabold tracking-tight break-words">{shown}</p>
        <ul className="mx-auto mt-4 flex max-w-xs flex-col gap-2 font-semibold">
          {["My games", "My art", "Say hello"].map((label) => (
            <li key={label} className="rounded-xl bg-card py-2.5">{label}</li>
          ))}
        </ul>
      </motion.div>
      <div className="flex flex-wrap items-end gap-3">
        <div className="min-w-40 flex-1">
          <label htmlFor={id} className="font-semibold">Your name</label>
          <input
            id={id}
            value={name}
            maxLength={24}
            autoComplete="off"
            onChange={(e) => setName(e.target.value)}
            className="mt-1 min-h-11 w-full rounded-xl border-2 border-foreground bg-background px-4"
          />
        </div>
        <Button variant="outline" onClick={() => setDark(!dark)}>
          <Icon name={dark ? "sun" : "moon"} />
          {dark ? "Make it light" : "Make it dark"}
        </Button>
      </div>
    </div>
  );
}
