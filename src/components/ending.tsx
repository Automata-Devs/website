/** The end of a page, one step up from it, with one thing to do next. The footer continues it. */
export const Ending = ({ children }: { children: React.ReactNode }) => (
  <section className="ink relative overflow-hidden border-t">
    <div aria-hidden className="glow absolute inset-0" />
    <div className="reveal page relative flex flex-wrap items-center justify-between gap-8 py-16 md:py-24">{children}</div>
  </section>
);
