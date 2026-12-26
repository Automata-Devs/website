import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ViewTransition } from "react";
import { Demo } from "@/components/demos";
import { Ending } from "@/components/ending";
import { Icon } from "@/components/icon";
import { NextProject, ProjectStatus } from "@/components/live";
import { Star } from "@/components/logo";
import { Rows } from "@/components/rows";
import { buttonVariants } from "@/components/ui/button";
import { projects } from "@/lib/site";

export const dynamicParams = false;
export const generateStaticParams = () => projects.map(({ slug }) => ({ slug }));

const find = async (params: PageProps<"/projects/[slug]">["params"]) => {
  const { slug } = await params;
  return projects.find((p) => p.slug === slug) ?? notFound();
};

export async function generateMetadata({ params }: PageProps<"/projects/[slug]">): Promise<Metadata> {
  const project = await find(params);
  const image = { url: `/og/${project.slug}.png`, width: 1200, height: 630, alt: `Automata Devs. ${project.name}` };
  return {
    title: `${project.name}, ${project.kind}`,
    description: project.summary,
    // Made by scripts/banners.mjs. Repeats the layout's openGraph and twitter, because a page's own replaces them whole.
    openGraph: { siteName: "Automata Devs", type: "website", locale: "en_US", url: "./", images: [image] },
    twitter: { card: "summary_large_image", site: "@AutomataDevs", images: [image] },
  };
}

export default async function ProjectPage({ params }: PageProps<"/projects/[slug]">) {
  const project = await find(params);

  return (
    <>
      <div className="page sections">
        <section>
          <h1 className="open-rule py-1 pl-6 text-page md:pl-10">
            <ViewTransition name={`project-${project.slug}`} share="name" default="none">
              <span className="inline-block">{project.name}</span>
            </ViewTransition>
          </h1>
          <div className="mt-8 grid grid-cols-1 gap-12 md:mt-12 md:grid-cols-2 md:gap-16">
            <div className="rise [--i:1]">
              <p className="flex items-center gap-4 text-item font-bold">
                <Icon name={project.slug} className="size-12" />
                {project.kind}
              </p>
              <p className="prose mt-6 font-sub text-item">{project.summary}</p>
              <p className="prose mt-4"><ProjectStatus slug={project.slug} /></p>
              <div className="mt-8 flex flex-wrap gap-3">
                {project.get && <a href={project.get.href} className={buttonVariants({ size: "lg" })}><Icon name={project.get.icon} />{project.get.label}</a>}
                <a href={project.source} className={buttonVariants({ size: "lg", variant: project.get ? "outline" : "default" })}>View the code</a>
              </div>
            </div>
            <div className="rise grid grid-cols-1 [--i:3]"><Demo slug={project.slug} /></div>
          </div>
        </section>

        <section>
          <h2 className="reveal text-section">What it does</h2>
          <Rows items={project.features} />
        </section>

        <section>
          <h2 className="reveal text-section">How to start</h2>
          <div className="reveal mt-6 grid gap-x-16 gap-y-8 border-t pt-6 md:mt-8 md:grid-cols-2">
            <div className="prose">
              <h3 className="text-item">What you need</h3>
              <ul className="mt-2 flex flex-col gap-2">
                {project.needs.map((line) => <li key={line}>{line}</li>)}
              </ul>
              <a href={project.privacy} className="text-link mt-4">{project.name} privacy policy</a>
            </div>
            <div className="prose">
              <h3 className="text-item">Steps</h3>
              <ol className="mt-2 flex list-decimal flex-col gap-2 pl-6">
                {project.steps.map((line) => <li key={line}>{line}</li>)}
              </ol>
            </div>
          </div>
        </section>
      </div>

      <div className="group relative has-focus-visible:outline-3 has-focus-visible:-outline-offset-4">
        <Ending>
          <p>
            <span className="block">Next project</span>
            <NextProject slug={project.slug} className="text-name font-bold outline-none after:absolute after:inset-0" />
          </p>
          <Star className="star-turn size-10 md:size-14" />
        </Ending>
      </div>
    </>
  );
}
