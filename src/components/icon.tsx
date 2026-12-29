import type { ChannelIcon, IconName } from "@/lib/icons";

/**
 * One of our icons, in the colour of the text around it and a little larger than it.
 * Next to words it needs no label and screen readers skip it. On its own, give it one.
 * A missing or unknown name falls back to the "missing" icon instead of an empty box.
 */
export const Icon = ({ name, label, className = "size-[1.25em]" }: { name: IconName | ChannelIcon | string; label?: string; className?: string }) => {
  const safe = typeof name === "string" && name.trim() ? name.trim() : "missing";
  return (
    <svg
      {...(label ? { role: "img", "aria-label": label } : { "aria-hidden": true })}
      className={`shrink-0 ${className}`}
      fill="currentColor"
    >
      <use href={`/icons.svg#${safe}`} />
    </svg>
  );
};
