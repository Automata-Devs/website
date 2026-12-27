"use client";

import { useEffect, useState } from "react";

export const Ring = ({ className = "size-12" }: { className?: string }) => (
  <svg aria-hidden viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="4" className={`load-ring motion-reduce:hidden ${className}`}>
    <circle cx="24" cy="24" r="21" opacity="0.12" />
    <circle cx="24" cy="24" r="21" pathLength="100" strokeLinecap="round" className="load-arc" />
  </svg>
);

/** What stands there while something loads. The ring waits half a second, so a fast answer does not flash it. */
export const Loading = ({ className = "py-10" }: { className?: string }) => {
  const [show, setShow] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setShow(true), 500);
    return () => clearTimeout(timer);
  }, []);
  return (
    <div role="status" className={`load flex items-center justify-center ${className}`}>
      {show && <Ring />}
      <p className={show ? "sr-only motion-reduce:not-sr-only" : "sr-only"}>One moment.</p>
    </div>
  );
};
