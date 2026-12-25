import Link from "next/link";
import { ViewTransition } from "react";
import { Ending } from "@/components/ending";
import { Star } from "@/components/logo";
import { OpeningLogo } from "@/components/opening-logo";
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
        <section className="grid grid-cols-1 items-center gap-8 md:grid-cols-2 md:gap-16">
          <h1 className="text-page md:self-end">
            {["Bots,", "plugins,", "mods"].map((line, i) => (
              <span key={line} className="open-line">
                <span style={{ "--i": i } as React.CSSProperties}>{line} </span>
              </span>
            ))}
          </h1>
          <OpeningLogo className="w-1/2 md:row-span-2 md:w-full" />
          <div className="md:self-start">
            <p className="max-w-[31ch] text-item text-pretty">
              We are Automata Devs. We make software for Discord, Roblox Studio, Android and the web.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="#projects" className={buttonVariants({ size: "lg" })}>See our projects</Link>
              <a href={site.discord} className={buttonVariants({ size: "lg", variant: "outline" })}>Join our Discord</a>
            </div>
          </div>
        </section>

        <section id="projects">
          <h2 className="text-section">Projects</h2>
          <ul className="mt-6 border-b-2 border-foreground md:mt-8">
            {projects.map((p) => (
              // The link covers its whole row.
              <li
                key={p.slug}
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
                  <p className="font-bold">{p.kind}</p>
                  {/* The first sentence. The rest is on the page of the project. */}
                  <p className="prose">{p.summary.split(/(?<=\.) /)[0]}</p>
                </div>
                <Star className="star-turn size-8 max-md:col-start-2 max-md:row-start-1 md:size-10" />
              </li>
            ))}
          </ul>
        </section>
      </div>

      <Ending>
        <div>
          <h2 className="text-name">Discord staff wanted</h2>
          <p className="mt-4 text-item">Help run a game and software dev community. Volunteer role, unpaid.</p>
        </div>
        <Link href="/staff" className={buttonVariants({ size: "lg" })}>Apply for staff</Link>
      </Ending>
    </>
  );
}
