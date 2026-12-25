import Link from "next/link";
import { Icon } from "@/components/icon";
import { SiteLink, Words } from "@/components/live";
import { Opening } from "@/components/opening";
import { OpeningLogo } from "@/components/opening-logo";
import { ProjectList } from "@/components/project-list";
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
          animate
          title={["Bots,", "plugins,", "mods"]}
          figure={<OpeningLogo className="w-1/2 md:row-span-2 md:w-full" />}
          text={<p><Words name="intro" /></p>}
          actions={
            <>
              <Link href="#projects" className={buttonVariants({ size: "lg" })}>See our projects</Link>
              <SiteLink to="discord" className={buttonVariants({ size: "lg", variant: "outline" })}><Icon name="discord" />Join our Discord</SiteLink>
            </>
          }
        />

        <section id="projects">
          <h2 className="text-section">Projects</h2>
          <ProjectList />
        </section>
      </div>

      <StaffWanted />
    </>
  );
}
