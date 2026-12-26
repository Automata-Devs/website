import { stages, type Stage as StageId } from "@/lib/site";

/** Where a project stands: a coloured dot and a short label. */
export const Stage = ({ stage, className = "" }: { stage: StageId; className?: string }) => {
  const { label, tone } = stages[stage];
  return (
    <span className={`inline-flex items-center gap-2 rounded-full border bg-background/70 px-3 py-1 text-sm font-bold ${className}`}>
      <span aria-hidden className="size-2 rounded-full shadow-[0_0_0_3px_color-mix(in_srgb,currentColor_20%,transparent)]" style={{ background: tone, color: tone }} />
      {label}
    </span>
  );
};
