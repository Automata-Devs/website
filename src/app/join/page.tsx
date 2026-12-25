import type { Metadata } from "next";
import { Icon } from "@/components/icon";
import { Opening } from "@/components/opening";
import { StaffWanted } from "@/components/staff-wanted";
import { buttonVariants } from "@/components/ui/button";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "Join us",
  description: "Join the Automata Devs Discord server, or apply for a volunteer place on the staff team.",
};

export default function Join() {
  return (
    <>
      <div className="page sections">
        <Opening
          title={["Join us"]}
          icon="welcome"
          text={<p>On our Discord server you can ask for help with our projects and talk to the people who make them.</p>}
          actions={<a href={site.discord} className={buttonVariants({ size: "lg" })}><Icon name="discord" />Join our Discord</a>}
        />
      </div>
      <StaffWanted />
    </>
  );
}
