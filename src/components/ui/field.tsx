import { Icon } from "@/components/icon";

export const box = "w-full rounded-panel border border-[color-mix(in_srgb,var(--foreground)_22%,transparent)] bg-card px-4 py-3 transition-colors duration-200 hover:border-[color-mix(in_srgb,var(--foreground)_45%,transparent)] focus:border-accent focus-visible:outline-accent";

// The real input covers its label, so keyboards and screen readers work as usual.
export const cover = "peer absolute inset-0 z-1 size-full cursor-pointer opacity-0";
export const ring = "peer-focus-visible:outline-2 peer-focus-visible:outline-offset-4 peer-focus-visible:outline-accent";

/** The box of a checkbox. Comes right after its input. */
export const Tick = () => (
  <span aria-hidden className={`grid size-7 shrink-0 place-items-center rounded-lg border border-[color-mix(in_srgb,var(--foreground)_35%,transparent)] *:scale-0 *:transition-[scale] *:duration-200 *:ease-glide peer-checked:border-accent peer-checked:bg-accent peer-checked:text-accent-foreground peer-checked:*:scale-100 ${ring}`}><Icon name="check" /></span>
);
