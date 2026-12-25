import Link from "next/link";
import { ViewTransition } from "react";
import { Icon } from "@/components/icon";
import { IfListed, SiteLink, Words } from "@/components/live";
import { Star } from "@/components/logo";
import { Opening } from "@/components/opening";
import { OpeningLogo } from "@/components/opening-logo";
import { StaffWanted } from "@/components/staff-wanted";
import { buttonVariants } from "@/components/ui/button";
import { projects, site } from "@/lib/site";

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
          <ul className="mt-6 border-b-2 border-foreground md:mt-8">
            {projects.map((p) => (
              // The link covers its whole row.
              <IfListed key={p.slug} slug={p.slug}>
                <li
                  className="group relative grid grid-cols-[1fr_auto] items-center gap-x-8 gap-y-2 border-t-2 border-foreground py-6 has-focus-visible:outline-3 has-focus-visible:outline-offset-4 md:grid-cols-[1fr_1fr_auto] md:py-8"
                >
                  <h3 className="text-name">
                    <Link href={`/projects/${p.slug}`} className="outline-none after:absolute after:inset-0">
                      <ViewTransition name={`project-${p.slug}`} share="name" default="none">
                        <span className="inline-block">{p.name}</span>
                      </ViewTransition>
                    </Link>
                  </h3>
                  <div className="max-md:col-span-2">
                    <p className="flex items-center gap-2 font-bold"><Icon name={p.slug} className="size-6" />{p.kind}</p>
                    {/* The first sentence. The rest is on the page of the project. */}
                    <p className="prose mt-1">{p.summary.split(/(?<=\.) /)[0]}</p>
                  </div>
                  <Star className="star-turn size-8 max-md:col-start-2 max-md:row-start-1 md:size-10" />
                </li>
              </IfListed>
            ))}
          </ul>
        </section>
      </div>

      <StaffWanted />
    </>
  );
}
