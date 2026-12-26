"use client";

import Link from "next/link";
import { Icon } from "@/components/icon";
import { useSite } from "@/lib/live";
import { platforms, projects } from "@/lib/site";

/** What we build, per platform, each a way into the projects for it. Platforms without a listed project stay, without a link. */
export function PlatformStrip() {
  const { shown } = useSite().projects;
  return (
    <ul className="grid overflow-hidden notch border sm:grid-cols-2 lg:grid-cols-4">
      {platforms.map(({ id, name, icon, what }) => {
        const count = projects.filter((p) => p.platform === id && shown.includes(p.slug)).length;
        const body = (
          <>
            <span className="flex items-center justify-between">
              <Icon name={icon} className="size-7 text-accent" />
              {count > 0 && <span className="text-sm text-muted-foreground">{count} {count === 1 ? "project" : "projects"}</span>}
            </span>
            <span className="mt-8 block text-item font-bold">{name}</span>
            <span className="mt-1 block text-base text-muted-foreground">{what}</span>
          </>
        );
        return (
          <li key={id} className="reveal -mt-px -ml-px border-t border-l">
            {count > 0
              ? <Link href={`/projects?on=${id}`} className="group block h-full bg-card p-6 transition-colors duration-300 hover:bg-raised md:p-7">{body}</Link>
              : <div className="h-full bg-card p-6 md:p-7">{body}</div>}
          </li>
        );
      })}
    </ul>
  );
}
