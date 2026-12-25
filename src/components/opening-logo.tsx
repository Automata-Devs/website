import { shapes, viewBox } from "@/components/logo";

/** The middle of the orbit, from behind the A to the star. */
export const orbitLine = "M352 690" +
  "C325 708 311 724 300 739C284 762 288 794 331 794C380 797 440 783 490 769C545 754 595 741 640 726C690 709 735 690 780 671C810 658 838 645 862 630C882 618 900 607 916 593C938 575 958 560 957 543C954 524 920 519 884 520";

/** The logo of the home page. Once, the orbit draws itself around the A and the star lands. */
export const OpeningLogo = ({ className }: { className?: string }) => (
  <svg role="img" aria-label="Automata Devs logo" viewBox={viewBox} fill="currentColor" className={`overflow-visible ${className}`}>
    <mask id="orbit" maskUnits="userSpaceOnUse" x="150" y="300" width="950" height="650">
      <path d={orbitLine} pathLength="1" fill="none" stroke="#fff" strokeWidth="125" className="open-orbit" />
    </mask>
    <path d={shapes.a + shapes.leg} />
    <path d={shapes.orbit} mask="url(#orbit)" />
    <path d={shapes.star} className="open-star" />
  </svg>
);
