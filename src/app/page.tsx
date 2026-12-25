import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { Logo } from "@/components/logo";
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
    <div className="page sections">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(organization) }} />
      <section className="flex items-center justify-between gap-12">
        <div>
          <h1 className="text-page">Bots, plugins, mods</h1>
          <p className="prose mt-6 text-item">
            We are Automata Devs. We make software for Discord, Roblox Studio, Android and the web.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-x-8 gap-y-2">
            <Link href="#projects" className={buttonVariants({ size: "lg" })}>See our projects</Link>
            <a href={site.discord} className="text-link">Join our Discord</a>
          </div>
        </div>
        <Logo className="w-40 shrink-0 max-md:hidden lg:w-64" />
      </section>

      <section id="projects">
        <h2 className="text-section">Projects</h2>
        <ul className="mt-6 border-b md:mt-8">
          {projects.map((p) => (
            // The link covers its whole row.
            <li
              key={p.slug}
              className="group relative grid grid-cols-[1fr_auto] items-center gap-x-6 border-t py-6 has-focus-visible:outline-3 has-focus-visible:outline-offset-4 md:grid-cols-[1fr_1fr_2fr_auto] md:gap-x-8 md:py-8"
            >
              <h3 className="text-item">
                <Link href={`/projects/${p.slug}`} className="underline-offset-6 outline-none group-hover:underline after:absolute after:inset-0">{p.name}</Link>
              </h3>
              <p className="text-muted-foreground max-md:row-start-2">{p.kind}</p>
              {/* The first sentence. The rest is on the page of the project. */}
              <p className="prose max-md:row-start-3 max-md:mt-2">{p.summary.split(/(?<=\.) /)[0]}</p>
              <ArrowRight aria-hidden className="size-6 transition-[translate] duration-150 group-hover:translate-x-0.5 max-md:col-start-2 max-md:row-span-3 max-md:row-start-1" />
            </li>
          ))}
        </ul>
      </section>

      <section className="flex flex-wrap items-center gap-x-6">
        <p>We are looking for volunteers to help run our Discord server. The roles are unpaid.</p>
        <Link href="/roles" className="text-link">See the roles</Link>
      </section>
    </div>
  );
}
