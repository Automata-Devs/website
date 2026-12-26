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
      { name: "About", href: "/about" },
      { name: "Join us", href: "/join" },
      { name: "Staff roles", href: "/roles" },
      { name: "Staff application", href: "/staff" },
      { name: "Appeals", href: "/appeals" },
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

const legal = [
  { name: "Impressum", href: "/impressum" },
  { name: "Privacy", href: "/privacy" },
  { name: "Terms", href: "/terms" },
];

export function Footer() {
  const site = useSite();
  const staff = useDashboardOpen();
  return (
    // On a short page it fills the rest of a tall screen.
    <footer className="ink grow border-t">
      <div className="page py-16 md:py-20">
        <div className="grid grid-cols-2 gap-x-6 gap-y-12 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
          <div className="max-md:col-span-2">
            <Link href="/" className="inline-flex items-center gap-3 font-bold">
              <Logo className="w-12" />
              Automata Devs
            </Link>
            <p className="mt-4 max-w-xs text-base text-muted-foreground">Bots, plugins and apps for Discord, Roblox Studio, Android and the web.</p>
          </div>
          {groups(site, staff).map(({ title, links }) => (
            <nav key={title} aria-label={title}>
              <h2 className="eyebrow">{title}</h2>
              <ul className="mt-3">
                {links.map(({ name, href, icon }) => (
                  <li key={name}>
                    <Link href={href} className="inline-flex min-h-11 items-center gap-2.5 text-muted-foreground transition-colors hover:text-foreground">{icon && <Icon name={icon} />}{name}</Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>
        <div className="mt-16 flex flex-wrap items-center justify-between gap-x-10 gap-y-3 border-t pt-6 text-base text-muted-foreground">
          <p>© 2026 Automata Devs</p>
          <ul className="flex flex-wrap gap-x-6">
            {legal.map(({ name, href }) => <li key={href}><Link href={href} className="inline-flex min-h-11 items-center hover:text-foreground">{name}</Link></li>)}
          </ul>
          <p className="w-full md:w-auto">Not affiliated with Roblox Corporation, Discord or Google.</p>
        </div>
      </div>
    </footer>
  );
}
