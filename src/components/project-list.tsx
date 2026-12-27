import Link from "next/link";
import { ViewTransition } from "react";
import { Icon } from "@/components/icon";
import { IfListed } from "@/components/live";
import { Star } from "@/components/logo";
import { Pattern } from "@/components/pattern";
import { categories, projects } from "@/lib/site";

/** Every listed project as a card, each a link to its page. Grouped by what kind of project it is. */
export const ProjectList = () => (
  <div className="mt-6 grid gap-10 md:mt-8">
    {categories.map((category) => {
      const listed = projects.filter((project) => project.category === category);
      if (!listed.length) return null;
      return (
        <section key={category}>
          <h3 className="reveal text-item">{category}</h3>
          <ul className="mt-4 grid gap-6 md:grid-cols-2">
            {listed.map((p) => (
              <IfListed key={p.slug} slug={p.slug}>
                <li className="reveal">
                  {/* The link covers the whole card. */}
                  <div className="group relative flex h-full flex-col overflow-hidden rounded-panel bg-card p-6 transition-[translate] duration-350 ease-glide hover:-translate-y-1 has-focus-visible:outline-3 has-focus-visible:outline-offset-4 md:p-8">
                    <Pattern className="opacity-[0.06]" />
                    <div className="relative flex items-start justify-between gap-4">
                      <p className="inline-flex items-center gap-2 rounded-full bg-foreground px-3.5 py-1.5 text-base font-bold text-background">
                        <Icon name={p.slug} className="size-5" />{p.kind}
                      </p>
                      <Star className="star-turn size-8" />
                    </div>
                    <div className="relative mt-16 md:mt-24">
                      <h4 className="text-name">
                        <Link href={`/projects/${p.slug}`} className="outline-none after:absolute after:inset-0">
                          <ViewTransition name={`project-${p.slug}`} share="name" default="none">
                            <span className="inline-block">{p.name}</span>
                          </ViewTransition>
                        </Link>
                      </h4>
                      {/* The first sentence. The rest is on the page of the project. */}
                      <p className="prose mt-3 max-w-[40ch]">{p.summary.split(/(?<=\.) /)[0]}</p>
                    </div>
                  </div>
                </li>
              </IfListed>
            ))}
          </ul>
        </section>
      );
    })}
  </div>
);
