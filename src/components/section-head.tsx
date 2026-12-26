/** The top of a section: a small label, its title, and a sentence or a link beside it on wide screens. */
export const SectionHead = ({ eyebrow, title, id, children }: { eyebrow: string; title: React.ReactNode; id?: string; children?: React.ReactNode }) => (
  <div className="reveal flex flex-wrap items-end justify-between gap-x-12 gap-y-4">
    <div>
      <p className="eyebrow"><span aria-hidden className="h-px w-8 bg-accent" />{eyebrow}</p>
      <h2 id={id} className="mt-4 text-section">{title}</h2>
    </div>
    {children && <div className="max-w-md text-muted-foreground">{children}</div>}
  </div>
);
