"use client";

import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useState } from "react";
import { BigList, SampleCard, type BigItem } from "@/components/big-list";
import { Icon } from "@/components/icon";
import { Logo } from "@/components/logo";
import { SignInNote } from "@/components/privacy-note";
import { Button, buttonVariants } from "@/components/ui/button";
import { roles } from "@/lib/roles";
import { site } from "@/lib/site";

const access: [string, boolean][] = [
  ["Your username", true],
  ["Your user ID", true],
  ["If you’re in our server", true],
  ["Your messages", false],
  ["Posting as you", false],
];

const AccessSample = () => (
  <SampleCard>
    <p className="fade-up text-2xl font-extrabold tracking-tight">What we can see</p>
    <dl className="mt-3">
      {access.map(([name, yes], i) => (
        <div key={name} className="fade-up flex items-center justify-between gap-4 border-t py-3" style={{ "--i": i + 2 } as React.CSSProperties}>
          <dt className={yes ? "font-semibold" : "text-muted-foreground"}>{name}</dt>
          <dd className="flex items-center gap-2 font-semibold"><Icon name={yes ? "eye" : "hidden"} />{yes ? "Yes" : "No"}</dd>
        </div>
      ))}
    </dl>
  </SampleCard>
);

/** Pick one, and the answer slides in as a message. */
function PickSample({ label, options }: { label: string; options: { pick: string; title: string; text: string }[] }) {
  const [picked, setPicked] = useState(0);
  const { pick, title, text } = options[picked];
  return (
    <SampleCard>
      <div role="group" aria-label={label} className="flex flex-wrap gap-2">
        {options.map((o, i) => (
          <Button key={o.pick} variant={i === picked ? "default" : "outline"} aria-pressed={i === picked} onClick={() => setPicked(i)}>{o.pick}</Button>
        ))}
      </div>
      <div className="mt-6 flex gap-3" aria-live="polite">
        <span aria-hidden className="grid size-10 shrink-0 place-items-center rounded-full bg-foreground text-background"><Logo className="w-6" /></span>
        <div className="min-w-0 flex-1">
          <p className="font-bold">Automata Devs</p>
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.div
              key={pick}
              initial={{ opacity: 0, y: 24, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0 }}
              transition={{ type: "spring", stiffness: 320, damping: 28 }}
              className="mt-2 rounded-2xl bg-background p-5"
            >
              <p className="text-2xl leading-tight font-extrabold tracking-tight">{title}</p>
              <p className="mt-2">{text}</p>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </SampleCard>
  );
}

const steps: BigItem[] = [
  {
    id: "sign-in", title: "Sign in", icon: "discord", label: "With Discord",
    text: "We only read your username, your user ID and your membership in our server. We can’t post or see your messages.",
    // The worker answers /login, so it needs a full page load.
    action: <><a href="/login" className={buttonVariants({ size: "lg" })}><Icon name="discord" />Continue with Discord</a><SignInNote /></>,
    sample: <AccessSample />,
  },
  {
    id: "check", title: "Quick check", icon: "shield", label: "Server members only",
    text: "Staff applications are open to members of our Discord server. If you’re not in it yet, you can join first.",
    action: <a href={site.discord} className={buttonVariants({ size: "lg" })}><Icon name="discord" />Join the server</a>,
    sample: <PickSample label="Are you in the server?" options={[
      { pick: "I’m in the server", title: "You’re good to go", text: "The form opens right away, and we already know your username." },
      { pick: "I’m not in it yet", title: "Join the server first", text: "Then come back and check again." },
    ]} />,
  },
  {
    id: "form", title: "The form", icon: "apply", label: "About 5 minutes",
    text: "Choose a role and tell us about yourself. You can apply for one role at a time.",
    action: <Link href="/roles" className={buttonVariants({ size: "lg" })}>Compare the roles<Icon name="arrow" /></Link>,
    sample: <PickSample label="Pick a role" options={roles.map((r) => ({ pick: r.name, title: r.about, text: `${r.job![0]}.` }))} />,
  },
  {
    id: "answer", title: "Your answer", icon: "messages", label: "By Discord DM",
    text: "Our bot messages you when there’s a decision. Keep direct messages from server members turned on so it can reach you.",
    sample: <PickSample label="See each answer" options={[
      { pick: "Approved", title: "You’re in!", text: "The team contacts you on Discord with the next steps." },
      { pick: "Not this time", title: "It’s not the end of the world", text: "Improve your answers and apply again whenever you’re ready." },
    ]} />,
  },
];

/** The steps of applying, opening the same way as the projects on the home page. */
export const StaffSteps = ({ signedIn }: { signedIn: boolean }) => <BigList items={signedIn ? steps.slice(1) : steps} />;
