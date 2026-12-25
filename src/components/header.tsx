"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Logo } from "@/components/logo";

const links = [
  { href: "/#projects", label: "Projects", sections: ["/projects"] },
  { href: "/about", label: "About", sections: ["/about"] },
  { href: "/join", label: "Join us", sections: ["/join", "/staff", "/roles", "/done"] },
];

export function Header() {
  const path = usePathname();
  return (
    <header>
      <nav aria-label="Main" className="page flex h-18 items-center justify-between gap-4 md:h-24">
        <Link href="/" aria-label="Automata Devs, home" className="flex min-h-11 items-center gap-3 font-semibold">
          <Logo className="w-12" />
          <span className="hidden sm:block">Automata Devs</span>
        </Link>
        <ul className="flex gap-4 whitespace-nowrap sm:gap-8">
          {links.map(({ href, label, sections }) => (
            <li key={href}>
              <Link
                href={href}
                aria-current={sections.some((s) => path.startsWith(s)) ? "page" : undefined}
                className="flex min-h-11 items-center underline-offset-8 hover:underline aria-[current]:underline aria-[current]:decoration-2"
              >
                {label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </header>
  );
}
