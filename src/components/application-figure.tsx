/** The lines and the tick that the pencil wrote. */
const written = ["M190 165L330 165", "M190 260L450 260", "M190 345L400 345", "M190 435L228 473L312 388"];
/** Points down, with its tip at 0 0. */
const pencil = "M-34 -74L-7 -12Q0 2 7 -12L34 -74V-226H-34ZM-34 -246H34V-268A22 22 0 0 0 12 -290H-12A22 22 0 0 0 -34 -268Z";
/** Three soft corners and one hard one, like our icons. */
const sheet = "M204 40H436A84 84 0 0 1 520 124V456A84 84 0 0 1 436 540H130A10 10 0 0 1 120 530V124A84 84 0 0 1 204 40Z";
const place = "translate(425 445) rotate(40) scale(1.2)";

/** An application with a pencil. Its lines are written one by one. */
export const ApplicationFigure = ({ className }: { className?: string }) => (
  <svg aria-hidden viewBox="100 20 590 540" fill="currentColor" className={className}>
    <mask id="sheet" maskUnits="userSpaceOnUse" x="-100" y="-150" width="900" height="800">
      <rect x="-100" y="-150" width="900" height="800" fill="#fff" />
      {written.map((d, i) => <path key={d} d={d} pathLength="1" fill="none" stroke="#000" strokeWidth={40} className="write" style={{ "--i": i } as React.CSSProperties} />)}
      <path d={pencil} transform={place} fill="#000" stroke="#000" strokeWidth={34} strokeLinejoin="round" />
    </mask>
    <path d={sheet} mask="url(#sheet)" />
    <path d={pencil} transform={place} />
  </svg>
);
