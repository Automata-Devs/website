"use client";

import { Seen } from "@/components/seen";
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

/** Small working samples of each project. They run in the page and send nothing anywhere. */
export function Demo({ slug }: { slug: Project["slug"] }) {
  const Current = demos[slug];
  return (
    <Seen className="flex min-h-88 w-full flex-col justify-center rounded-[2rem] bg-card p-5 shadow-lift ring-1 ring-border/70 sm:p-8">
      <Current />
    </Seen>
  );
}
