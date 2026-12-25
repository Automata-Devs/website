import { AnimatedLogo } from "@/components/animated-logo";
import { Icon } from "@/components/icon";
import { Lines } from "@/components/lines";
import { ProjectList } from "@/components/project-list";
import { Seen } from "@/components/seen";
import { StaffWanted } from "@/components/staff-wanted";
import { buttonVariants } from "@/components/ui/button";
import { site } from "@/lib/site";
import Link from "next/link";

const organization = {
  "@context": "https://schema.org",
  "@type": "Organization",
  name: site.name,
  url: site.url,
  logo: `${site.url}/icon.svg`,
  description: site.description,
  email: site.email,
  sameAs: [site.github, site.discord, ...site.socials.map(({ href }) => href)],
};

export default function Home() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(organization) }} />
      <section className="shell relative flex flex-col justify-between gap-10 overflow-x-clip pt-8 pb-16 md:min-h-[min(100svh-6rem,60vw)] md:pt-10 md:pb-14">
        <h1 className="relative text-hero leading-[0.86] md:text-hero-wide">
          <Lines>{["Bots,", "plugins,", "mods"]}</Lines>
        </h1>
        <AnimatedLogo className="w-3/5 md:drift md:absolute md:top-1/2 md:right-[2.5%] md:w-[47%] md:-translate-y-1/2" />
        <div className="relative flex flex-col items-start gap-7">
          <p className="fade-up max-w-[31ch] md:max-lg:max-w-[42vw] [--i:3] text-lead leading-snug font-semibold">
            We are Automata Devs. We make software for Discord, Roblox Studio, Android and the web.
          </p>
          <div className="fade-up flex flex-wrap gap-3 [--i:4]">
            <Link href="#projects" className={buttonVariants({ size: "lg" })}>See our projects<Icon name="arrow" className="size-[1.25em] rotate-90" /></Link>
            <a href={site.discord} className={buttonVariants({ size: "lg", variant: "outline" })}><Icon name="discord" />Join our Discord</a>
          </div>
        </div>
      </section>

      <section id="projects" className="shell pt-12 pb-24 md:pb-36">
        <Seen>
          <h2 className="text-heading leading-none"><Lines>{["Projects"]}</Lines></h2>
          <p className="fade-up mt-3 mb-10 max-w-[52ch] text-xl [--i:1]">Open one to see what it looks like.</p>
        </Seen>
        <ProjectList />
      </section>

      <StaffWanted logo />
    </>
  );
}
