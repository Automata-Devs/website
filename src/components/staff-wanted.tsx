"use client";

import Link from "next/link";
import { Ending } from "@/components/ending";
import { buttonVariants } from "@/components/ui/button";
import { useSite } from "@/lib/live";

/** The call for staff. Gone while applications are closed. */
export const StaffWanted = () => {
  const { words, applications } = useSite();
  return applications.on && (
    <Ending>
      <div>
        <h2 className="text-name">{words.staffTitle}</h2>
        <p className="mt-4 font-serif text-item">{words.staffText}</p>
      </div>
      <div className="flex flex-wrap items-center gap-x-8 gap-y-3">
        <Link href="/staff" className={buttonVariants({ size: "lg" })}>Apply for staff</Link>
        <Link href="/roles" className="text-link">See the roles</Link>
      </div>
    </Ending>
  );
};
