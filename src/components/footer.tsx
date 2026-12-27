"use client";

import Link from "next/link";
import { Icon } from "@/components/icon";
import { Logo } from "@/components/logo";
import type { IconName } from "@/lib/icons";
import { useDashboardOpen, useSite } from "@/lib/live";
import { projects } from "@/lib/site";
import type { Site } from "@/lib/website";

const groups = ({ links, projects: { shown } }: Site, staff: boolean): { title: string; links: { name: string; href: string; icon?: IconName }[] }[] => [
  { title: "Projects", links: projects.filter((p) => shown.includes(p.slug)).map((p) => ({ name: p.name, href: `/projects/${p.slug}` })) },
  {
    title: "Organization",
    links: [
      { name: "News", href: "/news" },
      { name: "About", href: "/about" },
      { name: "Join us", href: "/join" },
      { name: "Appeals", href: "/appeals" },
      { name: "Support", href: "/support" },
      { name: "Status", href: "/status" },
      { name: "Impressum", href: "/impressum" },
      { name: "Privacy", href: "/privacy" },
      { name: "Terms", href: "/terms" },
      ...(staff ? [{ name: "Staff dashboard", href: "/dashboard" }] : []),
    ],
  },
  {
    title: "Find us",
    links: [
      { icon: "discord", name: "Discord", href: links.discord },
      { icon: "github", name: "GitHub", href: links.github },
      { icon: "instagram", name: "Instagram", href: links.instagram },
      { icon: "x", name: "X (Twitter)", href: links.x },
      { icon: "youtube", name: "YouTube", href: links.youtube },
      { icon: "mail", name: "Email", href: `mailto:${links.email}` },
    ],
  },
];

export function Footer() {
  const site = useSite();
  const staff = useDashboardOpen();
  return (
    // On a short page it fills the rest of a tall screen.
    <footer className="ink grow">
      {/* Room under the last line, so the Chat button does not cover it. */}
      <div className="page pt-16 pb-28">
        <div className="grid grid-cols-2 gap-x-6 gap-y-10 md:grid-cols-4">
          <Logo className="w-16 max-md:col-span-2" />
          {groups(site, staff).map(({ title, links }) => (
            <nav key={title} aria-label={title}>
              <h2 className="text-body">{title}</h2>
              <ul className="mt-2">
                {links.map(({ name, href, icon }) => (
                  <li key={name}>
                    <Link href={href} className="inline-flex min-h-11 items-center gap-2.5 underline-offset-4 hover:underline">{icon && <Icon name={icon} />}{name}</Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>
        <div className="mt-16 flex flex-wrap justify-between gap-x-10 gap-y-2 border-t pt-6 text-base text-muted-foreground">
          <p>© 2026 Automata Devs</p>
          <p>Not affiliated with Roblox Corporation, Discord or Google.</p>
        </div>
      </div>
    </footer>
  );
}
