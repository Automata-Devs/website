"use client";

import { Icon } from "@/components/icon";
import { Star } from "@/components/logo";
import { Seen } from "@/components/seen";
import { RoleGuide } from "@/components/staff-page";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { roles } from "@/lib/roles";

/** The staff roles, opening the same way as the projects on the home page. */
export const RoleList = () => (
  <Accordion multiple defaultValue={[roles[0].name]} className="border-b-2 border-foreground">
    {roles.map((r) => (
      <Seen key={r.name} className="rule">
        <AccordionItem value={r.name} className="fade-up">
          <AccordionTrigger className="gap-5 py-6 md:gap-8 md:py-8">
            <Icon name={r.icon} className="size-10 md:size-16" />
            <span className="flex flex-1 flex-col gap-2 transition-transform duration-700 ease-glide group-hover/accordion-trigger:translate-x-2">
              <span className="text-heading leading-[0.95] font-extrabold tracking-[-0.012em]">{r.name}</span>
              <span className="text-lg leading-snug font-medium md:text-2xl">{r.about}</span>
            </span>
            <Star className="size-8 shrink-0 transition-transform duration-700 ease-glide group-aria-expanded/accordion-trigger:scale-140 group-aria-expanded/accordion-trigger:rotate-180 md:size-12" />
          </AccordionTrigger>
          <AccordionContent className="pt-4 pb-12 md:pl-24 lg:pb-16">
            <RoleGuide guide={r} />
          </AccordionContent>
        </AccordionItem>
      </Seen>
    ))}
  </Accordion>
);
