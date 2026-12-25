import { Icon } from "@/components/icon";
import type { IconName } from "@/lib/icons";

export type Row = { icon: IconName; title: string; text: React.ReactNode };

/** A plain list: what it is on the left, a few words on the right. */
export const Rows = ({ items }: { items: Row[] }) => (
  <dl className="mt-6 border-b md:mt-8">
    {items.map(({ icon, title, text }) => (
      <div key={title} className="reveal grid gap-x-16 gap-y-2 border-t py-6 md:grid-cols-2">
        <dt className="flex items-center gap-4 self-start text-item font-bold">
          <Icon name={icon} className="size-8" />
          {title}
        </dt>
        <dd className="prose">{text}</dd>
      </div>
    ))}
  </dl>
);
