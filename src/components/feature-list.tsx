import { Seen } from "@/components/seen";

export const FeatureList = ({ items }: { items: { title: string; text: string }[] }) => (
  <dl className="mt-8 border-b-2 border-foreground md:mt-12">
    {items.map(({ title, text }) => (
      <Seen key={title} className="rule grid gap-2 py-6 lg:grid-cols-2 lg:gap-20 lg:py-9">
        <dt className="fade-up text-2xl leading-tight font-extrabold tracking-tight md:text-4xl">{title}</dt>
        <dd className="fade-up max-w-[52ch] text-xl [--i:1]">{text}</dd>
      </Seen>
    ))}
  </dl>
);
