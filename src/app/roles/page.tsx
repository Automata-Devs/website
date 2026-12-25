import type { Metadata } from "next";
import { Band } from "@/components/band";
import { Icon } from "@/components/icon";
import { Lines } from "@/components/lines";
import { SignInNote } from "@/components/privacy-note";
import { RoleList } from "@/components/role-list";
import { Seen } from "@/components/seen";
import { RoleGuide, StaffPage } from "@/components/staff-page";
import { buttonVariants } from "@/components/ui/button";
import { everyone } from "@/lib/roles";

export const metadata: Metadata = {
  title: "Staff roles",
  description: "What each role in the Automata Devs staff team does, needs and expects.",
};

// The worker answers /apply, so it needs a full page load.
const Apply = () => <><a href="/apply" className={buttonVariants({ size: "lg" })}><Icon name="apply" />Start application</a><SignInNote /></>;

export default function Roles() {
  return (
    <>
      <StaffPage
        title={["What each", "role does"]}
        icon="roles"
        text={<p>Pick the role that fits you best. You can apply for one role at a time.</p>}
        actions={<Apply />}
      >
        <section className="shell pt-12 pb-24 md:pb-36"><h2 className="sr-only">Roles</h2><RoleList /></section>
      </StaffPage>
      <Band>
        <Seen className="shell py-24 md:py-36">
          <h2 className="mb-12 text-title leading-[0.9] md:mb-20"><Lines>{["For every role"]}</Lines></h2>
          <RoleGuide guide={everyone} />
          <div className="fade-up mt-14 flex flex-wrap gap-3 [--i:4]"><Apply /></div>
        </Seen>
      </Band>
    </>
  );
}
