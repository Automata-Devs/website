export type IconName =
  | "team-chat" | "keykeep" | "cogwright" | "refract"
  | "chat" | "tag" | "bot" | "globe" | "lock" | "import" | "sync" | "shield" | "trophy" | "wave" | "hidden" | "link" | "palette" | "bolt"
  | "code" | "download" | "bag" | "discord" | "github";

/** An icon from public/icons.svg, in the colour of the text around it. Always next to words, so screen readers skip it. */
export const Icon = ({ name, className = "size-[1.25em]" }: { name: IconName; className?: string }) => (
  <svg aria-hidden className={`shrink-0 ${className}`} fill="currentColor">
    <use href={`/icons.svg#${name}`} />
  </svg>
);
