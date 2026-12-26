import Link from "next/link";
import { ViewTransition } from "react";
import { Icon } from "@/components/icon";
import { Stage } from "@/components/stage";
import { platforms, type Project } from "@/lib/site";

/** The art at the top of a project's card and page: its own icon on a drawing board, lit in its own colour. */
export const ProjectArt = ({ project, className = "" }: { project: Project; className?: string }) => (
  <div className={`relative grid place-items-center overflow-hidden ${className}`} style={{ "--tint": project.tint } as React.CSSProperties}>
    <div aria-hidden className="grid-lines absolute inset-0 opacity-70" />
    <div aria-hidden className="absolute inset-0 bg-[radial-gradient(40%_55%_at_50%_55%,color-mix(in_srgb,var(--tint)_24%,transparent),transparent_75%)]" />
    <span className="relative grid size-20 place-items-center notch border bg-raised text-(--tint) shadow-[0_1.5rem_3rem_-1.5rem_#000] transition-transform duration-500 ease-glide group-hover:-translate-y-1.5 group-hover:rotate-[-4deg] md:size-24">
      <Icon name={project.slug} className="size-10 md:size-12" />
    </span>
  </div>
);

/** One project as a card. The whole card is the link to its page, and the name travels there. */
export const ProjectCard = ({ project }: { project: Project }) => {
  const platform = platforms.find((p) => p.id === project.platform)!;
  return (
    <article className="group relative flex h-full flex-col overflow-hidden notch panel transition-[border-color,translate] duration-300 ease-glide hover:-translate-y-1 hover:border-[color-mix(in_srgb,var(--accent)_45%,var(--border))] has-focus-visible:outline-2 has-focus-visible:outline-offset-4 has-focus-visible:outline-accent">
      <ProjectArt project={project} className="aspect-[16/8] border-b" />
      <Stage stage={project.stage} className="absolute top-4 left-4" />
      <div className="flex grow flex-col p-6 md:p-7">
        <p className="eyebrow">
          <Icon name={platform.icon} className="size-4" />
          {project.kind}
        </p>
        <h3 className="mt-3 text-[1.75rem] leading-tight font-bold [font-stretch:112%] tracking-[-0.03em]">
          <Link href={`/projects/${project.slug}`} className="outline-none after:absolute after:inset-0">
            <ViewTransition name={`project-${project.slug}`} share="name" default="none">
              <span className="inline-block">{project.name}</span>
            </ViewTransition>
          </Link>
        </h3>
        {/* The first sentence. The rest is on the page of the project. */}
        <p className="mt-2 text-muted-foreground">{project.summary.split(/(?<=\.) /)[0]}</p>
        <p aria-hidden className="mt-auto flex items-center gap-2 pt-6 font-bold">
          View project
          <Icon name="arrow" className="size-4 transition-transform duration-300 ease-glide group-hover:translate-x-1.5" />
        </p>
      </div>
    </article>
  );
};
