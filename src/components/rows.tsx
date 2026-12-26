import { Icon } from "@/components/icon";
import type { IconName } from "@/lib/icons";

export type Row = { icon: IconName; title: string; text: React.ReactNode };

/** A plain list: what it is on the left, a few words on the right. `numbered` counts the rows, for a list of principles. */
export const Rows = ({ items, numbered }: { items: Row[]; numbered?: boolean }) => (
  <dl className="mt-8 border-b md:mt-10">
    {items.map(({ icon, title, text }, i) => (
      <div key={title} className="reveal group grid gap-x-16 gap-y-2 border-t py-6 md:grid-cols-2 md:py-8">
        <dt className="flex items-center gap-4 self-start text-item font-bold">
          {numbered && <span aria-hidden className="w-8 font-sub text-base font-semibold text-accent [font-stretch:85%]">{String(i + 1).padStart(2, "0")}</span>}
          <Icon name={icon} className="size-8 transition-colors duration-300 group-hover:text-accent" />
          {title}
        </dt>
        <dd className="prose text-muted-foreground">{text}</dd>
      </div>
    ))}
  </dl>
);
