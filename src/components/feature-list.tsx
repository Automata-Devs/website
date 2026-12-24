import { Icon } from "@/components/icon";
import { Seen } from "@/components/seen";
import type { IconName } from "@/lib/icons";

export const FeatureList = ({ items }: { items: { icon: IconName; title: string; text: string }[] }) => (
  <dl className="mt-8 border-b-2 border-foreground md:mt-12">
    {items.map(({ icon, title, text }) => (
      <Seen key={title} className="rule grid gap-2 py-6 lg:grid-cols-2 lg:gap-20 lg:py-9">
        <dt className="fade-up flex items-center gap-4 text-2xl leading-tight font-extrabold tracking-tight md:gap-6 md:text-4xl">
          <Icon name={icon} className="size-9 md:size-13" />
          {title}
        </dt>
        <dd className="fade-up max-w-[52ch] text-xl [--i:1]">{text}</dd>
      </Seen>
    ))}
  </dl>
);
