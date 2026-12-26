import type { Metadata } from "next";
import { Icon } from "@/components/icon";
import { SiteLink } from "@/components/live";
import { Opening } from "@/components/opening";
import { ProjectBrowser } from "@/components/project-grid";
import { buttonVariants } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "Projects",
  description: "The bots, plugins and apps made by Automata Devs for Discord, Roblox Studio, Android and the web: what each one does, where it stands and how to get it.",
};

export default function Projects() {
  return (
    <div className="page sections">
      <Opening
        eyebrow="Projects"
        title={["Everything", "we make"]}
        icon="code"
        text={<p>Each project has its own page with a preview, what it needs and how to start. The code of every one is on GitHub.</p>}
        actions={<SiteLink to="github" className={buttonVariants({ size: "lg", variant: "outline" })}><Icon name="github" />Open GitHub</SiteLink>}
      />
      <section aria-label="All projects">
        <ProjectBrowser />
      </section>
    </div>
  );
}
