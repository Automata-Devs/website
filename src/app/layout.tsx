import type { Metadata, Viewport } from "next";
import { MotionConfig } from "motion/react";
import { Footer } from "@/components/footer";
import { Header } from "@/components/header";
import { site } from "@/lib/site";
import "./globals.css";

const host = process.env.VERCEL_PROJECT_PRODUCTION_URL;

export const metadata: Metadata = {
  metadataBase: new URL(process.env.SITE_URL ?? (host ? `https://${host}` : "http://localhost:3000")),
  title: { default: `${site.name}: bots, plugins, mods and apps`, template: `%s | ${site.name}` },
  description: site.description,
};

export const viewport: Viewport = { themeColor: "#fdf8ed" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" data-scroll-behavior="smooth" className="antialiased">
      <body>
        <MotionConfig reducedMotion="user">
          <a
            href="#main"
            className="ink fixed top-3 left-3 z-50 -translate-y-24 rounded-full px-5 py-3 font-semibold focus:translate-y-0"
          >
            Skip to content
          </a>
          <Header />
          <main id="main">{children}</main>
          <Footer />
        </MotionConfig>
      </body>
    </html>
  );
}
