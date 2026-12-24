import type { Metadata } from "next";
import { FeatureList } from "@/components/feature-list";
import { Icon } from "@/components/icon";
import { Lines } from "@/components/lines";
import { Seen } from "@/components/seen";
import { StaffWanted } from "@/components/staff-wanted";
import { buttonVariants } from "@/components/ui/button";
import type { IconName } from "@/lib/icons";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "About",
  description: "Who Automata Devs is and how we work.",
};

// No project names here, so a new project never changes this page.
const habits: { icon: IconName; title: string; text: string }[] = [
  {
    icon: "code",
    title: "The code is there to read",
    text: "Every project page links to its code on GitHub. You can check what a project does before you use it.",
  },
  {
    icon: "shield",
    title: "Your data stays yours",
    text: "Every project has its own privacy policy. It tells you what is stored, where, and who can see it.",
  },
  {
    icon: "language",
    title: "Made for more than English",
    text: "We add more languages to our projects where we can, so more people can use them in their own.",
  },
];

export default function About() {
  return (
    <>
      <div className="shell pt-8 pb-20 md:pt-14 md:pb-32">
        <h1 className="text-hero leading-[0.86] md:text-hero-wide"><Lines>{["We build", "the extra", "parts"]}</Lines></h1>
        <p className="fade-up mt-10 max-w-[44ch] [--i:3] text-lead leading-snug font-medium md:mt-14">
          Automata Devs is a game and software dev community. We make bots, plugins, mods and apps
          for the places people already play, build and talk.
        </p>
        <Seen>
          <h2 className="mt-24 text-heading leading-none md:mt-36"><Lines>{["How we work"]}</Lines></h2>
        </Seen>
        <FeatureList items={habits} />
        <Seen>
        <h2 className="mt-24 text-heading leading-none md:mt-36"><Lines>{["Talk to us"]}</Lines></h2>
        <p className="fade-up mt-4 max-w-[52ch] text-xl">Ask questions on Discord. Report bugs on the project&apos;s GitHub page. For anything else, email us at <strong className="wrap-anywhere">{site.email}</strong>.</p>
        <div className="fade-up mt-8 flex flex-wrap gap-3 [--i:1]">
          <a href={site.discord} className={buttonVariants({ size: "lg" })}><Icon name="discord" />Open Discord</a>
          <a href={site.github} className={buttonVariants({ size: "lg", variant: "outline" })}><Icon name="github" />Open GitHub</a>
          <a href={`mailto:${site.email}`} className={buttonVariants({ size: "lg", variant: "outline" })}><Icon name="mail" />Email us</a>
        </div>
        <ul className="fade-up mt-6 flex flex-wrap gap-x-8 gap-y-1 text-xl font-semibold [--i:2]">
          {site.socials.map(({ icon, name, href }) => (
            <li key={name}>
              <a href={href} className="inline-flex min-h-11 items-center gap-2.5 decoration-2 underline-offset-6 hover:underline"><Icon name={icon} />{name}</a>
            </li>
          ))}
        </ul>
        </Seen>
      </div>
      <StaffWanted />
    </>
  );
}
