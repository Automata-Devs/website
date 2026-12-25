import type { Metadata } from "next";
import Link from "next/link";
import { Icon } from "@/components/icon";
import { SiteLink } from "@/components/live";
import { Opening } from "@/components/opening";
import { buttonVariants } from "@/components/ui/button";

export const metadata: Metadata = { title: "Application sent", robots: { index: false } };

/** The form sends people here. */
export default function Done() {
  return (
    <div className="page sections">
      <Opening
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
            <SiteLink to="discord" className={buttonVariants({ size: "lg" })}><Icon name="discord" />Back to the server</SiteLink>
            <Link href="/staff" className={buttonVariants({ size: "lg", variant: "outline" })}>See your status</Link>
          </>
        }
      />
    </div>
  );
}
