import type { Metadata } from "next";
import Link from "next/link";
import { Icon } from "@/components/icon";
import { Email } from "@/components/legal";
import { SiteLink } from "@/components/live";
import { Opening } from "@/components/opening";
import { PlatformStrip } from "@/components/platform-strip";
import { Rows } from "@/components/rows";
import { SectionHead } from "@/components/section-head";
import { StaffWanted } from "@/components/staff-wanted";
import { buttonVariants } from "@/components/ui/button";
import { principles } from "@/lib/principles";

export const metadata: Metadata = {
  title: "About",
  description: "Who Automata Devs is, what we build, how we work and how to reach us.",
};

// No project names here, so a new project never changes this page.
export default function About() {
  return (
    <>
      <div className="page sections">
        <Opening
          eyebrow="About us"
          title={["We build", "the extra", "parts"]}
          icon="people"
          text={<p>Automata Devs is a game and software dev community. We make bots, plugins and apps for the places people already play, build and talk.</p>}
        />

        <section aria-labelledby="mission" className="reveal grid gap-8 border-t pt-10 md:grid-cols-[1fr_1.3fr] md:gap-16 md:pt-14">
          <div>
            <p className="eyebrow"><span aria-hidden className="h-px w-8 bg-accent" />What drives us</p>
            <h2 id="mission" className="mt-4 text-section">Useful first, then beautiful</h2>
          </div>
          <div className="prose flex flex-col gap-4 text-item text-muted-foreground">
            <p>Most of what we make adds something to a platform you already use, instead of asking you to move somewhere new.</p>
            <p>We like tools that do one job properly, explain themselves and respect the people who use them.</p>
          </div>
        </section>

        <section aria-labelledby="build">
          <SectionHead eyebrow="What we build" title="Where our software runs" id="build" />
          <div className="mt-8 md:mt-10"><PlatformStrip /></div>
        </section>

        <section aria-labelledby="how">
          <SectionHead eyebrow="How we work" title="Four habits" id="how" />
          <Rows items={principles} numbered />
        </section>

        <section aria-labelledby="code" className="grid gap-6 md:grid-cols-2">
          <div className="reveal notch panel p-6 md:p-10">
            <Icon name="github" className="size-8" />
            <h2 id="code" className="mt-6 text-section">Code you can read</h2>
            <p className="mt-4 text-muted-foreground">The code of every project is public on GitHub, so you can see what it does. Public doesn&apos;t always mean free to reuse: each project has its own licence, linked on its page. Want to build on our code? <Email subject="Using your code" /></p>
          </div>
          <div className="reveal notch panel p-6 md:p-10">
            <Icon name="people" className="size-8 text-accent" />
            <h2 className="mt-6 text-section">Run with volunteers</h2>
            <p className="mt-4 text-muted-foreground">People from our community help run the Discord server as volunteer staff. They answer questions, keep things friendly and help with events.</p>
            <Link href="/roles" className="text-link mt-4 text-foreground">See the staff roles</Link>
          </div>
        </section>

        <section aria-labelledby="talk">
          <SectionHead eyebrow="Contact" title="Talk to us" id="talk">
            <p>Ask questions on Discord. Report bugs on the project&apos;s GitHub page. For anything else, email us at <Email />.</p>
          </SectionHead>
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
