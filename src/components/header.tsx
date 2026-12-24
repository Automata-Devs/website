"use client";

import { motion } from "motion/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Logo, Star } from "@/components/logo";

const links = [
  { href: "/#projects", label: "Projects", section: "/projects" },
  { href: "/about", label: "About", section: "/about" },
  { href: "/join", label: "Join us", section: "/join" },
];

/** The star from the logo marks the page you are on. It flies there from wherever it was. */
const Here = ({ className }: { className: string }) => (
  <motion.span
    layoutId="here"
    className={`pointer-events-none absolute ${className}`}
    transition={{ type: "spring", stiffness: 260, damping: 26 }}
  >
    <Star className="size-full" />
  </motion.span>
);

export function Header() {
  const path = usePathname();
  return (
    <motion.header layoutRoot className="sticky top-0 z-40 bg-background">
      <nav aria-label="Main" className="shell flex h-18 items-center justify-between gap-4 md:h-24">
        <Link href="/" aria-label="Automata Devs, home" className="flex min-h-11 items-center gap-3">
          <span className="relative block w-14 md:w-16">
            <Logo className="w-full" />
            {/* Sits exactly on the logo's own star while you are on the home page. */}
            {path === "/" && <Here className="top-[1.1%] left-[71.9%] w-[19.9%] aspect-square" />}
          </span>
          <span className="hidden text-2xl font-extrabold tracking-tight sm:block">Automata Devs</span>
        </Link>
        <ul className="flex gap-4 font-semibold whitespace-nowrap sm:gap-5 md:gap-10 md:text-xl">
          {links.map(({ href, label, section }) => {
            const here = path.startsWith(section);
            return (
              <li key={href}>
                <Link
                  href={href}
                  aria-current={here ? "page" : undefined}
                  className="relative flex min-h-11 items-center decoration-2 underline-offset-8 hover:underline"
                >
                  {here && <Here className="-top-1.5 left-1/2 size-4 -translate-x-1/2" />}
                  {label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </motion.header>
  );
}
