import type { Metadata } from "next";
import Link from "next/link";
import { Icon } from "@/components/icon";
import { StaffPage } from "@/components/staff-page";
import { buttonVariants } from "@/components/ui/button";
import { site } from "@/lib/site";

export const metadata: Metadata = { title: "Application sent", robots: { index: false } };

/** Jotform sends people here after the form. */
export default function Done() {
  return (
    <StaffPage
      title={["We’ve", "got it"]}
      icon="success"
      text={
        <>
          <p>Thanks for applying! Our bot will send you a Discord DM when there’s a decision.</p>
          <p>Keep direct messages from server members turned on so it can reach you.</p>
        </>
      }
      actions={
        <>
          <a href={site.staffDiscord} className={buttonVariants({ size: "lg" })}><Icon name="discord" />Back to the server</a>
          <Link href="/staff" className={buttonVariants({ size: "lg", variant: "outline" })}><Icon name="pending" />See your status</Link>
        </>
      }
    />
  );
}
