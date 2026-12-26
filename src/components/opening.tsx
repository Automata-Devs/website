import { Icon } from "@/components/icon";
import { Pattern } from "@/components/pattern";
import type { IconName } from "@/lib/icons";

/** The top of a page: a bold title behind a line, one figure, a sentence and what to do, on a faint field of shapes. */
export const Opening = ({ title, icon, figure, text, actions }: {
  /** Line by line. */
  title: string[];
  /** Shown large, unless there is a figure. */
  icon?: IconName;
  figure?: React.ReactNode;
  text: React.ReactNode;
  actions?: React.ReactNode;
}) => (
  <section className="relative grid grid-cols-1 items-center gap-8 md:grid-cols-2 md:gap-x-16">
    {/* The shapes run to the edges of the screen and fade out at the sides. */}
    <div aria-hidden="true" className="absolute inset-y-0 left-1/2 -z-10 w-screen -translate-x-1/2 [mask-image:radial-gradient(ellipse_at_center,#000_30%,transparent_75%)]">
      <Pattern className="opacity-[0.07]" />
    </div>
    <div className="open-rule py-2 pl-6 md:pl-10">
      <h1 className="text-page">
        {title.map((line, i) => (
          <span key={line} className="open-line">
            <span style={{ "--i": i } as React.CSSProperties}>{line} </span>
          </span>
        ))}
      </h1>
      <div className="rise mt-8 flex max-w-[42ch] flex-col gap-4 font-sub text-item text-pretty [--i:3]">{text}</div>
      {actions && <div className="rise mt-8 flex flex-wrap gap-3 [--i:4]">{actions}</div>}
    </div>
    {figure ?? (icon && (
      <div className="relative grid aspect-square w-40 place-items-center justify-self-center md:w-4/5">
        <div className="open-icon absolute inset-0 rounded-full bg-card" />
        <Icon name={icon} className="open-icon relative w-1/2" />
      </div>
    ))}
  </section>
);
