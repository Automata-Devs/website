"use client";

import Link from "next/link";
import { Logo } from "@/components/logo";
import { Menu, MenuGroup, MenuLink } from "@/components/menu";
import { useDashboardOpen, useSite } from "@/lib/live";
import { projects } from "@/lib/site";

export function Header() {
  const staff = useDashboardOpen();
  const { shown } = useSite().projects;
  const listed = projects.filter((p) => shown.includes(p.slug));
  return (
    <header className="sticky top-0 z-40 bg-background">
      <div className="page flex h-18 items-center justify-between gap-4 md:h-20">
        <Link href="/" aria-label="Automata Devs, home" className="flex min-h-11 items-center gap-3 font-bold">
          <Logo className="w-12" />
          <span className="hidden sm:block">Automata Devs</span>
        </Link>
        <Menu>
          <MenuGroup>
            <MenuLink href="/" icon="home">Home</MenuLink>
            <MenuLink href="/about" icon="code">About</MenuLink>
            <MenuLink href="/join" icon="welcome">Join us</MenuLink>
          </MenuGroup>
          {listed.length > 0 && (
            <MenuGroup title="Projects">
              {listed.map((p) => <MenuLink key={p.slug} href={`/projects/${p.slug}`} icon={p.slug}>{p.name}</MenuLink>)}
            </MenuGroup>
          )}
          <MenuGroup title="Staff">
            <MenuLink href="/roles" icon="roles">Staff roles</MenuLink>
            <MenuLink href="/staff" icon="apply">Staff application</MenuLink>
            {staff && <MenuLink href="/dashboard" icon="lock">Staff dashboard</MenuLink>}
          </MenuGroup>
          <MenuGroup beside>
            <MenuLink href="/impressum">Impressum</MenuLink>
            <MenuLink href="/privacy">Privacy</MenuLink>
          </MenuGroup>
        </Menu>
      </div>
    </header>
  );
}
