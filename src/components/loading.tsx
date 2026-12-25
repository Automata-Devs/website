import { orbitLine } from "@/components/opening-logo";
import { shapes, viewBox } from "@/components/logo";

/** What stands there while something loads: the orbit travels around the A and the star answers. Without motion it is the logo and the words. */
export const Loading = ({ className = "py-10" }: { className?: string }) => (
  <div role="status" className={`load flex flex-col items-center justify-center gap-6 ${className}`}>
    <svg aria-hidden viewBox={viewBox} fill="currentColor" className="w-32 overflow-visible">
      <mask id="load-orbit" maskUnits="userSpaceOnUse" x="150" y="300" width="950" height="650">
        <path d={orbitLine} pathLength="1" fill="none" stroke="#fff" strokeWidth="125" className="load-orbit" />
      </mask>
      <path d={shapes.a + shapes.leg} />
      <path d={shapes.orbit} opacity="0.15" />
      <path d={shapes.orbit} mask="url(#load-orbit)" />
      <path d={shapes.star} className="load-star" />
    </svg>
    <p className="sr-only motion-reduce:not-sr-only">One moment.</p>
  </div>
);
