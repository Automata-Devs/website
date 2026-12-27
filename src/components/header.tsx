"use client";

import { Menu as AccountMenu } from "@base-ui/react/menu";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon } from "@/components/icon";
import { Logo } from "@/components/logo";
import { Menu, MenuGroup, MenuLink } from "@/components/menu";
import { Search } from "@/components/search";
import { useMe } from "@/lib/live";

const accountRow =
  "group flex min-h-12 cursor-pointer items-center gap-3 rounded-2xl bg-card px-4 font-bold outline-none transition-[background-color,scale] duration-300 ease-glide data-highlighted:bg-border active:scale-97 active:duration-100";

/** The Discord picture in the header. It opens this small menu, not the site menu. */
function Account({ name, picture, back, named }: { name: string | null; picture: string; back: string; named: boolean }) {
  return (
    <AccountMenu.Root>
      <AccountMenu.Trigger
        aria-label={name ? `Logged in as ${name}` : "Account"}
        className={`flex h-11 shrink-0 cursor-pointer items-center gap-2 overflow-hidden rounded-full bg-card transition-[scale] duration-300 ease-glide hover:scale-110 active:scale-97 data-popup-open:scale-110 ${named && name ? "pr-4" : "size-11"}`}
      >
        {/* eslint-disable-next-line @next/next/no-img-element -- the Worker serves it, so next/image can't optimise it. */}
        <img src={picture} alt="" width={44} height={44} className="size-11 shrink-0 object-cover" />
        {named && name && <span className="hidden max-w-36 truncate font-bold sm:block">{name}</span>}
      </AccountMenu.Trigger>
      <AccountMenu.Portal>
        <AccountMenu.Positioner side="bottom" align="end" sideOffset={8} className="z-50">
          <AccountMenu.Popup className="ink grid w-56 origin-(--transform-origin) gap-1 rounded-panel p-2 outline-none transition-[opacity,scale] duration-200 ease-glide data-ending-style:scale-97 data-ending-style:opacity-0 data-starting-style:scale-97 data-starting-style:opacity-0">
            {name && <p className="truncate px-4 pt-2 pb-1.5 text-base text-muted-foreground">Signed in as {name}</p>}
            <AccountMenu.LinkItem closeOnClick className={accountRow} render={<Link href="/settings" />}>
              <Icon name="settings" />
              <span className="grow">Settings</span>
              <Icon name="arrow" className="size-4 transition-[translate] duration-300 ease-glide group-data-[highlighted]:translate-x-1" />
            </AccountMenu.LinkItem>
            {/* The Worker answers this, so it stays a normal link. */}
            <AccountMenu.LinkItem closeOnClick href={`/logout?to=${back}`} className={accountRow}>
              <Icon name="logout" />
              <span className="grow">Log out</span>
              <Icon name="arrow" className="size-4 transition-[translate] duration-300 ease-glide group-data-[highlighted]:translate-x-1" />
            </AccountMenu.LinkItem>
          </AccountMenu.Popup>
        </AccountMenu.Positioner>
      </AccountMenu.Portal>
    </AccountMenu.Root>
  );
}

export function Header() {
  const { name, picture, open, shown, named } = useMe();
  const label = shown || name;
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
          <Account name={label} picture={picture} back={back} named={!!named} />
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
            <MenuLink href="/support" icon="question">Support</MenuLink>
          </MenuGroup>
          <MenuGroup title="Staff">
            <MenuLink href="/roles" icon="roles">Staff roles</MenuLink>
            <MenuLink href="/staff" icon="apply">Staff application</MenuLink>
            {open && <MenuLink href="/dashboard" icon="lock">Staff dashboard</MenuLink>}
          </MenuGroup>
          <MenuGroup title={label ? `Logged in as ${label}` : "Account"}>
            {name ? (
              <>
                <MenuLink href="/settings" icon="settings">Settings</MenuLink>
                <MenuLink plain href={`/logout?to=${back}`} icon="logout">Log out</MenuLink>
              </>
            ) : <MenuLink plain href={`/login?to=${back}`} icon="discord">Log in with Discord</MenuLink>}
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
