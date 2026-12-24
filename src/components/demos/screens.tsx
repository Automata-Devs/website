import Image, { type StaticImageData } from "next/image";
import { useState } from "react";
import { Button } from "@/components/ui/button";

export type Screen = { label: string; src: StaticImageData; alt: string };

/** Real screenshots of a project in a phone, with a button for each. */
export function Screens({ label, screens }: { label: string; screens: Screen[] }) {
  const [picked, setPicked] = useState(0);

  return (
    <div className="flex flex-col items-center gap-6">
      <div role="group" aria-label={label} className="flex flex-wrap justify-center gap-2">
        {screens.map((s, i) => (
          <Button key={s.label} variant={i === picked ? "default" : "outline"} aria-pressed={i === picked} onClick={() => setPicked(i)}>
            {s.label}
          </Button>
        ))}
      </div>
      <div className="grid w-full max-w-80 overflow-hidden rounded-[2.75rem] border-10 border-foreground bg-foreground">
        {screens.map((s, i) => (
          <Image
            key={s.label}
            src={s.src}
            alt={s.alt}
            aria-hidden={i !== picked}
            unoptimized
            className={`col-start-1 row-start-1 h-auto w-full rounded-[2.1rem] transition-opacity duration-500 ${i === picked ? "" : "opacity-0"}`}
          />
        ))}
      </div>
    </div>
  );
}
