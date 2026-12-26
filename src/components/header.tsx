"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Logo } from "@/components/logo";
import { Menu, MenuGroup, MenuLink } from "@/components/menu";
import { Search } from "@/components/search";
import { useMe } from "@/lib/live";

export function Header() {
  const { name, picture, open } = useMe();
  const path = usePathname();
  // The form needs a signed-in person, so signing out there goes to the page before it.
  const back = path === "/staff/form" ? "/staff" : path;
  return (
    <header className="header-line sticky top-0 z-40 bg-background [view-transition-name:header]">
      <div className="page flex h-18 items-center justify-between gap-2 md:h-20">
        <Link href="/" aria-label="Automata Devs, home" className="group flex min-h-11 items-center gap-3 font-bold">
          <Logo className="w-12 transition-[rotate] duration-350 ease-glide group-hover:-rotate-8" />
          <span className="hidden sm:block">Automata Devs</span>
        </Link>
        <Search />
        {/* Nothing until the Worker has answered, so a signed-in person never sees "Log in" flash. */}
        {picture ? (
          <button
            type="button"
            aria-label={`Logged in as ${name}, open menu`}
            aria-haspopup="dialog"
            onClick={() => (document.getElementById("menu") as HTMLDialogElement | null)?.showModal()}
            className="size-11 shrink-0 cursor-pointer overflow-hidden rounded-full bg-card transition-[scale] duration-300 ease-glide hover:scale-110 active:scale-97"
          >
            {/* eslint-disable-next-line @next/next/no-img-element -- the Worker serves it, so next/image can't optimise it. */}
            <img src={picture} alt="" width={44} height={44} className="size-full object-cover" />
          </button>
        ) : picture === null && (
          <a
            href={`/login?to=${back}`}
            className="flex h-11 shrink-0 items-center rounded-full bg-foreground px-4 font-bold text-background transition-[scale] duration-300 ease-glide hover:scale-105 active:scale-97"
          >
            Log in
          </a>
        )}
        <Menu>
          <MenuGroup>
            <MenuLink href="/" icon="home">Home</MenuLink>
            <MenuLink href="/projects" icon="code" here={path.startsWith("/projects")}>Projects</MenuLink>
            <MenuLink href="/news" icon="promote">News</MenuLink>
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
    </header>
  );
}
