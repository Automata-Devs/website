import { useId } from "react";

/** Small shapes scattered in a repeating tile: rings, triangles, squares, crosses, waves and our four-point star. Sits behind a box, very faint. */
export const Pattern = ({ className = "" }: { className?: string }) => {
  const id = useId();
  return (
    <svg aria-hidden="true" className={`pointer-events-none absolute inset-0 size-full text-foreground ${className}`}>
      <defs>
        <pattern id={id} width="220" height="220" patternUnits="userSpaceOnUse">
          <g fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="26" cy="30" r="9" />
            <path d="M92 18l12 20H80z" />
            <rect x="160" y="22" width="18" height="18" rx="3" transform="rotate(12 169 31)" />
            <path d="M34 98l12 12M46 98l-12 12" />
            <path d="M100 104c6-8 12-8 18 0s12 8 18 0" />
            <circle cx="182" cy="112" r="5" />
            <path d="M24 170l10 16 10-16" />
            <rect x="96" y="168" width="14" height="14" rx="3" transform="rotate(-18 103 175)" />
            <path d="M168 160l8 8M176 160l-8 8" />
          </g>
          {/* The star of the logo, solid. */}
          <path d="M142 62c1.6 8.4 4.6 11.4 13 13-8.4 1.6-11.4 4.6-13 13-1.6-8.4-4.6-11.4-13-13 8.4-1.6 11.4-4.6 13-13z" fill="currentColor" />
          <path d="M60 140c1.2 6.3 3.4 8.6 9.7 9.7-6.3 1.2-8.5 3.4-9.7 9.7-1.2-6.3-3.4-8.5-9.7-9.7 6.3-1.1 8.5-3.4 9.7-9.7z" fill="currentColor" />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill={`url(#${id})`} />
    </svg>
  );
};
