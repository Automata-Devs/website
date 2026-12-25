import Link from "next/link";
import { Icon } from "@/components/icon";
import { Machine } from "@/components/machine";
import { ProjectShots } from "@/components/project-shots";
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
        <section>
          <div className="grid items-end gap-x-16 gap-y-5 md:grid-cols-2">
            <h1 className="max-w-[15ch] text-page">We build bots, plugins, mods and apps.</h1>
            <div>
              <p className="prose">Automata Devs is a game and software dev community. We make things for Discord, Roblox Studio, Android and the web.</p>
              <a href={site.discord} className={`${buttonVariants({ variant: "main" })} mt-5`}><Icon name="discord" />Join our Discord</a>
            </div>
          </div>
          <div className="mt-8 md:mt-10"><Machine /></div>
        </section>

        <section id="projects">
          <h2 className="text-section">Projects up close</h2>
          <ul className="mt-8 grid gap-14 md:mt-10 md:gap-20">
            {projects.map((p) => (
              <li key={p.slug} className="grid gap-x-16 gap-y-5 md:grid-cols-[2fr_3fr]">
                <div>
                  <h3 className="text-item">{p.name}</h3>
                  <p className="prose mt-1">{p.summary}</p>
                  <Link href={`/projects/${p.slug}`} className="text-link mt-2">Open {p.name}</Link>
                </div>
                <ProjectShots slug={p.slug} />
              </li>
            ))}
          </ul>
        </section>
      </div>
      <StaffWanted />
    </>
  );
}
