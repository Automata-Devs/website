"use client";

import { Accordion } from "@base-ui/react/accordion";
import { useEffect, useState } from "react";
import { Contributors } from "@/components/contributors";
import { Rows, type Row } from "@/components/rows";
import { Team } from "@/components/team";
import { Star } from "@/components/logo";
import { useTeam } from "@/lib/live";

export const habits: Row[] = [
  { icon: "code", title: "The code is there to read", text: "Every project page links to its code on GitHub. You can check what a project does before you use it." },
  { icon: "shield", title: "Your data stays yours", text: "Every project has its own privacy policy. It tells you what is stored, where, and who can see it." },
  { icon: "language", title: "Made for more than English", text: "We add more languages to our projects where we can, so more people can use them in their own." },
];

/** `findable` keeps closed text in the page, for search engines, find in page and visitors without JavaScript. */
function Fold({ value, title, about, findable, children }: { value: string; title: string; about: string; findable?: boolean; children: React.ReactNode }) {
  return (
    <Accordion.Item value={value} id={value} className="scroll-mt-24 border-t-2 border-foreground">
      <Accordion.Header render={<h2 />}>
        <Accordion.Trigger className="group flex w-full cursor-pointer items-center gap-4 py-5 text-left md:gap-6">
          <span className="flex-1">
            <span className="block text-section">{title}</span>
            <span className="mt-1 block text-base font-normal text-muted-foreground">{about}</span>
          </span>
          <Star className="size-7 shrink-0 transition-[rotate,scale] duration-350 ease-glide group-aria-expanded:scale-125 group-aria-expanded:rotate-90" />
        </Accordion.Trigger>
      </Accordion.Header>
      <Accordion.Panel hiddenUntilFound={findable} className="fold h-(--accordion-panel-height) overflow-hidden transition-[height] duration-350 ease-glide data-ending-style:h-0 data-starting-style:h-0">
        <div className="pb-6">{children}</div>
      </Accordion.Panel>
    </Accordion.Item>
  );
}

const parts = ["work", "team", "contributors"];

/** How we work, the team and the contributors. Each part opens on its own, and the team starts open. */
export function AboutSections() {
  const team = useTeam();
  const [open, setOpen] = useState(["team"]);
  // A search result can point at one part. Open it.
  useEffect(() => {
    const show = () => {
      const id = location.hash.slice(1);
      if (!parts.includes(id)) return;
      setOpen((now) => (now.includes(id) ? now : [...now, id]));
    };
    show();
    addEventListener("hashchange", show);
    return () => removeEventListener("hashchange", show);
  }, []);
  useEffect(() => {
    const id = location.hash.slice(1);
    if (parts.includes(id) && open.includes(id)) document.getElementById(id)?.scrollIntoView({ block: "center" });
  }, [open]);
  return (
    <Accordion.Root multiple value={open} onValueChange={setOpen} className="border-b-2 border-foreground">
      <Fold findable value="work" title="How we work" about="How the projects are shared, and how your data is handled.">
        <Rows items={habits} />
      </Fold>
      {team.length > 0 && (
        <Fold value="team" title="The team" about="Who runs the server and the projects.">
          <Team />
        </Fold>
      )}
      <Fold value="contributors" title="Contributors" about="People who have committed to our public repositories.">
        <Contributors />
      </Fold>
    </Accordion.Root>
  );
}
