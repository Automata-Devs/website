import type { ChannelIcon, IconName } from "@/lib/icons";

/**
 * One of our icons, in the colour of the text around it and a little larger than it.
 * Next to words it needs no label and screen readers skip it. On its own, give it one.
 */
export const Icon = ({ name, label, className = "size-[1.25em]" }: { name: IconName | ChannelIcon; label?: string; className?: string }) => (
  <svg
    {...(label ? { role: "img", "aria-label": label } : { "aria-hidden": true })}
    className={`shrink-0 ${className}`}
    fill="currentColor"
  >
    <use href={`/icons.svg#${name}`} />
  </svg>
);
