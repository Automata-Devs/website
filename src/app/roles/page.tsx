import type { Metadata } from "next";
import { Ending } from "@/components/ending";
import { Opening } from "@/components/opening";
import { SignInNote } from "@/components/privacy-note";
import { RoleGuide } from "@/components/role-guide";
import { RoleList } from "@/components/role-list";
import { buttonVariants } from "@/components/ui/button";
import { everyone } from "@/lib/roles";

export const metadata: Metadata = {
  title: "Staff roles",
  description: "What each role in the Automata Devs staff team does, needs and expects.",
};

// The worker answers /apply, so it needs a full page load.
const Apply = () => <a href="/apply" className={buttonVariants({ size: "lg" })}>Start application</a>;

export default function Roles() {
  return (
    <>
      <div className="page sections">
        <Opening
          title={["What each", "role does"]}
          icon="roles"
          text={<p>Pick the role that fits you best. You can apply for one role at a time.</p>}
          actions={<><Apply /><SignInNote /></>}
        />
        <section><h2 className="reveal title-rule text-section">Roles</h2><RoleList /></section>
        <section>
          <h2 className="reveal title-rule text-section">For every role</h2>
          <div className="reveal mt-6 border-t pt-6 md:mt-8"><RoleGuide guide={everyone} /></div>
        </section>
      </div>
      <Ending>
        <div>
          <h2 className="text-name">Ready to apply?</h2>
          <div className="mt-4"><SignInNote /></div>
        </div>
        <Apply />
      </Ending>
    </>
  );
}
