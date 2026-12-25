"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Logo, Star } from "@/components/logo";

const links = [
  { href: "/#projects", label: "Projects", sections: ["/projects"] },
  { href: "/about", label: "About", sections: ["/about"] },
  { href: "/join", label: "Join us", sections: ["/join", "/staff", "/roles", "/done"] },
];

export function Header() {
  const path = usePathname();
  return (
    <header className="sticky top-0 z-40 bg-background">
      <nav aria-label="Main" className="page flex h-18 items-center justify-between gap-4 md:h-20">
        <Link href="/" aria-label="Automata Devs, home" className="flex min-h-11 items-center gap-3 font-bold">
          <Logo className="w-12" />
          <span className="hidden sm:block">Automata Devs</span>
        </Link>
        <ul className="flex gap-4 whitespace-nowrap sm:gap-8">
          {links.map(({ href, label, sections }) => {
            const here = sections.some((s) => path.startsWith(s));
            return (
              <li key={href}>
                <Link
                  href={href}
                  aria-current={here ? "page" : undefined}
                  className="relative flex min-h-11 items-center decoration-2 underline-offset-8 hover:underline"
                >
                  {/* The star from the logo marks the page you are on. */}
                  {here && <Star className="absolute -top-1 left-1/2 size-3.5 -translate-x-1/2" />}
                  {label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </header>
  );
}
