import Link from "next/link";
import { Icon } from "@/components/icon";
import { Logo } from "@/components/logo";
import type { IconName } from "@/lib/icons";
import { projects, site } from "@/lib/site";

const groups: { title: string; links: { name: string; href: string; icon?: IconName }[] }[] = [
  { title: "Projects", links: projects.map((p) => ({ name: p.name, href: `/projects/${p.slug}` })) },
  {
    title: "Organization",
    links: [
      { name: "About", href: "/about" },
      { name: "Join us", href: "/join" },
      { name: "Impressum", href: "/impressum" },
      { name: "Privacy", href: "/privacy" },
    ],
  },
  {
    title: "Find us",
    links: [
      { icon: "discord", name: "Discord", href: site.discord },
      { icon: "github", name: "GitHub", href: site.github },
      ...site.socials,
      { icon: "mail", name: "Email", href: `mailto:${site.email}` },
    ],
  },
];

export function Footer() {
  return (
    // On a short page it fills the rest of a tall screen.
    <footer className="ink grow">
      <div className="page py-16">
        <div className="grid grid-cols-2 gap-x-6 gap-y-10 md:grid-cols-4">
          <Logo className="w-16 max-md:col-span-2" />
          {groups.map(({ title, links }) => (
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
