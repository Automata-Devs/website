import Image, { type StaticImageData } from "next/image";
import cogwright from "@/assets/projects/cogwright-roles.webp";
import codes from "@/assets/projects/keykeep-codes.webp";
import dark from "@/assets/projects/keykeep-dark.webp";
import menu from "@/assets/projects/keykeep-menu.webp";
import riso from "@/assets/projects/refract-riso.webp";
import scrapbook from "@/assets/projects/refract-scrapbook.webp";
import sunprint from "@/assets/projects/refract-sunprint.webp";
import teamChat from "@/assets/projects/team-chat.webp";
import type { Project } from "@/lib/site";

const phone = "w-[calc(50%-0.5rem)] sm:w-[calc((100%-2rem)/3)] border-6 border-b-0 rounded-t-[1.75rem] max-sm:nth-3:hidden";
const wide = "w-full rounded-t-panel";

const shots: Record<Project["slug"], { className: string; images: { src: StaticImageData; alt: string }[] }> = {
  "team-chat": { className: wide, images: [{ src: teamChat, alt: "Team Chat with a message about #OldBridge, a poll about the sky and a dice roll by its bot." }] },
  keykeep: { className: phone, images: [{ src: codes, alt: "Keykeep's list of two-factor codes for GitHub, Roblox and Cloudflare." }, { src: dark, alt: "The same list in the dark theme." }, { src: menu, alt: "Keykeep's menu, with import and export of codes." }] },
  cogwright: { className: wide, images: [{ src: cogwright, alt: "Cogwright’s role panel in Discord, with buttons for Bots, Plugins and Mods, after someone picked Bots." }] },
  refract: { className: phone, images: [{ src: riso, alt: "A Refract page in the Riso print look." }, { src: sunprint, alt: "The same page in the Sun print look." }, { src: scrapbook, alt: "The same page in the Scrapbook look." }] },
};

/** The top of a project's real screens, standing on the line below them. */
export const ProjectShots = ({ slug }: { slug: Project["slug"] }) => (
  <div className="flex h-56 items-start gap-4 overflow-hidden border-b-8 sm:h-88 md:h-60 lg:h-88">
    {shots[slug].images.map(({ src, alt }) => (
      <Image key={alt} src={src} alt={alt} unoptimized className={`h-auto ${shots[slug].className}`} />
    ))}
  </div>
);
