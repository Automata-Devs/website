export const Ring = ({ className = "size-12" }: { className?: string }) => (
  <svg aria-hidden viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="4" className={`load-ring motion-reduce:hidden ${className}`}>
    <circle cx="24" cy="24" r="21" opacity="0.12" />
    <circle cx="24" cy="24" r="21" pathLength="100" strokeLinecap="round" className="load-arc" />
  </svg>
);

/** What stands there while something loads: a turning ring. Without motion it is the words. */
export const Loading = ({ className = "py-10" }: { className?: string }) => (
  <div role="status" className={`load flex items-center justify-center ${className}`}>
    <Ring />
    <p className="sr-only motion-reduce:not-sr-only">One moment.</p>
  </div>
);
