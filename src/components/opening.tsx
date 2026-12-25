import { Icon } from "@/components/icon";
import type { IconName } from "@/lib/icons";

/** The top of a page: a bold title, one figure, a sentence and what to do. */
export const Opening = ({ title, icon, figure, text, actions, animate }: {
  /** Line by line. */
  title: string[];
  /** Shown large, unless there is a figure. */
  icon?: IconName;
  figure?: React.ReactNode;
  text: React.ReactNode;
  actions?: React.ReactNode;
  /** The lines rise into place. Only for the home page. */
  animate?: boolean;
}) => (
  <section className="grid grid-cols-1 items-center gap-8 md:grid-cols-2 md:gap-x-16">
    <h1 className="text-page md:self-end">
      {title.map((line, i) => (
        <span key={line} className={animate ? "open-line" : "block"}>
          <span style={{ "--i": i } as React.CSSProperties}>{line} </span>
        </span>
      ))}
    </h1>
    {figure ?? (icon && <Icon name={icon} className="aspect-square w-28 md:row-span-2 md:w-3/5 md:justify-self-center" />)}
    <div className="md:self-start">
      <div className="flex max-w-[34ch] flex-col gap-4 text-item text-pretty">{text}</div>
      {actions && <div className="mt-8 flex flex-wrap gap-3">{actions}</div>}
    </div>
  </section>
);
