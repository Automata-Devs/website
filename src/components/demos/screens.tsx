import { Tabs } from "@base-ui/react/tabs";
import Image, { type StaticImageData } from "next/image";

export type Screen = { label: string; src: StaticImageData; alt: string };

/** A wide screenshot of a website, not a phone. */
export const Wide = ({ src, alt }: { src: StaticImageData; alt: string }) => (
  <Image src={src} alt={alt} unoptimized loading="eager" decoding="sync" fetchPriority="low" className="h-auto w-full rounded-panel border-2 border-foreground" />
);

/** Real screenshots of a project, one at a time. */
export const Screens = ({ label, screens }: { label: string; screens: Screen[] }) => (
  <Tabs.Root defaultValue={screens[0].label} className="flex flex-col items-center gap-6">
    <Tabs.List activateOnFocus aria-label={label} className="flex flex-wrap justify-center gap-2">
      {screens.map((s) => (
        <Tabs.Tab
          key={s.label}
          value={s.label}
          className="min-h-11 cursor-pointer rounded-full border-2 border-foreground px-4 text-base font-bold transition-colors duration-150 data-active:bg-foreground data-active:text-background"
        >
          {s.label}
        </Tabs.Tab>
      ))}
    </Tabs.List>
    {screens.map((s) => (
      <Tabs.Panel key={s.label} value={s.label} keepMounted className="w-full max-w-80 rounded-[2.75rem]">
        <Image src={s.src} alt={s.alt} unoptimized loading="eager" decoding="sync" fetchPriority="low" className="h-auto w-full animate-[swap_0.2s] rounded-[2.75rem] border-8 border-foreground bg-foreground" />
      </Tabs.Panel>
    ))}
  </Tabs.Root>
);
