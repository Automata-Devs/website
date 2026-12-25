"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSite } from "@/lib/live";
import { projects } from "@/lib/site";
import type { Site } from "@/lib/website";

type To = keyof Site["links"];

/** A link staff can change on the dashboard. Without words of its own it shows the address. */
export const SiteLink = ({ to, query = "", children, ...props }: Omit<React.ComponentProps<"a">, "href"> & { to: To; query?: string }) => {
  const address = useSite().links[to];
  return <a href={to === "email" ? `mailto:${address}${query}` : address} {...props}>{children ?? address}</a>;
};

/** Words staff can change on the dashboard. */
export const Words = ({ name }: { name: keyof Site["words"] }) => useSite().words[name];

export const ProjectStatus = ({ slug }: { slug: keyof Omit<Site["projects"], "shown"> }) => useSite().projects[slug];

/** Leaves out what belongs to a project that staff have hidden. */
export const IfListed = ({ slug, children }: { slug: string; children: React.ReactNode }) => useSite().projects.shown.includes(slug) && children;

/** The listed project after this one. */
export const NextProject = ({ slug, className }: { slug: string; className: string }) => {
  const { shown } = useSite().projects;
  const from = projects.findIndex((p) => p.slug === slug) + 1;
  const next = [...projects.slice(from), ...projects].find((p) => shown.includes(p.slug))!;
  return <Link href={`/projects/${next.slug}`} className={className}>{next.name}</Link>;
};

/** The line staff can put at the top of the website. The dashboard shows it in the form instead. */
export const Announcement = () => {
  const { on, text, label, href } = useSite().announcement;
  const path = usePathname();
  if (!on || !text || path.startsWith("/dashboard")) return null;
  return (
    <aside aria-label="Announcement" className="ink">
      <p className="page flex flex-wrap items-center justify-center gap-x-6 py-2 text-center text-pretty">
        {text}
        {label && href && <a href={href} className="text-link">{label}</a>}
      </p>
    </aside>
  );
};
