import { Icon } from "@/components/icon";
import { Lines } from "@/components/lines";
import { Seen } from "@/components/seen";
import type { IconName } from "@/lib/icons";
import { parts, type Guide } from "@/lib/roles";
import { cn } from "@/lib/utils";

/** A staff page opens like the home page: a full screen with a huge headline and one large figure. */
export const StaffPage = ({ title, icon, figure, text, actions, children }: {
  title: string[];
  /** Shown large, unless there is a figure. */
  icon?: IconName;
  figure?: React.ReactNode;
  text: React.ReactNode;
  actions?: React.ReactNode;
  children?: React.ReactNode;
}) => (
  <>
    <section className="shell relative flex flex-col justify-between gap-10 overflow-x-clip pt-8 pb-16 md:min-h-[calc(100svh-6rem)] md:pt-10 md:pb-14">
      <h1 className="relative text-hero leading-[0.86] wide:text-hero-wide"><Lines>{title}</Lines></h1>
      {figure}
      {icon && !figure && (
        <div className="wide:drift wide:absolute wide:top-1/2 wide:right-[8%] wide:w-[30%] wide:-translate-y-1/2">
          <Icon name={icon} className="fade-up block aspect-square w-1/2 -translate-x-[10%] [--i:3] tall:w-[min(85%,45svh)] wide:w-full wide:translate-x-0" />
        </div>
      )}
      <div className="relative flex flex-col items-start gap-7">
        <div className="fade-up flex max-w-[34ch] flex-col gap-4 wide:max-lg:max-w-[44vw] text-lead leading-snug font-semibold [--i:3]">{text}</div>
        {actions && <div className="fade-up flex flex-wrap gap-3 [--i:4]">{actions}</div>}
      </div>
    </section>
    {children}
  </>
);

/** Facts under a staff page, such as someone's role. */
export const Facts = ({ items }: { items: [string, React.ReactNode][] }) => (
  <dl className="border-b-2 border-foreground">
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
