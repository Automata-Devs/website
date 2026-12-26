import Link from "next/link";
import { Icon } from "@/components/icon";
import { SiteLink, Words } from "@/components/live";
import { Opening } from "@/components/opening";
import { OpeningLogo } from "@/components/opening-logo";
import { ProjectList } from "@/components/project-list";
import { Releases } from "@/components/releases";
import { StaffWanted } from "@/components/staff-wanted";
import { buttonVariants } from "@/components/ui/button";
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
      <div className="page sections">
        <Opening
          title={["Bots,", "plugins,", "mods"]}
          figure={
            <div className="relative grid aspect-square w-3/5 place-items-center justify-self-center md:w-full">
              <div className="open-icon absolute inset-[4%] rounded-full bg-card" />
              <OpeningLogo className="relative w-4/5 translate-x-[4%]" />
            </div>
          }
          text={<p><Words name="intro" /></p>}
          actions={
            <>
              <Link href="#projects" className={buttonVariants({ size: "lg" })}>See our projects</Link>
              <SiteLink to="discord" className={buttonVariants({ size: "lg", variant: "outline" })}><Icon name="discord" />Join our Discord</SiteLink>
            </>
          }
        />

        <section id="projects">
          <h2 className="reveal title-rule text-section">Projects</h2>
          <ProjectList />
        </section>

        <Releases />
      </div>

      <StaffWanted />
    </>
  );
}
