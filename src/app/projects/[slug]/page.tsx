import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Demo } from "@/components/demos";
import { Star } from "@/components/logo";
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
        <h1 className="text-hero-wide leading-[0.86] max-md:text-[clamp(2.75rem,16vw,7rem)]">{project.name}</h1>
        <div className="mt-10 grid grid-cols-1 gap-12 md:mt-16 lg:grid-cols-2 lg:gap-20">
          <div className="flex flex-col items-start gap-6">
            <p className="text-xl font-semibold">{project.kind}</p>
            <p className="max-w-[34ch] text-lead leading-snug font-medium">{project.summary}</p>
            {project.status && <p className="text-xl font-semibold">{project.status}</p>}
            <div className="flex flex-wrap gap-3">
              {project.get && (
                <a href={project.get.href} className={buttonVariants({ size: "lg" })}>{project.get.label}</a>
              )}
              <a
                href={project.source}
                className={buttonVariants({ size: "lg", variant: project.get ? "outline" : "default" })}
              >
                View the code
              </a>
            </div>
          </div>
          <Demo slug={project.slug} />
        </div>

        <h2 className="mt-24 text-heading leading-none md:mt-36">What it does</h2>
        <dl className="mt-8 border-b-2 border-foreground md:mt-12">
          {project.features.map(({ title, text }) => (
            <div key={title} className="grid gap-2 border-t-2 border-foreground py-6 lg:grid-cols-2 lg:gap-20 lg:py-8">
              <dt className="text-2xl leading-tight font-extrabold tracking-tight md:text-4xl">{title}</dt>
              <dd className="max-w-[52ch] text-xl">{text}</dd>
            </div>
          ))}
        </dl>
      </div>

      <Link href={`/projects/${next.slug}`} className="ink group block border-b">
        <span className="shell flex items-center justify-between gap-6 py-14 md:py-20">
          <span>
            <span className="block text-xl font-semibold">Next project</span>
            <span className="mt-2 block text-title leading-[0.9] font-extrabold tracking-[-0.01em]">{next.name}</span>
          </span>
          <Star className="size-14 shrink-0 transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-125 group-hover:rotate-180 md:size-28" />
        </span>
      </Link>
    </>
  );
}
