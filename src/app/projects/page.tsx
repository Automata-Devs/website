import type { Metadata } from "next";
import { Icon } from "@/components/icon";
import { SiteLink } from "@/components/live";
import { Opening } from "@/components/opening";
import { ProjectList } from "@/components/project-list";
import { buttonVariants } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "Projects",
  description: "The bots, plugins, mods and apps made by Automata Devs, what each one does and how to get it.",
};

export default function Projects() {
  return (
    <div className="page sections">
      <Opening
        title={["Projects"]}
        icon="code"
        text={<p>Made by our community. Open a project to see what it does and how to start.</p>}
        actions={<SiteLink to="github" className={buttonVariants({ size: "lg", variant: "outline" })}><Icon name="github" />Open GitHub</SiteLink>}
      />
      <section>
        <h2 className="reveal title-rule text-section">Pick a project</h2>
        <ProjectList />
      </section>
    </div>
  );
}
