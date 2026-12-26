"use client";

import type { Project } from "@/lib/site";
import { CogwrightDemo } from "./cogwright";
import { KeykeepDemo } from "./keykeep";
import { RefractDemo } from "./refract";
import { TeamChatDemo } from "./team-chat";

const demos = {
  "team-chat": TeamChatDemo,
  keykeep: KeykeepDemo,
  cogwright: CogwrightDemo,
  refract: RefractDemo,
};

/** What each project really looks like. Runs in the page and sends nothing anywhere. */
export function Demo({ slug }: { slug: Project["slug"] }) {
  const Current = demos[slug];
  return (
    <section aria-label="Preview" className="flex h-full flex-col justify-center notch panel px-4 py-8 md:px-8">
      <Current />
    </section>
  );
}
