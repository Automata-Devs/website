"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useRef } from "react";
import { Icon } from "@/components/icon";
import type { IconName } from "@/lib/icons";

const round = "grid size-11 shrink-0 cursor-pointer place-items-center rounded-full transition-[scale] duration-300 ease-glide hover:scale-110 active:scale-97";

/** The three-bar button and the panel it slides in. Any link in the panel closes it. `trigger` gives the button another look. */
export function Menu({ label = "Menu", trigger, children }: { label?: string; trigger?: { className: string; children: React.ReactNode }; children: React.ReactNode }) {
  const menu = useRef<HTMLDialogElement>(null);
  const close = () => menu.current?.close();
  return (
    <>
      <button type="button" aria-label={trigger ? undefined : "Open menu"} aria-haspopup="dialog" onClick={() => menu.current?.showModal()} className={trigger?.className ?? `-mr-2.5 ${round}`}>
        {trigger?.children ?? <Icon name="menu" className="size-7" />}
      </button>
      {/* The panel fills the dialog, so a click on the dialog itself is a click beside the menu. */}
      <dialog
        ref={menu}
        id="menu"
        aria-label={label}
        onClick={(e) => (e.target === e.currentTarget || (e.target as Element).closest("a")) && close()}
        className="menu ink"
      >
        <div className="min-h-full px-4 pb-6 md:px-6">
          <div className="flex h-18 items-center justify-between pl-4 md:h-20">
            <p className="text-item font-bold">{label}</p>
            <button type="button" aria-label="Close menu" onClick={close} className={`bg-card ${round}`}>
              <Icon name="close" className="size-5" />
            </button>
          </div>
          <nav aria-label="Main" className="grid gap-5">{children}</nav>
        </div>
      </dialog>
    </>
  );
}

/** Links that belong together, under each other or side by side. */
export const MenuGroup = ({ title, beside, children }: { title?: string; beside?: boolean; children: React.ReactNode }) => (
  <div>
    {title && <h2 className="mb-1.5 pl-4 text-base font-normal text-muted-foreground wrap-anywhere">{title}</h2>}
    <ul className={`grid gap-1.5 ${beside ? "grid-cols-2" : ""}`}>{children}</ul>
  </div>
);

/** A filled row with an arrow, so it reads as a button. Goes in a MenuGroup, on a dark background. `here` marks the current page, by default the one at `href`. `plain` makes it a normal link, for a place the Worker answers or a #section. */
export function MenuLink({ href, icon, here, plain, children }: { href: string; icon?: IconName; here?: boolean; plain?: boolean; children: React.ReactNode }) {
  const path = usePathname();
  const A = plain ? "a" : Link;
  return (
    <li>
      <A
        href={href}
        aria-current={(here ?? path === href) ? "page" : undefined}
        className="group flex min-h-12 items-center gap-3 rounded-2xl bg-card px-4 font-bold transition-[background-color,color,scale] duration-300 ease-glide hover:bg-border active:scale-97 active:duration-100 aria-[current]:bg-foreground aria-[current]:text-background"
      >
        {icon && <Icon name={icon} />}
        <span className="min-w-0 grow wrap-anywhere">{children}</span>
        <Icon name="arrow" className="size-4 transition-[translate] duration-300 ease-glide group-hover:translate-x-1 group-aria-[current]:hidden" />
      </A>
    </li>
  );
}
