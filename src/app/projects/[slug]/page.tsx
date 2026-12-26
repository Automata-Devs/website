import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ViewTransition } from "react";
import { Demo } from "@/components/demos";
import { Ending } from "@/components/ending";
import { Icon } from "@/components/icon";
import { NextProject, ProjectStatus, SiteLink } from "@/components/live";
import { Star } from "@/components/logo";
import { SectionHead } from "@/components/section-head";
import { Stage } from "@/components/stage";
import { buttonVariants } from "@/components/ui/button";
import type { IconName } from "@/lib/icons";
import { platforms, projects, site, stages } from "@/lib/site";

export const dynamicParams = false;
export const generateStaticParams = () => projects.map(({ slug }) => ({ slug }));

const find = async (params: PageProps<"/projects/[slug]">["params"]) => {
  const { slug } = await params;
  return projects.find((p) => p.slug === slug) ?? notFound();
};

export async function generateMetadata({ params }: PageProps<"/projects/[slug]">): Promise<Metadata> {
  const project = await find(params);
  const title = `${project.name}, ${project.kind}`;
  return { title, description: project.summary, openGraph: { title: `${title} | ${site.name}`, description: project.summary } };
}

export default async function ProjectPage({ params }: PageProps<"/projects/[slug]">) {
  const project = await find(params);
  const platform = platforms.find((p) => p.id === project.platform)!;
  const resources: { icon: IconName; label: string; href: string; note: string }[] = [
    { icon: "github", label: "Source code", href: project.source, note: "Read the code on GitHub" },
    ...(project.changelog ? [{ icon: "clock" as const, label: "Changelog", href: project.changelog, note: "What changed in each version" }] : []),
    ...(project.docs ? [{ icon: "docs" as const, label: project.docs.label, href: project.docs.href, note: "Documentation" }] : []),
    ...(project.website ? [{ icon: "browser" as const, label: "Website", href: project.website, note: new URL(project.website).host }] : []),
    { icon: "question", label: "Report a problem", href: `${project.source}/issues`, note: "Open an issue on GitHub" },
    { icon: "shield", label: "Privacy policy", href: project.privacy, note: `What ${project.name} stores` },
    ...(project.terms ? [{ icon: "roles" as const, label: "Terms of use", href: project.terms, note: "The rules for using it" }] : []),
    { icon: "lock", label: "Licence", href: project.licence.href, note: project.licence.name },
  ];
  const software = {
    "@context": "https://schema.org",
    "@type": project.platform === "web" ? "WebApplication" : "SoftwareApplication",
    name: project.name,
    description: project.summary,
    applicationCategory: project.platform === "discord" ? "CommunicationApplication" : project.platform === "android" ? "SecurityApplication" : "DeveloperApplication",
    operatingSystem: platform.name,
    url: `${site.url}/projects/${project.slug}`,
    codeRepository: project.source,
    author: { "@type": "Organization", name: site.name, url: site.url },
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(software) }} />
      <div className="relative" style={{ "--tint": project.tint } as React.CSSProperties}>
        <div aria-hidden className="pointer-events-none absolute inset-x-0 -top-24 h-[40rem] bg-[radial-gradient(55%_55%_at_70%_0%,color-mix(in_srgb,var(--tint)_14%,transparent),transparent_70%)]" />
        <div className="page sections relative">
          <section>
            <nav aria-label="Breadcrumb" className="rise eyebrow">
              <Link href="/projects" className="hover:text-foreground">Projects</Link>
              <span aria-hidden>/</span>
              <span aria-current="page" className="text-foreground">{project.name}</span>
            </nav>
            <div className="mt-8 grid grid-cols-1 gap-12 md:grid-cols-[1fr_1.05fr] md:gap-16">
              <div>
                <div className="rise flex flex-wrap items-center gap-4">
                  <span className="grid size-16 place-items-center notch border bg-raised text-(--tint)"><Icon name={project.slug} className="size-9" /></span>
                  <Stage stage={project.stage} />
                </div>
                <h1 className="mt-6 text-page">
                  <ViewTransition name={`project-${project.slug}`} share="name" default="none">
                    <span className="inline-block">{project.name}</span>
                  </ViewTransition>
                </h1>
                <p className="rise mt-4 flex items-center gap-2 text-item font-bold [--i:1]"><Icon name={platform.icon} className="size-6 text-(--tint)" />{project.kind}</p>
                <p className="rise prose mt-6 font-sub text-item text-muted-foreground [--i:2]">{project.summary}</p>
                <div className="rise mt-8 flex flex-wrap gap-3 [--i:3]">
                  {project.get && <a href={project.get.href} className={buttonVariants({ size: "lg" })}><Icon name={project.get.icon} />{project.get.label}</a>}
                  <a href={project.source} className={buttonVariants({ size: "lg", variant: project.get ? "outline" : "default" })}><Icon name="github" />View the code</a>
                </div>
              </div>
              <div className="rise grid grid-cols-1 [--i:3]"><Demo slug={project.slug} /></div>
            </div>
            <dl className="rise mt-12 grid grid-cols-2 overflow-hidden notch border md:mt-16 md:grid-cols-4 [--i:4]">
              {[
                ["Runs on", platform.name],
                ["Status", stages[project.stage].label],
                ["Licence", project.licence.name],
                ["Made by", site.name],
              ].map(([term, value]) => (
                <div key={term} className="-mt-px -ml-px border-t border-l bg-card p-5">
                  <dt className="eyebrow">{term}</dt>
                  <dd className="mt-2 font-bold">{value}</dd>
                </div>
              ))}
            </dl>
            <p className="rise prose mt-4 text-base text-muted-foreground [--i:4]"><ProjectStatus slug={project.slug} /></p>
          </section>

          <section aria-labelledby="features">
            <SectionHead eyebrow="Features" title="What it does" id="features" />
            <ul className="mt-8 grid gap-4 sm:grid-cols-2 md:mt-10 md:gap-6">
              {project.features.map(({ icon, title, text }) => (
                <li key={title} className="reveal notch panel p-6 md:p-8">
                  <span className="grid size-12 place-items-center notch border bg-raised text-(--tint)"><Icon name={icon} className="size-6" /></span>
                  <h3 className="mt-6 text-item">{title}</h3>
                  <p className="mt-2 text-muted-foreground">{text}</p>
                </li>
              ))}
            </ul>
          </section>

          <section aria-labelledby="start">
            <SectionHead eyebrow="Get started" title="How to start" id="start" />
            <div className="mt-8 grid gap-6 md:mt-10 md:grid-cols-[1fr_1.4fr]">
              <div className="reveal self-start notch panel p-6 md:p-8">
                <h3 className="text-item">What you need</h3>
                <ul className="mt-4 flex flex-col gap-3">
                  {project.needs.map((line) => (
                    <li key={line} className="flex gap-3"><Icon name="check" className="mt-1 size-5 text-(--tint)" />{line}</li>
                  ))}
                </ul>
              </div>
              <ol className="reveal border-b">
                {project.steps.map((line, i) => (
                  <li key={line} className="grid grid-cols-[3rem_1fr] gap-4 border-t py-5">
                    <span aria-hidden className="font-sub text-section leading-none font-semibold text-(--tint) [font-stretch:85%]">{i + 1}</span>
                    <span className="prose">{line}</span>
                  </li>
                ))}
              </ol>
            </div>
          </section>

          <section aria-labelledby="resources">
            <SectionHead eyebrow="Resources" title="Everything else" id="resources">
              <p>Questions? Ask in <SiteLink to="discord" className="text-link text-foreground">our Discord server</SiteLink>.</p>
            </SectionHead>
            <ul className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-4 md:mt-10">
              {resources.map(({ icon, label, href, note }) => (
                <li key={label} className="reveal">
                  <a href={href} className="group flex h-full items-start gap-4 notch panel p-5 transition-colors duration-300 hover:border-[color-mix(in_srgb,var(--accent)_45%,var(--border))] hover:bg-raised">
                    <Icon name={icon} className="mt-0.5 size-5 text-muted-foreground transition-colors group-hover:text-accent" />
                    <span className="grow">
                      <span className="block font-bold">{label}</span>
                      <span className="block text-sm text-muted-foreground">{note}</span>
                    </span>
                    <Icon name="arrow" className="mt-1 size-4 -rotate-45 transition-transform duration-300 ease-glide group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                  </a>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>

      <div className="group relative has-focus-visible:outline-2 has-focus-visible:-outline-offset-4 has-focus-visible:outline-accent">
        <Ending>
          <p>
            <span className="eyebrow">Next project</span>
            <NextProject slug={project.slug} className="mt-2 block text-name font-bold outline-none after:absolute after:inset-0" />
          </p>
          <Star className="star-turn size-10 text-accent md:size-14" />
        </Ending>
      </div>
    </>
  );
}
