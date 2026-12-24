"use client";

import { Icon } from "@/components/icon";
import { Star } from "@/components/logo";
import { Seen } from "@/components/seen";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import type { IconName } from "@/lib/icons";

export type BigItem = {
  id: string;
  title: React.ReactNode;
  icon: IconName | React.ReactElement;
  label: string;
  text: string;
  action?: React.ReactNode;
  sample: React.ReactNode;
};

/** Huge names that open to a few words and a small sample to try. */
export const BigList = ({ items }: { items: BigItem[] }) => (
  // Several can stay open: closing one above would push the one you just opened off the screen.
  <Accordion multiple defaultValue={[items[0].id]} className="border-b-2 border-foreground">
    {items.map(({ id, title, icon, label, text, action, sample }) => (
      <Seen key={id} className="rule">
        <AccordionItem value={id} className="fade-up">
          <AccordionTrigger className="gap-6 py-5 md:py-6">
            <span className="flex flex-1 flex-col gap-2 lg:flex-row lg:items-baseline lg:justify-between">
              <span className="text-title leading-[0.9] font-extrabold tracking-[-0.01em] transition-transform duration-700 ease-glide group-hover/accordion-trigger:translate-x-2 md:group-hover/accordion-trigger:translate-x-5">
                {title}
              </span>
              <span className="flex items-center gap-3 text-lg font-semibold md:text-2xl">
                {typeof icon === "string" ? <Icon name={icon} className="size-7 md:size-9" /> : icon}
                {label}
              </span>
            </span>
            <Star className="size-9 shrink-0 transition-transform duration-700 ease-glide group-aria-expanded/accordion-trigger:scale-140 group-aria-expanded/accordion-trigger:rotate-180 md:size-14" />
          </AccordionTrigger>
          <AccordionContent className="grid grid-cols-1 gap-8 pt-2 pb-12 lg:grid-cols-2 lg:gap-16 lg:pb-16">
            <div className="fade-up flex flex-col items-start gap-6 [--i:1]">
              <p className="max-w-[34ch] text-lead leading-snug font-medium">{text}</p>
              {action}
            </div>
            <div className="fade-up [--i:2]">{sample}</div>
          </AccordionContent>
        </AccordionItem>
      </Seen>
    ))}
  </Accordion>
);

/** The raised card a sample sits in. */
export const SampleCard = ({ children }: { children: React.ReactNode }) => (
  <Seen className="flex min-h-88 w-full flex-col justify-center rounded-[2rem] bg-card p-5 shadow-lift ring-1 ring-border/70 sm:p-8">
    {children}
  </Seen>
);
