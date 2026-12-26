import type { Metadata, Viewport } from "next";
import { Chrome } from "@/components/chrome";
import { Scrollbar } from "@/components/scrollbar";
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
          {/* In the first layer, because there "!important" beats the one Tailwind puts on [hidden]. */}
          <style>{"@layer theme { .fold { content-visibility: visible !important; display: block !important; height: auto !important } }"}</style>
        </noscript>
        <Chrome>{children}</Chrome>
        <Scrollbar />
      </body>
    </html>
  );
}
