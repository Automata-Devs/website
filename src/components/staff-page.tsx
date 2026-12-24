import { Icon } from "@/components/icon";
import { Lines } from "@/components/lines";
import { Seen } from "@/components/seen";
import type { IconName } from "@/lib/icons";
import { parts, type Guide } from "@/lib/roles";
import { cn } from "@/lib/utils";

/** The top of every staff page: a huge headline, a few words and the buttons. */
export const StaffPage = ({ title, icon, text, actions, children }: {
  title: string[];
  icon?: IconName;
  text: React.ReactNode;
  actions?: React.ReactNode;
  children?: React.ReactNode;
}) => (
  <div className="shell pt-8 pb-20 md:pt-14 md:pb-32">
    <h1 className="text-hero leading-[0.86] md:text-hero-wide"><Lines>{title}</Lines></h1>
    {icon && <Icon name={icon} className="fade-up mt-10 size-20 [--i:2] md:mt-14 md:size-28" />}
    <div className={cn("fade-up flex max-w-[44ch] flex-col gap-4 text-lead leading-snug font-medium [--i:3]", icon ? "mt-6" : "mt-10 md:mt-14")}>{text}</div>
    {actions && <div className="fade-up mt-8 flex flex-wrap gap-3 [--i:4]">{actions}</div>}
    {children}
  </div>
);

/** Facts under a staff page, such as someone's role. */
export const Facts = ({ items }: { items: [string, React.ReactNode][] }) => (
  <dl className="mt-16 border-b-2 border-foreground md:mt-24">
    {items.map(([name, value]) => (
      <Seen key={name} className="rule grid gap-1 py-5 lg:grid-cols-2 lg:gap-20 lg:py-7">
        <dt className="fade-up text-xl font-semibold">{name}</dt>
        <dd className="fade-up text-2xl leading-tight font-extrabold tracking-tight [--i:1] wrap-anywhere md:text-4xl">{value}</dd>
      </Seen>
    ))}
  </dl>
);

/** What a role does, needs and expects, side by side. */
export const RoleGuide = ({ guide }: { guide: Guide }) => (
  <div className={cn("grid gap-10 lg:gap-16", guide.job ? "lg:grid-cols-3" : "lg:grid-cols-2")}>
    {parts.filter(([key]) => guide[key]).map(([key, title], i) => (
      <div key={key} className="fade-up" style={{ "--i": i + 1 } as React.CSSProperties}>
        <h3 className="text-2xl leading-tight">{title}</h3>
        <ul className="mt-4 flex flex-col gap-3 text-xl leading-snug">
          {guide[key]!.map((line) => (
            <li key={line} className="flex gap-3">
              <Icon name="check" className="mt-[0.15em] size-[1.1em]" />
              {line}
            </li>
          ))}
        </ul>
      </div>
    ))}
  </div>
);
