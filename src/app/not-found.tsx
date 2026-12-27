import type { Metadata } from "next";
import Link from "next/link";
import { Opening } from "@/components/opening";
import { buttonVariants } from "@/components/ui/button";

export const metadata: Metadata = { title: "Page not found", description: "This page does not exist.", alternates: {} };

export default function NotFound() {
  return (
    <div className="page sections">
      <Opening
        title={["Nothing", "here"]}
        icon="missing"
        text={<p>This page does not exist. The link may be old or mistyped. You can also search the website, or ask on the <Link href="/support" className="underline underline-offset-4">support page</Link>.</p>}
        actions={<Link href="/" className={buttonVariants({ size: "lg" })}>Go to the home page</Link>}
      />
    </div>
  );
}
