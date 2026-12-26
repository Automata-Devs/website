/** The dark end of a page, with one thing to do next. The footer continues it. */
export const Ending = ({ children }: { children: React.ReactNode }) => (
  <section className="ink rounded-t-[2.5rem] border-b">
    <div className="reveal page flex flex-wrap items-center justify-between gap-8 py-16 md:py-20">{children}</div>
  </section>
);
