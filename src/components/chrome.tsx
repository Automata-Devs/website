"use client";

import { usePathname } from "next/navigation";
import { Footer } from "@/components/footer";
import { Header } from "@/components/header";
import { Announcement } from "@/components/live";

/** What surrounds every page of the website. The staff dashboard is a place of its own, with its own menu. */
export function Chrome({ children }: { children: React.ReactNode }) {
  if (usePathname().startsWith("/dashboard")) return children;
  return (
    <>
      <a
        href="#main"
        className="ink fixed top-3 left-3 z-50 -translate-y-24 rounded-full px-5 py-3 font-bold focus:translate-y-0"
      >
        Skip to content
      </a>
      <Announcement />
      <Header />
      <main id="main">
        {children}
      </main>
      <Footer />
    </>
  );
}
