import type { Metadata } from "next";
import Link from "next/link";
import { Icon } from "@/components/icon";
import { buttonVariants } from "@/components/ui/button";

export const metadata: Metadata = { title: "Page not found", description: "This page does not exist.", alternates: {} };

export default function NotFound() {
  return (
    <div className="shell pt-8 pb-32 md:pt-14">
      <h1 className="text-hero leading-[0.86] md:text-hero-wide">Nothing<br />here</h1>
      <Icon name="missing" className="mt-10 -ml-3 size-20 md:-ml-4 md:size-28" />
      <p className="mt-6 max-w-[40ch] text-lead font-medium">This page does not exist. The link may be old or mistyped.</p>
      <Link href="/" className={buttonVariants({ size: "lg", className: "mt-8" })}><Icon name="home" />Go to the home page</Link>
    </div>
  );
}
