import { Icon } from "@/components/icon";

export const box = "w-full rounded-panel border-2 border-foreground bg-transparent px-4 py-3";

// The real input covers its label, so keyboards and screen readers work as usual.
export const cover = "peer absolute inset-0 z-1 size-full cursor-pointer opacity-0";
export const ring = "peer-focus-visible:outline-3 peer-focus-visible:outline-offset-4 peer-focus-visible:outline-foreground";

/** The box of a checkbox. Comes right after its input. */
export const Tick = () => (
  <span aria-hidden className={`grid size-7 shrink-0 place-items-center rounded-lg border-2 border-foreground *:scale-0 *:transition-[scale] *:duration-200 *:ease-glide peer-checked:bg-foreground peer-checked:text-background peer-checked:*:scale-100 ${ring}`}><Icon name="check" /></span>
);
