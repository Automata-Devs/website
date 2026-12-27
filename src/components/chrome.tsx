"use client";

import { usePathname } from "next/navigation";
import { ViewTransition } from "react";
import { Footer } from "@/components/footer";
import { Header } from "@/components/header";
import { Announcement } from "@/components/live";
import { Look } from "@/components/look";
import { SupportSide } from "@/components/support-thread";
import { useClock } from "@/lib/clock";

/** What surrounds every page of the website. The staff dashboard is a place of its own, with its own menu. */
export function Chrome({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  useClock();
  if (path.startsWith("/dashboard")) return <><Look />{children}</>;
  return (
    <>
      <Look />
      <a
        href="#main"
        className="ink fixed top-3 left-3 z-50 -translate-y-24 rounded-full px-5 py-3 font-bold focus:translate-y-0"
      >
        Skip to content
      </a>
      <Announcement />
      <Header />
      <main id="main">
        <ViewTransition key={path} enter="page" exit="page" default="none">
          <div>{children}</div>
        </ViewTransition>
      </main>
      <Footer />
      <SupportSide />
    </>
  );
}
