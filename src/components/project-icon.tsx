import Image, { type StaticImageData } from "next/image";
import keykeep from "@/assets/projects/keykeep.webp";
import refract from "@/assets/projects/refract.svg";
import teamChat from "@/assets/projects/team-chat.webp";
import { Icon } from "@/components/icon";
import type { Project } from "@/lib/site";

// The projects' own icons, copied from their repositories. Cogwright's repository has none.
const icons: Partial<Record<Project["slug"], StaticImageData>> = { "team-chat": teamChat, keykeep, refract };

/** Always next to the project's name, so screen readers skip it. */
export const ProjectIcon = ({ slug, className }: { slug: Project["slug"]; className: string }) => {
  const icon = icons[slug];
  return icon ? (
    <Image src={icon} alt="" unoptimized className={`shrink-0 object-contain ${className}`} />
  ) : (
    <Icon name="cogwright" className={className} />
  );
};
