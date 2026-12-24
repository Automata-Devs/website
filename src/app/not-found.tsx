import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="shell pt-8 pb-32 md:pt-14">
      <h1 className="text-hero leading-[0.86] md:text-hero-wide">Nothing<br />here</h1>
      <p className="mt-10 max-w-[40ch] text-lead font-medium">This page does not exist. The link may be old or mistyped.</p>
      <Link href="/" className={buttonVariants({ size: "lg", className: "mt-8" })}>Go to the home page</Link>
    </div>
  );
}
