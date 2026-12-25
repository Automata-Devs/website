import Link from "next/link";
import { AnimatedLogo } from "@/components/animated-logo";
import { Band } from "@/components/band";
import { Icon } from "@/components/icon";
import { Lines } from "@/components/lines";
import { Seen } from "@/components/seen";
import { buttonVariants } from "@/components/ui/button";

/** The staff banner, as a page section. */
export function StaffWanted({ logo }: { logo?: boolean }) {
  return (
    <Band>
      <Seen className="shell relative py-24 md:py-36">
        {logo && <AnimatedLogo className="absolute right-[4%] bottom-1/2 w-[40%] translate-y-1/2 max-md:hidden" />}
        <h2 className="relative text-hero leading-[0.86] md:text-hero-wide">
          <Lines>{["Discord", "staff", "wanted"]}</Lines>
        </h2>
        <p className="fade-up relative mt-8 text-lead font-semibold [--i:4]">Help run a game and software dev community.<br />Volunteer role, unpaid.</p>
        <div className="fade-up relative mt-8 flex flex-wrap gap-3 [--i:5]">
          <Link href="/staff" className={buttonVariants({ size: "lg" })}>Apply for staff<Icon name="arrow" /></Link>
          <Link href="/roles" className={buttonVariants({ size: "lg", variant: "outline" })}>See the roles</Link>
        </div>
      </Seen>
    </Band>
  );
}
