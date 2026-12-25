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
    <header className="page flex min-h-20 items-center justify-between gap-4">
      <Link href="/" aria-label="Automata Devs, home" className="flex min-h-11 items-center gap-3 font-bold">
        <Logo className="w-12" />
        <span className="hidden sm:block">Automata Devs</span>
      </Link>
      <nav aria-label="Main">
        <ul className="flex gap-5 whitespace-nowrap sm:gap-9">
          {links.map(({ href, label, sections }) => (
            <li key={href}>
              <Link
                href={href}
                aria-current={sections.some((s) => path.startsWith(s)) ? "page" : undefined}
                className="flex min-h-11 items-center decoration-2 underline-offset-8 hover:underline aria-[current]:underline aria-[current]:decoration-4"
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
