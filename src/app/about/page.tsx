import type { Metadata } from "next";
import { StaffWanted } from "@/components/staff-wanted";
import { buttonVariants } from "@/components/ui/button";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "About",
  description: "Who Automata Devs is and how we work.",
};

const habits = [
  {
    title: "The code is there to read",
    text: "Team Chat, Keykeep, Cogwright and Refract all have their code on GitHub. You can check what they do before you install them.",
  },
  {
    title: "Your data stays yours",
    text: "Keykeep encrypts your keys on your phone and has no ads or tracking. Team Chat keeps messages inside your own Roblox place.",
  },
  {
    title: "Made for more than English",
    text: "Keykeep comes in twelve languages and Team Chat in six. Anyone can send us a translation for Team Chat.",
  },
];

export default function About() {
  return (
    <>
      <div className="shell pt-8 pb-20 md:pt-14 md:pb-32">
        <h1 className="text-hero leading-[0.86] md:text-hero-wide">We build<br />the extra<br />parts</h1>
        <p className="mt-10 max-w-[44ch] text-lead leading-snug font-medium md:mt-14">
          Automata Devs is a game and software dev community. We make bots, plugins, mods and apps
          for the places people already play, build and talk.
        </p>
        <h2 className="mt-24 text-heading leading-none md:mt-36">How we work</h2>
        <dl className="mt-8 border-b-2 border-foreground md:mt-12">
          {habits.map(({ title, text }) => (
            <div key={title} className="grid gap-2 border-t-2 border-foreground py-6 lg:grid-cols-2 lg:gap-20 lg:py-8">
              <dt className="text-2xl leading-tight font-extrabold tracking-tight md:text-4xl">{title}</dt>
              <dd className="max-w-[52ch] text-xl">{text}</dd>
            </div>
          ))}
        </dl>
        <h2 className="mt-24 text-heading leading-none md:mt-36">Talk to us</h2>
        <p className="mt-4 max-w-[52ch] text-xl">Ask questions on Discord. Report bugs on the project&apos;s GitHub page.</p>
        <div className="mt-8 flex flex-wrap gap-3">
          <a href={site.discord} className={buttonVariants({ size: "lg" })}>Open Discord</a>
          <a href={site.github} className={buttonVariants({ size: "lg", variant: "outline" })}>Open GitHub</a>
        </div>
      </div>
      <StaffWanted />
    </>
  );
}
