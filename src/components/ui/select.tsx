"use client";

import { CSPProvider } from "@base-ui/react/csp-provider";
import { Select as Base } from "@base-ui/react/select";
import { Icon } from "@/components/icon";
import { box } from "@/components/ui/field";

export type Option = { value: string; label: string };

type Props = Pick<React.ComponentProps<"button">, "id" | "disabled" | "aria-label" | "aria-describedby" | "aria-invalid"> & {
  value: string;
  options: readonly Option[];
  onChange: (value: string) => void;
  /** Shown as long as `value` is not one of the options. */
  placeholder?: string;
  /** For a form that reads its fields: the choice is sent under this name. */
  name?: string;
  required?: boolean;
};

/**
 * The one dropdown of the site. A `<label htmlFor>` works as with a normal field.
 * A choice only calls `onChange`: the form around it gets no change event.
 */
export const Select = ({ value, options, onChange, placeholder, name, required, disabled, ...trigger }: Props) => (
  // The list would otherwise bring its own <style>, which our security headers block.
  <CSPProvider disableStyleElements>
    <Base.Root items={options} value={options.some((o) => o.value === value) ? value : null} onValueChange={(v) => v !== null && onChange(v)} name={name} required={required} disabled={disabled} modal={false}>
      <Base.Trigger {...trigger} className={`${box} group flex min-h-14 cursor-pointer items-center gap-2 rounded-full pr-5 pl-6 text-left disabled:cursor-default disabled:opacity-50`}>
        <Base.Value placeholder={placeholder} className="min-w-0 grow truncate data-placeholder:text-muted-foreground" />
        <Icon name="arrow" className="size-6 rotate-90 transition-[rotate] duration-300 ease-glide group-data-popup-open:-rotate-90" />
      </Base.Trigger>
      <Base.Portal>
        <Base.Positioner alignItemWithTrigger={false} sideOffset={8} collisionPadding={16} className="z-50 w-(--anchor-width) outline-none">
          <Base.Popup className="origin-(--transform-origin) rounded-panel border bg-raised shadow-[0_1.5rem_3rem_-1rem_#000] text-foreground outline-none transition-[opacity,scale] duration-200 ease-glide data-ending-style:scale-97 data-ending-style:opacity-0 data-starting-style:scale-97 data-starting-style:opacity-0">
            <Base.List className="max-h-[min(20.5rem,var(--available-height))] overflow-y-auto overscroll-contain rounded-[inherit] p-2 outline-none">
              {options.map((o) => (
                <Base.Item key={o.value} value={o.value} className="flex min-h-12 cursor-pointer items-center gap-4 rounded-2xl px-4 py-2 outline-none select-none data-highlighted:bg-foreground data-highlighted:text-background data-selected:font-bold">
                  <Base.ItemText className="min-w-0 grow wrap-anywhere">{o.label}</Base.ItemText>
                  <Base.ItemIndicator className="shrink-0"><Icon name="check" /></Base.ItemIndicator>
                </Base.Item>
              ))}
            </Base.List>
          </Base.Popup>
        </Base.Positioner>
      </Base.Portal>
    </Base.Root>
  </CSPProvider>
);
