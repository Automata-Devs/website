import type { Metadata } from "next";
import { Icon } from "@/components/icon";
import { Email } from "@/components/legal";
import { SiteLink } from "@/components/live";
import { AboutSections } from "@/components/about-sections";
import { StaffWanted } from "@/components/staff-wanted";
import { buttonVariants } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "About",
  description: "Who Automata Devs is and how we work.",
};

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
        <AboutSections />
        <section>
          <h2 className="reveal text-section">Talk to us</h2>
          <p className="reveal prose mt-4">Ask on the <a href="/support" className="underline underline-offset-4">support page</a>, or on Discord. Report bugs on the project&apos;s GitHub page. For anything else, email us at <Email />.</p>
          <div className="reveal mt-8 flex flex-wrap gap-3">
            <a href="/support" className={buttonVariants({ size: "lg" })}>Get support</a>
            <SiteLink to="discord" className={buttonVariants({ size: "lg", variant: "outline" })}><Icon name="discord" />Open Discord</SiteLink>
            <SiteLink to="github" className={buttonVariants({ size: "lg", variant: "outline" })}><Icon name="github" />Open GitHub</SiteLink>
          </div>
        </section>
      </div>
      <StaffWanted />
    </>
  );
}
