import type { Metadata } from "next";
import { Icon } from "@/components/icon";
import { Lines } from "@/components/lines";
import { buttonVariants } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "Join us",
  description: "Discord staff wanted. Help run a game and software dev community. Volunteer role, unpaid.",
};

export default function Join() {
  return (
    <section className="shell flex flex-col gap-10 pt-8 pb-20 md:gap-14 md:pt-14 md:pb-32">
      <h1 className="relative text-hero leading-[0.86] md:text-hero-wide">
        <Lines>{["Discord", "staff", "wanted"]}</Lines>
      </h1>
      <div className="relative flex flex-col items-start gap-7">
        <div className="fade-up text-lead [--i:3] leading-snug font-semibold">
          <p>Help run a game and software dev community.</p>
          <p className="font-extrabold">Volunteer role, unpaid.</p>
        </div>
        {/* These two pages come from worker/index.js, so they need a full page load. */}
        <div className="fade-up flex flex-wrap gap-3 [--i:4]">
          <a href="/staff" className={buttonVariants({ size: "lg" })}><Icon name="apply" />Apply now</a>
          <a href="/roles" className={buttonVariants({ size: "lg", variant: "outline" })}><Icon name="roles" />See the roles</a>
        </div>
      </div>
    </section>
  );
}
