import { Icon } from "@/components/icon";
import { OpeningLogo } from "@/components/opening-logo";
import { platforms } from "@/lib/site";

// Where each platform sits on the outer orbit, in % of the figure. Below the logo, so the star stays free.
const spots = ["left-[2%] top-[22%]", "right-[0%] top-[67%]", "left-[6%] bottom-[14%]", "right-[8%] top-[12%]"];

/**
 * The home page's figure: the logo at the centre of its own orbits, with the platforms we build for on the outer one.
 * The orbit draws itself once, a dash of blue travels the middle ring, and the platforms float a little.
 */
export const HeroFigure = () => (
  <div className="relative mx-auto aspect-square w-full max-w-[34rem] md:row-span-2">
    <div aria-hidden className="grid-lines absolute inset-0 opacity-60 md:-inset-8" />
    <svg aria-hidden viewBox="0 0 600 600" className="absolute inset-0 size-full overflow-visible" fill="none">
      <g transform="rotate(-16 300 300)" strokeWidth="1.25">
        <ellipse cx="300" cy="300" rx="290" ry="150" stroke="var(--border)" />
        <ellipse cx="300" cy="300" rx="222" ry="112" stroke="var(--border)" />
        <ellipse cx="300" cy="300" rx="154" ry="76" stroke="var(--border)" />
        <ellipse cx="300" cy="300" rx="222" ry="112" stroke="var(--accent)" strokeWidth="2" strokeLinecap="round" pathLength="100" className="orbit-dash" />
      </g>
    </svg>
    <div aria-hidden className="absolute inset-[22%] rounded-full bg-[radial-gradient(closest-side,var(--accent-soft),transparent)]" />
    <OpeningLogo className="hero-logo absolute top-1/2 left-1/2 w-[52%] -translate-x-1/2 -translate-y-[56%]" />
    <ul aria-label="Where our software runs">
      {platforms.map(({ id, name, icon }, i) => (
        <li key={id} className={`float absolute ${spots[i]}`} style={{ "--i": i } as React.CSSProperties}>
          <span className="rise flex items-center gap-2 notch border bg-card/90 px-3 py-2 text-sm font-bold shadow-[0_1rem_2rem_-1rem_#000] backdrop-blur-sm md:px-4 md:text-base" style={{ "--i": i + 5 } as React.CSSProperties}>
            <Icon name={icon} className="size-4 text-accent md:size-5" />
            {name}
          </span>
        </li>
      ))}
    </ul>
  </div>
);
