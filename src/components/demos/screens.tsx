import { Tabs } from "@base-ui/react/tabs";
import Image, { type StaticImageData } from "next/image";

export type Screen = { label: string; src: StaticImageData; alt: string };

/** Real screenshots of a project, one at a time. */
export const Screens = ({ label, screens }: { label: string; screens: Screen[] }) => (
  <Tabs.Root defaultValue={screens[0].label} className="flex flex-col items-center gap-6">
    <Tabs.List activateOnFocus aria-label={label} className="flex flex-wrap justify-center gap-x-6">
      {screens.map((s) => (
        <Tabs.Tab
          key={s.label}
          value={s.label}
          className="min-h-11 cursor-pointer border-b-2 border-transparent px-1 font-semibold text-muted-foreground transition-colors duration-150 hover:text-foreground data-active:border-foreground data-active:text-foreground"
        >
          {s.label}
        </Tabs.Tab>
      ))}
    </Tabs.List>
    {screens.map((s) => (
      <Tabs.Panel key={s.label} value={s.label} keepMounted className="w-full max-w-88 rounded-panel">
        <Image src={s.src} alt={s.alt} unoptimized className="h-auto w-full rounded-panel border" />
      </Tabs.Panel>
    ))}
  </Tabs.Root>
);
