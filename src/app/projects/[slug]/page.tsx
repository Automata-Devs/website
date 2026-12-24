import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ViewTransition } from "react";
import { Band } from "@/components/band";
import { Demo } from "@/components/demos";
import { FeatureList } from "@/components/feature-list";
import { Icon } from "@/components/icon";
import { Lines } from "@/components/lines";
import { Star } from "@/components/logo";
import { ProjectIcon } from "@/components/project-icon";
import { Seen } from "@/components/seen";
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
  return { title: `${project.name}, ${project.kind}`, description: project.summary };
}

export default async function ProjectPage({ params }: PageProps<"/projects/[slug]">) {
  const project = await find(params);
  const next = projects[(projects.indexOf(project) + 1) % projects.length];

  return (
    <>
      <div className="shell pt-8 pb-20 md:pt-14 md:pb-32">
        <h1 className="text-hero-wide leading-[0.86] max-md:text-[clamp(2.75rem,16vw,7rem)]">
          <ViewTransition name={`project-${project.slug}`} share="name" default="none">
            <span className="inline-block">{project.name}</span>
          </ViewTransition>
        </h1>
        <div className="mt-10 grid grid-cols-1 gap-12 md:mt-16 lg:grid-cols-2 lg:gap-20">
          <div className="fade-up flex flex-col items-start gap-6 [--i:1]">
            <p className="flex items-center gap-4 text-xl font-semibold md:gap-5">
              <ProjectIcon slug={project.slug} className="size-14 md:size-20" />
              {project.kind}
            </p>
            <p className="max-w-[34ch] text-lead leading-snug font-medium">{project.summary}</p>
            {project.status && <p className="text-xl font-semibold">{project.status}</p>}
            <div className="flex flex-wrap gap-3">
              {project.get && (
                <a href={project.get.href} className={buttonVariants({ size: "lg" })}>
                  <Icon name={project.get.icon} />
                  {project.get.label}
                </a>
              )}
              <a
                href={project.source}
                className={buttonVariants({ size: "lg", variant: project.get ? "outline" : "default" })}
              >
                <Icon name="code" />
                View the code
              </a>
            </div>
          </div>
          <div className="fade-up [--i:3]">
            <Demo slug={project.slug} />
          </div>
        </div>

        <Seen>
          <h2 className="mt-24 text-heading leading-none md:mt-36"><Lines>{["What it does"]}</Lines></h2>
        </Seen>
        <FeatureList items={project.features} />
      </div>

      <Band>
      <Link href={`/projects/${next.slug}`} className="group block">
        <span className="shell flex items-center justify-between gap-6 py-16 md:py-28">
          <span>
            <span className="block text-xl font-semibold">Next project</span>
            <span className="mt-2 block text-title leading-[0.9] font-extrabold tracking-[-0.01em] transition-transform duration-700 ease-glide group-hover:translate-x-3">
              <ViewTransition name={`project-${next.slug}`} share="name" default="none">
                <span className="inline-block">{next.name}</span>
              </ViewTransition>
            </span>
          </span>
          <Star className="size-14 shrink-0 transition-transform duration-700 ease-glide group-hover:scale-125 group-hover:rotate-180 md:size-28" />
        </span>
      </Link>
      </Band>
    </>
  );
}
