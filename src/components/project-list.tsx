import Link from "next/link";
import { ViewTransition } from "react";
import { Icon } from "@/components/icon";
import { IfListed } from "@/components/live";
import { Star } from "@/components/logo";
import { projects } from "@/lib/site";

/** Every listed project, each a link to its page. Goes under an h2. */
export const ProjectList = () => (
  <ul className="mt-6 border-b-2 border-foreground md:mt-8">
    {projects.map((p) => (
      // The link covers its whole row.
      <IfListed key={p.slug} slug={p.slug}>
        <li
          className="reveal group relative grid grid-cols-[1fr_auto] items-center gap-x-8 gap-y-2 border-t-2 border-foreground py-6 has-focus-visible:outline-3 has-focus-visible:outline-offset-4 md:grid-cols-[1fr_1fr_auto] md:py-8"
        >
          <h3 className="text-name transition-[translate] duration-350 ease-glide group-hover:translate-x-3">
            <Link href={`/projects/${p.slug}`} className="outline-none after:absolute after:inset-0">
              <ViewTransition name={`project-${p.slug}`} share="name" default="none">
                <span className="inline-block">{p.name}</span>
              </ViewTransition>
            </Link>
          </h3>
          <div className="max-md:col-span-2">
            <p className="flex items-center gap-2 font-bold"><Icon name={p.slug} className="size-6" />{p.kind}</p>
            {/* The first sentence. The rest is on the page of the project. */}
            <p className="prose mt-1">{p.summary.split(/(?<=\.) /)[0]}</p>
          </div>
          <Star className="star-turn size-8 max-md:col-start-2 max-md:row-start-1 md:size-10" />
        </li>
      </IfListed>
    ))}
  </ul>
);
