"use client";

import { SampleCard } from "@/components/big-list";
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
  return <SampleCard><Current /></SampleCard>;
}
