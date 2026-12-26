"use client";

import { Accordion } from "@base-ui/react/accordion";
import { Icon } from "@/components/icon";
import { Star } from "@/components/logo";
import { RoleGuide } from "@/components/role-guide";
import { roles } from "@/lib/roles";

/** The staff roles. Several can stay open: closing one above would push the one you just opened off the screen. */
export const RoleList = () => (
  <Accordion.Root multiple hiddenUntilFound defaultValue={[roles[0].name]} className="mt-6 border-b-2 border-foreground md:mt-8">
    {roles.map((r) => (
      <Accordion.Item key={r.name} value={r.name} className="reveal border-t-2 border-foreground">
        <Accordion.Header>
          <Accordion.Trigger className="group flex w-full cursor-pointer items-center gap-4 py-6 text-left md:gap-8 md:py-8">
            <Icon name={r.icon} className="size-8 md:size-12" />
            <span className="flex-1">
              <span className="block text-section">{r.name}</span>
              <span className="mt-1 block text-body font-stretch-normal font-normal tracking-normal">{r.about}</span>
            </span>
            <Star className="size-8 shrink-0 transition-[rotate,scale] duration-350 ease-glide group-aria-expanded:scale-140 group-aria-expanded:rotate-90 md:size-10" />
          </Accordion.Trigger>
        </Accordion.Header>
        {/* "fold" is what the layout opens when there is no JavaScript. */}
        <Accordion.Panel className="fold h-(--accordion-panel-height) overflow-hidden transition-[height] duration-350 ease-glide data-ending-style:h-0 data-starting-style:h-0">
          <div className="pb-8 md:pb-12 md:pl-20"><RoleGuide guide={r} /></div>
        </Accordion.Panel>
      </Accordion.Item>
    ))}
  </Accordion.Root>
);
