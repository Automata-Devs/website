"use client";

import Link from "next/link";
import { ViewTransition } from "react";
import { Demo } from "@/components/demos";
import { Icon } from "@/components/icon";
import { Star } from "@/components/logo";
import { Seen } from "@/components/seen";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { buttonVariants } from "@/components/ui/button";
import { projects } from "@/lib/site";

export function ProjectList() {
  return (
    // Several can stay open: closing one above would push the one you just opened off the screen.
    <Accordion multiple defaultValue={[projects[0].slug]} className="border-b-2 border-foreground">
      {projects.map((p) => (
        <Seen key={p.slug} className="rule">
        <AccordionItem value={p.slug} className="fade-up">
          <AccordionTrigger className="gap-6 py-5 md:py-6">
            <span className="flex flex-1 flex-col gap-2 lg:flex-row lg:items-baseline lg:justify-between">
              <span className="text-title leading-[0.9] font-extrabold tracking-[-0.01em] transition-transform duration-700 ease-glide group-hover/accordion-trigger:translate-x-2 md:group-hover/accordion-trigger:translate-x-5">
                <ViewTransition name={`project-${p.slug}`} share="name" default="none">
                  <span className="inline-block">{p.name}</span>
                </ViewTransition>
              </span>
              <span className="flex items-center gap-3 text-lg font-semibold md:text-2xl">
                <Icon name={p.slug} className="size-7 md:size-9" />
                {p.kind}
              </span>
            </span>
            <Star className="size-9 shrink-0 transition-transform duration-700 ease-glide group-aria-expanded/accordion-trigger:scale-140 group-aria-expanded/accordion-trigger:rotate-180 md:size-14" />
          </AccordionTrigger>
          <AccordionContent className="grid grid-cols-1 gap-8 pt-2 pb-12 lg:grid-cols-2 lg:gap-16 lg:pb-16">
            <div className="fade-up flex flex-col items-start gap-6 [--i:1]">
              <p className="max-w-[34ch] text-lead leading-snug font-medium">{p.summary}</p>
              <Link href={`/projects/${p.slug}`} className={buttonVariants({ size: "lg" })}>
                See {p.name}
                <Icon name="arrow" />
              </Link>
            </div>
            <div className="fade-up [--i:2]">
              <Demo slug={p.slug} />
            </div>
          </AccordionContent>
        </AccordionItem>
        </Seen>
      ))}
    </Accordion>
  );
}
