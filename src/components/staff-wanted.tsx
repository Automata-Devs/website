"use client";

import Link from "next/link";
import { Ending } from "@/components/ending";
import { Icon } from "@/components/icon";
import { buttonVariants } from "@/components/ui/button";
import { useSite } from "@/lib/live";

/** The button to apply for staff, or a line that says applications are closed. */
export const StaffOpen = () => useSite().applications.on
  ? <Link href="/staff" className={buttonVariants({ size: "lg" })}><Icon name="apply" />Apply for staff</Link>
  : <p className="font-bold text-muted-foreground">Staff applications are closed for now.</p>;

/** The call for staff. Gone while applications are closed. */
export const StaffWanted = () => {
  const { words, applications } = useSite();
  return applications.on && (
    <Ending>
      <div className="max-w-2xl">
        <p className="eyebrow"><span aria-hidden className="h-px w-8 bg-accent" />Staff team</p>
        <h2 className="mt-4 text-name">{words.staffTitle}</h2>
        <p className="mt-4 font-sub text-item text-muted-foreground">{words.staffText}</p>
      </div>
      <div className="flex flex-wrap items-center gap-x-8 gap-y-3">
        <Link href="/staff" className={buttonVariants({ size: "lg" })}>Apply for staff</Link>
        <Link href="/roles" className="text-link">See the roles</Link>
      </div>
    </Ending>
  );
};
