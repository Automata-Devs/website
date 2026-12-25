import Link from "next/link";
import { Icon } from "@/components/icon";
import { buttonVariants } from "@/components/ui/button";
import { site } from "@/lib/site";

const groups = [
  {
    title: "Find us",
    links: [
      { name: "GitHub", href: site.github },
      ...site.socials,
      { name: "Email", href: `mailto:${site.email}` },
    ],
  },
  {
    title: "Automata Devs",
    links: [
      { name: "About", href: "/about" },
      { name: "Join us", href: "/join" },
      { name: "Impressum", href: "/impressum" },
      { name: "Privacy", href: "/privacy" },
    ],
  },
];

export const Footer = () => (
  <footer className="page mt-auto pb-10">
    <div className="border-t-8 pt-8">
      <a href={site.discord} className={`${buttonVariants()} mb-5`}><Icon name="discord" />Join our Discord</a>
      {groups.map(({ title, links }) => (
        <nav key={title} aria-label={title}>
          <ul className="flex flex-wrap gap-x-7">
            {links.map(({ name, href }) => (
              <li key={name}>
                <Link href={href} className="flex min-h-11 items-center underline-offset-4 hover:underline">{name}</Link>
              </li>
            ))}
          </ul>
        </nav>
      ))}
      <p className="mt-5 text-base text-ink-soft">© 2026 Automata Devs. Not affiliated with Roblox Corporation, Discord or Google.</p>
    </div>
  </footer>
);
