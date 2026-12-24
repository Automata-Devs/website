import Link from "next/link";
import { Logo } from "@/components/logo";
import { buttonVariants } from "@/components/ui/button";

/** The staff banner, as a page section. */
export function StaffWanted() {
  return (
    <section className="ink overflow-hidden border-b">
      <div className="shell relative py-20 md:py-28">
        <Logo className="absolute right-[4%] bottom-1/2 hidden w-[40%] translate-y-1/2 md:block" />
        <h2 className="relative text-hero leading-[0.86] md:text-hero-wide">
          Discord
          <br />
          staff
          <br />
          wanted
        </h2>
        <p className="relative mt-8 text-lead font-semibold">Help run a game and software dev community.</p>
        <Link href="/join" className={buttonVariants({ size: "lg", className: "relative mt-8" })}>
          Join the staff
        </Link>
      </div>
    </section>
  );
}
