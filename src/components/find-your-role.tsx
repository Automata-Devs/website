import Link from "next/link";
import { Band } from "@/components/band";
import { Icon } from "@/components/icon";
import { Lines } from "@/components/lines";
import { Seen } from "@/components/seen";
import { buttonVariants } from "@/components/ui/button";
import { roles } from "@/lib/roles";

/** The dark end of the staff application, where the home page has "Discord staff wanted". */
export const FindYourRole = () => (
  <Band>
    <Seen className="shell grid gap-14 py-24 md:py-36 lg:grid-cols-[1.35fr_1fr] lg:items-center">
      <div>
        <h2 className="text-hero leading-[0.86] wide:text-hero-wide"><Lines>{["Find", "your", "role"]}</Lines></h2>
        <p className="fade-up mt-8 text-lead font-semibold [--i:4]">You can apply for one role at a time.</p>
        <div className="fade-up mt-8 [--i:5]">
          <Link href="/roles" className={buttonVariants({ size: "lg" })}>See the roles<Icon name="arrow" /></Link>
        </div>
      </div>
      <ul className="flex flex-col gap-6 md:gap-8">
        {roles.map(({ name, icon }, i) => (
          <li key={name} className="fade-up flex items-center gap-5 text-2xl leading-tight font-extrabold tracking-tight md:text-4xl" style={{ "--i": i + 3 } as React.CSSProperties}>
            <Icon name={icon} className="size-10 md:size-14" />
            {name}
          </li>
        ))}
      </ul>
    </Seen>
  </Band>
);
