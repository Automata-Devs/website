import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Demo } from "@/components/demos";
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
    <div className="page sections">
      <section>
        <h1 className="text-page">{project.name}</h1>
        <p className="mt-2 text-item text-muted-foreground">{project.kind}</p>
        <p className="prose mt-6 text-item">{project.summary}</p>
        <p className="prose mt-4">{project.status}</p>
        <div className="mt-8 flex flex-wrap items-center gap-x-8 gap-y-2">
          {project.get && <a href={project.get.href} className={buttonVariants({ size: "lg" })}>{project.get.label}</a>}
          <a href={project.source} className={project.get ? "text-link" : buttonVariants({ size: "lg" })}>View the code</a>
        </div>
      </section>

      <Demo slug={project.slug} />

      <section>
        <h2 className="text-section">What it does</h2>
        <dl className="mt-8 grid gap-x-16 gap-y-8 md:grid-cols-2">
          {project.features.map(({ title, text }) => (
            <div key={title} className="prose">
              <dt className="font-semibold">{title}</dt>
              <dd className="mt-1">{text}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section>
        <h2 className="text-section">How to start</h2>
        <div className="mt-8 grid gap-x-16 gap-y-8 md:grid-cols-2">
          <div className="prose">
            <h3>What you need</h3>
            <ul className="mt-2 flex flex-col gap-2">
              {project.needs.map((line) => <li key={line}>{line}</li>)}
            </ul>
          </div>
          <div className="prose">
            <h3>Steps</h3>
            <ol className="mt-2 flex list-decimal flex-col gap-2 pl-6">
              {project.steps.map((line) => <li key={line}>{line}</li>)}
            </ol>
          </div>
        </div>
        <a href={project.privacy} className="text-link mt-8">{project.name} privacy policy</a>
      </section>

      <p className="border-t pt-6">
        <Link href={`/projects/${next.slug}`} className="text-link">Next project: {next.name}</Link>
      </p>
    </div>
  );
}
