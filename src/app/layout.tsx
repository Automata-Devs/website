import type { Metadata, Viewport } from "next";
import { MotionConfig } from "motion/react";
import { Footer } from "@/components/footer";
import { Header } from "@/components/header";
import { PageTransition } from "@/components/page-transition";
import { SmoothScroll } from "@/components/smooth-scroll";
import { site } from "@/lib/site";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: { default: `${site.name}: bots, plugins, mods and apps`, template: `%s | ${site.name}` },
  description: site.description,
  // "./" is the address of each page itself.
  alternates: { canonical: "./" },
};

export const viewport: Viewport = { themeColor: "#fdf8ed" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" data-scroll-behavior="smooth" className="antialiased">
      {/* On a short page the footer fills the rest of a tall screen. */}
      <body className="flex min-h-svh flex-col">
        <noscript>
          <style>{"[data-wait] *, [data-wait]::before { animation-play-state: running !important }"}</style>
        </noscript>
        <SmoothScroll />
        <MotionConfig reducedMotion="user">
          <a
            href="#main"
            className="ink fixed top-3 left-3 z-50 -translate-y-24 rounded-full px-5 py-3 font-semibold focus:translate-y-0"
          >
            Skip to content
          </a>
          <Header />
          <main id="main">
            <PageTransition>{children}</PageTransition>
          </main>
          <Footer />
        </MotionConfig>
      </body>
    </html>
  );
}
