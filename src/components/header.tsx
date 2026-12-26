"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Logo } from "@/components/logo";
import { Icon } from "@/components/icon";
import { SiteLink } from "@/components/live";
import { Menu, MenuGroup, MenuLink } from "@/components/menu";
import { buttonVariants } from "@/components/ui/button";
import { useMe } from "@/lib/live";

export function Header() {
  const { name, open } = useMe();
  const path = usePathname();
  // The form needs a signed-in person, so signing out there goes to the page before it.
  const back = path === "/staff/form" ? "/staff" : path;
  return (
    <header className="header-line sticky top-0 z-40 bg-background/85 backdrop-blur-md [view-transition-name:header]">
      <div className="page flex h-18 items-center justify-between gap-4 md:h-20">
        <Link href="/" aria-label="Automata Devs, home" className="group flex min-h-11 items-center gap-3 font-bold">
          <Logo className="w-12 transition-[rotate] duration-350 ease-glide group-hover:-rotate-8" />
          <span className="hidden sm:block">Automata Devs</span>
        </Link>
        <div className="flex items-center gap-2 md:gap-4">
        {/* The one action that fits every page. All pages are in the menu. */}
        <SiteLink to="discord" className={buttonVariants({ variant: "outline", className: "max-sm:hidden" })}><Icon name="discord" />Join Discord</SiteLink>
        <Menu>
          <MenuGroup>
            <MenuLink href="/" icon="home">Home</MenuLink>
            <MenuLink href="/projects" icon="code" here={path.startsWith("/projects")}>Projects</MenuLink>
            <MenuLink href="/about" icon="people">About</MenuLink>
            <MenuLink href="/join" icon="welcome">Join us</MenuLink>
            <MenuLink href="/appeals" icon="gavel">Appeals</MenuLink>
          </MenuGroup>
          <MenuGroup title="Staff">
            <MenuLink href="/roles" icon="roles">Staff roles</MenuLink>
            <MenuLink href="/staff" icon="apply">Staff application</MenuLink>
            {open && <MenuLink href="/dashboard" icon="lock">Staff dashboard</MenuLink>}
          </MenuGroup>
          <MenuGroup title={name ? `Logged in as ${name}` : "Account"}>
            {name
              ? <MenuLink plain href={`/logout?to=${back}`} icon="logout">Log out</MenuLink>
              : <MenuLink plain href={`/login?to=${back}`} icon="discord">Log in with Discord</MenuLink>}
          </MenuGroup>
          <MenuGroup beside>
            <MenuLink href="/impressum">Impressum</MenuLink>
            <MenuLink href="/privacy">Privacy</MenuLink>
            <MenuLink href="/terms">Terms</MenuLink>
          </MenuGroup>
        </Menu>
        </div>
      </div>
    </header>
  );
}
