"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useRef } from "react";
import { Icon } from "@/components/icon";
import { Logo, Star } from "@/components/logo";
import type { IconName } from "@/lib/icons";
import { useSite } from "@/lib/live";
import { projects } from "@/lib/site";

type Page = { href: string; label: string; icon?: IconName };

const small: Page[] = [
  { href: "/dashboard", label: "Staff dashboard" },
  { href: "/impressum", label: "Impressum" },
  { href: "/privacy", label: "Privacy" },
];

const round = "-mr-2.5 grid size-11 cursor-pointer place-items-center rounded-full transition-[scale] duration-300 ease-glide hover:scale-110 active:scale-97";

export function Header() {
  const path = usePathname();
  const { shown } = useSite().projects;
  const menu = useRef<HTMLDialogElement>(null);
  const close = () => menu.current?.close();

  const pages: (Page & { under?: Page[] })[] = [
    { href: "/", label: "Home" },
    {
      href: "/#projects",
      label: "Projects",
      under: projects.filter((p) => shown.includes(p.slug)).map((p) => ({ href: `/projects/${p.slug}`, label: p.name, icon: p.slug })),
    },
    { href: "/about", label: "About" },
    {
      href: "/join",
      label: "Join us",
      under: [
        { href: "/roles", label: "Staff roles", icon: "roles" },
        { href: "/staff", label: "Staff application", icon: "apply" },
      ],
    },
  ];

  const link = ({ href, label, icon }: Page, className = "") => {
    const here = path === href;
    return (
      <Link
        href={href}
        onClick={close}
        aria-current={here ? "page" : undefined}
        className={`inline-flex min-h-11 items-center gap-2.5 decoration-2 underline-offset-4 hover:underline ${className}`}
      >
        {icon && <Icon name={icon} />}
        {label}
        {/* The star from the logo marks the page you are on. */}
        {here && <Star className="size-3.5" />}
      </Link>
    );
  };

  return (
    <header className="sticky top-0 z-40 bg-background">
      <div className="page flex h-18 items-center justify-between gap-4 md:h-20">
        <Link href="/" aria-label="Automata Devs, home" className="flex min-h-11 items-center gap-3 font-bold">
          <Logo className="w-12" />
          <span className="hidden sm:block">Automata Devs</span>
        </Link>
        <button type="button" aria-label="Open menu" aria-haspopup="dialog" onClick={() => menu.current?.showModal()} className={round}>
          <Icon name="menu" className="size-7" />
        </button>
      </div>
      {/* The panel fills the dialog, so a click on the dialog itself is a click beside the menu. */}
      <dialog ref={menu} aria-label="Menu" onClick={(e) => e.target === e.currentTarget && close()} className="menu ink">
        <div className="min-h-full px-(--gutter) pb-6">
          <div className="flex h-18 items-center justify-end md:h-20">
            <button type="button" aria-label="Close menu" onClick={close} className={round}>
              <Icon name="close" className="size-7" />
            </button>
          </div>
          <nav aria-label="Main" className="grid gap-6">
            <ul className="grid gap-1">
              {pages.map(({ under, ...page }) => (
                <li key={page.href}>
                  {link(page, "text-name font-bold")}
                  {under && <ul className="mt-1 mb-3">{under.map((p) => <li key={p.href}>{link(p)}</li>)}</ul>}
                </li>
              ))}
            </ul>
            <ul className="flex flex-wrap gap-x-6 border-t pt-4 text-base text-muted-foreground">
              {small.map((p) => <li key={p.href}>{link(p)}</li>)}
            </ul>
          </nav>
        </div>
      </dialog>
    </header>
  );
}
