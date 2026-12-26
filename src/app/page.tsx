import Link from "next/link";
import { CommunityBand } from "@/components/community";
import { HeroFigure } from "@/components/hero-figure";
import { Icon } from "@/components/icon";
import { SiteLink, Words } from "@/components/live";
import { Opening } from "@/components/opening";
import { PlatformStrip } from "@/components/platform-strip";
import { ProjectGrid } from "@/components/project-grid";
import { Releases } from "@/components/releases";
import { Rows } from "@/components/rows";
import { SectionHead } from "@/components/section-head";
import { StaffWanted } from "@/components/staff-wanted";
import { buttonVariants } from "@/components/ui/button";
import { principles } from "@/lib/principles";
import { site } from "@/lib/site";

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
      <div className="relative">
        <div aria-hidden className="glow pointer-events-none absolute inset-x-0 -top-24 h-[44rem]" />
        <div className="page sections relative">
          <Opening
            eyebrow="Software team and community"
            titleClass="text-page text-[clamp(2.75rem,1.4rem+5.4vw,6.25rem)]"
            title={["We build", "the missing", <span key="pieces" className="text-accent">pieces.</span>]}
            figure={<HeroFigure />}
            text={<p><Words name="intro" /></p>}
            actions={
              <>
                <Link href="/projects" className={buttonVariants({ size: "lg" })}>Explore our projects<Icon name="arrow" className="size-4" /></Link>
                <SiteLink to="discord" className={buttonVariants({ size: "lg", variant: "outline" })}><Icon name="discord" />Join our Discord</SiteLink>
              </>
            }
          />

          <section aria-labelledby="build">
            <SectionHead eyebrow="What we build" title="One team, four platforms" id="build">
              <p>Bots, plugins and apps for the places people already play, build and talk.</p>
            </SectionHead>
            <div className="mt-8 md:mt-10"><PlatformStrip /></div>
          </section>

          <section id="projects" aria-labelledby="projects-title">
            <SectionHead eyebrow="Projects" title="Things we have made" id="projects-title">
              <Link href="/projects" className="text-link text-foreground">All projects, with filters</Link>
            </SectionHead>
            <div className="mt-8 md:mt-10"><ProjectGrid /></div>
          </section>

          <section aria-labelledby="how">
            <SectionHead eyebrow="How we work" title="Small tools, made with care" id="how">
              <p>Four habits every project follows, whatever it runs on.</p>
            </SectionHead>
            <Rows items={principles} numbered />
          </section>

          <Releases />

          <CommunityBand />
        </div>
      </div>

      <StaffWanted />
    </>
  );
}
