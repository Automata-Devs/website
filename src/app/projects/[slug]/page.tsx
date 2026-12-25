import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Demo } from "@/components/demos";
import { Icon } from "@/components/icon";
import { Machine } from "@/components/machine";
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

  return (
    <div className="page sections">
      <section className="grid items-center gap-x-16 gap-y-10 md:grid-cols-[3fr_2fr]">
        <div>
          <h1 className="text-page">{project.name}</h1>
          <p className="mt-1 text-item">{project.kind}</p>
          <p className="prose mt-5">{project.summary}</p>
          <p className="prose mt-4 font-bold">{project.status}</p>
          <div className="mt-6 flex flex-wrap items-center gap-x-8 gap-y-3">
            {project.get && <a href={project.get.href} className={buttonVariants({ variant: "main" })}><Icon name={project.get.icon} />{project.get.label}</a>}
            <a href={project.source} className={project.get ? "text-link" : buttonVariants()}>View the code</a>
          </div>
        </div>
        <Machine only={project.slug} />
      </section>

      <Demo slug={project.slug} />

      <section>
        <h2 className="text-section">What it does</h2>
        <dl className="mt-6 grid gap-x-16 gap-y-8 md:grid-cols-2">
          {project.features.map(({ title, text }) => (
            <div key={title}>
              <dt className="text-item font-bold">{title}</dt>
              <dd className="prose mt-1">{text}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="grid gap-x-16 gap-y-10 md:grid-cols-2">
        <div className="prose">
          <h2 className="text-section">How to start</h2>
          <ol className="mt-5 flex list-decimal flex-col gap-3 pl-6">
            {project.steps.map((line) => <li key={line}>{line}</li>)}
          </ol>
        </div>
        <div className="prose">
          <h2 className="text-section">What you need</h2>
          <ul className="mt-5 flex list-disc flex-col gap-3 pl-6">
            {project.needs.map((line) => <li key={line}>{line}</li>)}
          </ul>
          <a href={project.privacy} className="text-link mt-4">{project.name} privacy policy</a>
        </div>
      </section>

      <nav aria-label="Other projects">
        <h2 className="text-section">Other projects</h2>
        <ul className="mt-3 flex flex-wrap gap-x-8">
          {projects.filter((p) => p !== project).map((p) => (
            <li key={p.slug}><Link href={`/projects/${p.slug}`} className="text-link">{p.name}</Link></li>
          ))}
        </ul>
      </nav>
    </div>
  );
}
