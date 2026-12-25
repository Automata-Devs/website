import Image, { type StaticImageData } from "next/image";

export type Screen = { label: string; src: StaticImageData; alt: string };

/** Real screenshots of a project, side by side. On a phone you swipe through them. */
export const Screens = ({ screens }: { screens: Screen[] }) => (
  <ul
    // Browsers let people scroll this with the keyboard only when it can have focus.
    tabIndex={0}
    aria-label="Screenshots"
    className="flex snap-x snap-mandatory gap-5 overflow-x-auto pb-2 max-md:-mx-(--gutter) max-md:scroll-px-(--gutter) max-md:px-(--gutter) md:justify-between md:gap-8"
  >
    {screens.map((s) => (
      <li key={s.label} className="w-64 shrink-0 snap-start md:w-full md:max-w-80 md:shrink">
        <figure>
          <Image src={s.src} alt={s.alt} unoptimized className="h-auto w-full rounded-[2.25rem] border-8 bg-ink" />
          <figcaption className="mt-3 text-center">{s.label}</figcaption>
        </figure>
      </li>
    ))}
  </ul>
);
