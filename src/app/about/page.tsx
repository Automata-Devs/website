import type { Metadata } from "next";
import { Icon } from "@/components/icon";
import { Email } from "@/components/legal";
import { SiteLink } from "@/components/live";
import { Rows, type Row } from "@/components/rows";
import { StaffWanted } from "@/components/staff-wanted";
import { Team } from "@/components/team";
import { buttonVariants } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "About",
  description: "Who Automata Devs is and how we work.",
};

// No project names here, so a new project never changes this page.
const habits: Row[] = [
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
      <div className="page sections">
        <section>
          <h1 className="rise open-rule py-1 pl-6 text-page md:pl-10">We build <br className="max-md:hidden" />the extra parts</h1>
          <p className="rise prose mt-8 font-sub text-item [--i:2] md:pl-10 pl-6">
            Automata Devs is a game and software dev community. We make bots, plugins, mods and apps
            for the places people already play, build and talk.
          </p>
        </section>
        <section>
          <h2 className="reveal text-section">How we work</h2>
          <Rows items={habits} />
        </section>
        <Team />
        <section>
          <h2 className="reveal text-section">Talk to us</h2>
          <p className="reveal prose mt-4">Ask questions on Discord. Report bugs on the project&apos;s GitHub page. For anything else, email us at <Email />.</p>
          <div className="reveal mt-8 flex flex-wrap gap-3">
            <SiteLink to="discord" className={buttonVariants({ size: "lg" })}><Icon name="discord" />Open Discord</SiteLink>
            <SiteLink to="github" className={buttonVariants({ size: "lg", variant: "outline" })}><Icon name="github" />Open GitHub</SiteLink>
          </div>
        </section>
      </div>
      <StaffWanted />
    </>
  );
}
