import { Icon } from "@/components/icon";
import type { IconName } from "@/lib/icons";

/** A large icon on a drawing board, lit from behind: the figure of every page that has no picture of its own. */
export const Emblem = ({ icon, className = "" }: { icon: IconName; className?: string }) => (
  <div className={`open-icon relative grid aspect-square place-items-center overflow-hidden notch panel ${className}`}>
    <div aria-hidden className="grid-lines absolute inset-0 opacity-70" />
    <div aria-hidden className="absolute inset-0 bg-[radial-gradient(45%_45%_at_50%_50%,var(--accent-soft),transparent_75%)]" />
    <Icon name={icon} className="relative size-[38%] drop-shadow-[0_0_2.5rem_rgb(0_171_255/0.35)]" />
  </div>
);

/** The top of a page: a small label, a bold title, one figure, a sentence and what to do. */
export const Opening = ({ eyebrow, title, titleClass = "text-page", icon, figure, text, actions }: {
  eyebrow?: React.ReactNode;
  /** A size of its own for a long title. */
  titleClass?: string;
  /** Line by line. */
  title: React.ReactNode[];
  /** Shown large, unless there is a figure. */
  icon?: IconName;
  figure?: React.ReactNode;
  text: React.ReactNode;
  actions?: React.ReactNode;
}) => (
  <section className="grid grid-cols-1 items-center gap-8 md:grid-cols-[1.35fr_1fr] md:gap-x-12">
    <div className="md:self-end">
      {eyebrow && <p className="rise eyebrow mb-6"><span aria-hidden className="h-px w-8 bg-accent" />{eyebrow}</p>}
      <h1 className={titleClass}>
        {title.map((line, i) => (
          <span key={i} className="open-line">
            <span style={{ "--i": i } as React.CSSProperties}>{line} </span>
          </span>
        ))}
      </h1>
    </div>
    {figure ?? (icon && <Emblem icon={icon} className="w-40 md:row-span-2 md:w-4/5 md:max-w-md md:justify-self-end" />)}
    <div className="md:self-start">
      <div className="rise flex max-w-[44ch] flex-col gap-4 font-sub text-item text-pretty text-muted-foreground [--i:3] [&_strong]:text-foreground">{text}</div>
      {actions && <div className="rise mt-8 flex flex-wrap items-center gap-3 [--i:4]">{actions}</div>}
    </div>
  </section>
);
