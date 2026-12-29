import { Icon } from "@/components/icon";
import { buttonVariants } from "@/components/ui/button";
import { cover, ring } from "@/components/ui/field";
import type { Question } from "@/lib/application";

/** Shown under a question that still needs an answer. */
export const Missing = ({ id, show, children }: { id: string; show: boolean; children: React.ReactNode }) => (
  <p id={`${id}-missing`} className="mt-3 flex items-center gap-2 font-bold empty:hidden">{show && <><Icon name="error" />{children}</>}</p>
);

/** Marks what has to be answered. Screen readers hear "required" from the field itself. */
export const Required = () => <span aria-hidden className="text-required">&nbsp;*</span>;

/** One question: the words on the left, the answer on the right. */
export const Row = ({ id, ask, hint, optional, group, children }: Pick<Question, "id" | "ask" | "hint" | "optional"> & { group?: boolean; children: React.ReactNode }) => (
  <div className="grid gap-x-16 gap-y-4 border-t py-8 md:grid-cols-2" {...(group && { role: "radiogroup", "aria-required": !optional, "aria-labelledby": `${id}-ask`, "aria-describedby": `${id}-missing` })}>
    <div className="max-w-[34ch]">
      {group ? <p id={`${id}-ask`} className="text-item font-bold">{ask}{!optional && <Required />}</p> : <label htmlFor={id} className="block text-item font-bold">{ask}{!optional && <Required />}</label>}
      {(hint || optional) && <p id={`${id}-hint`} className="mt-1 text-muted-foreground">{[hint, optional && "You can skip this one."].filter(Boolean).join(" ")}</p>}
    </div>
    <div className="min-w-0">{children}</div>
  </div>
);

/** A choice with a dot, like the role picker of the application form. */
export const Choices = ({ id, options, picked }: { id: string; options: readonly string[]; picked?: string }) => (
  <div className="grid">
    {options.map((o) => (
      <label key={o} className="relative flex cursor-pointer items-center gap-5 border-t py-4 first:border-t-0">
        <input type="radio" name={id} value={o} required defaultChecked={picked === o} className={cover} />
        <span aria-hidden className={`grid size-7 shrink-0 place-items-center rounded-full border-2 border-foreground ${ring}`}>
          <span className="size-3.5 scale-0 rounded-full bg-foreground transition-[scale] duration-200 ease-glide in-[label:has(:checked)]:scale-100" />
        </span>
        <span className="min-w-0 font-bold wrap-anywhere">{o}</span>
      </label>
    ))}
  </div>
);

export const Pills = ({ id, options, picked }: { id: string; options: readonly string[]; picked?: string }) => (
  <div className="flex flex-wrap gap-3">
    {options.map((o) => (
      <label key={o} className="relative">
        <input type="radio" name={id} value={o} required defaultChecked={picked === o} className={cover} />
        <span className={`${buttonVariants({ variant: "outline" })} min-w-16 peer-checked:bg-size-[100%_100%] peer-checked:text-background wrap-anywhere ${ring}`}>{o}</span>
      </label>
    ))}
  </div>
);
