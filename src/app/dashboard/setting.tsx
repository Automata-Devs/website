import { Icon } from "@/components/icon";
import { Button } from "@/components/ui/button";
import { box, cover, ring, Tick } from "@/components/ui/field";
import type { Dashboard } from "@/lib/dashboard";
import type { Field, Row, Value } from "@/lib/settings";

type Server = Dashboard["server"];
type Option = { value: string; label: string };

/** Text and announcement channels, unless the setting asks for other kinds. */
const channelsOf = (server: Server, kinds: readonly number[] = [0, 5]): Option[] => server.channels.filter((c) => kinds.includes(c.type)).map((c) => ({ value: c.id, label: c.type === 2 ? c.name : `#${c.name}` }));
const rolesOf = (server: Server): Option[] => server.roles.map((r) => ({ value: r.id, label: r.name }));
/** Something that was chosen earlier and is gone from Discord since then. */
const gone = (value: string): Option => ({ value, label: "Deleted in Discord" });

const Select = ({ value, options, onChange, children, ...props }: Omit<React.ComponentProps<"select">, "onChange" | "value"> & { value: string; options: readonly Option[]; onChange: (value: string) => void }) => (
  <span className="relative block">
    <select {...props} value={value} onChange={(e) => onChange(e.target.value)} className={`${box} min-h-14 cursor-pointer appearance-none truncate rounded-full pr-14 pl-6`}>
      {children}
      {(!value || options.some((o) => o.value === value) ? options : [...options, gone(value)]).map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
    </select>
    <Icon name="arrow" className="pointer-events-none absolute top-1/2 right-5 size-6 -translate-y-1/2 rotate-90" />
  </span>
);

/** Several channels or roles: the chosen ones as pills, and a list to add more from. */
const Several = ({ id, value, options, noun, max, onChange, ...props }: { id: string; value: string[]; options: Option[]; noun: string; max: number; onChange: (value: string[]) => void; "aria-describedby"?: string }) => (
  <div className="grid gap-3">
    {value.length > 0 && (
      <ul className="flex flex-wrap gap-2">
        {value.map((v) => {
          const { label } = options.find((o) => o.value === v) ?? gone(v);
          return (
            <li key={v} className="flex max-w-full items-center rounded-full bg-foreground pl-4 text-base text-background">
              <span className="truncate">{label}</span>
              <button type="button" aria-label={`Remove ${label}`} onClick={() => onChange(value.filter((other) => other !== v))} className="grid size-11 shrink-0 cursor-pointer place-items-center rounded-full -outline-offset-6 focus-visible:outline-background"><Icon name="close" className="size-4" /></button>
            </li>
          );
        })}
      </ul>
    )}
    {value.length < max && (
      <Select id={id} {...props} value="" options={options.filter((o) => !value.includes(o.value))} onChange={(v) => onChange([...value, v])}>
        <option value="" disabled>Add a {noun}</option>
      </Select>
    )}
  </div>
);

const Rows = ({ field, id, value, server, onChange }: { field: Extract<Field, { type: "rows" }>; id: string; value: Row[]; server: Server; onChange: (value: Row[]) => void }) => (
  <div className="grid justify-items-start gap-4">
    {value.map((row, i) => (
      // Rows have no ID of their own. Every input shows its value from the draft, so the position is enough.
      <fieldset key={i} className="grid w-full gap-5 rounded-panel bg-card p-5">
        <legend className="sr-only">{field.label}, {i + 1}</legend>
        {field.columns.map((column) => (
          <div key={column.id} className="min-w-0">
            <Label field={column} id={`${id}-${i}-${column.id}`} />
            <div className="mt-2"><Control field={column} id={`${id}-${i}-${column.id}`} value={row[column.id]} server={server} onChange={(v) => onChange(value.map((r, at) => (at === i ? { ...r, [column.id]: v as Row[string] } : r)))} /></div>
          </div>
        ))}
        <button type="button" onClick={() => onChange(value.filter((_, at) => at !== i))} className="text-link cursor-pointer justify-self-start">Remove<span className="sr-only"> {i + 1}</span></button>
      </fieldset>
    ))}
    {value.length < field.max && (
      <Button variant="outline" onClick={() => onChange([...value, Object.fromEntries(field.columns.map((c) => [c.id, c.default])) as Row])}>Add {value.length ? "another" : "one"}</Button>
    )}
  </div>
);

/** Choices of several boxes have no single input, so their words are a title instead of a label. */
const grouped = (field: Field) => field.type === "choices" || field.type === "rows";

const Label = ({ field, id }: { field: Field; id: string }) => (
  <>
    {grouped(field) ? <p id={`${id}-ask`} className="font-bold">{field.label}</p> : <label htmlFor={id} className="block font-bold">{field.label}</label>}
    {field.hint && <p id={`${id}-hint`} className="max-w-[40ch] text-base text-muted-foreground">{field.hint}</p>}
  </>
);

function Control({ field, id, value, server, onChange }: { field: Field; id: string; value: Value; server: Server; onChange: (value: Value) => void }) {
  const shared = { id, "aria-describedby": field.hint && `${id}-hint` };
  switch (field.type) {
    case "toggle":
      return (
        <span className="relative inline-flex min-h-11 items-center gap-3">
          <input {...shared} type="checkbox" role="switch" checked={value as boolean} onChange={(e) => onChange(e.target.checked)} className={cover} />
          <span aria-hidden className={`flex h-8 w-14 items-center rounded-full border-2 border-foreground px-1 transition-colors duration-200 peer-checked:bg-foreground *:size-5 *:rounded-full *:bg-foreground *:transition-[translate] *:duration-200 *:ease-glide peer-checked:*:translate-x-6 peer-checked:*:bg-background ${ring}`}><span /></span>
          <span aria-hidden>{value ? "On" : "Off"}</span>
        </span>
      );
    case "number":
      return <input {...shared} type="number" inputMode="numeric" required min={field.min} max={field.max} step={1} value={value as number} onChange={(e) => onChange(e.target.value === "" ? "" : Number(e.target.value))} className={`${box} min-h-14 max-w-40 rounded-full px-6`} />;
    case "text":
      return <input {...shared} required={field.required} maxLength={field.max} value={value as string} onChange={(e) => onChange(e.target.value)} className={`${box} min-h-14 rounded-full px-6`} />;
    case "long":
      return <textarea {...shared} required={field.required} maxLength={field.max} value={value as string} onChange={(e) => onChange(e.target.value)} className={`${box} block field-sizing-content max-h-[60svh] min-h-28 resize-none`} />;
    case "list":
      return (
        <>
          <textarea {...shared} aria-describedby={`${shared["aria-describedby"] ?? ""} ${id}-lines`.trim()} value={(value as string[]).join("\n")} onChange={(e) => onChange(e.target.value.split("\n"))} className={`${box} block field-sizing-content max-h-[60svh] min-h-28 resize-none`} />
          <p id={`${id}-lines`} className="mt-2 text-base text-muted-foreground">One per line.</p>
        </>
      );
    case "choice":
      return <Select {...shared} value={value as string} options={field.options} onChange={onChange} />;
    case "choices": {
      const chosen = value as string[];
      return (
        <div role="group" aria-labelledby={`${id}-ask`} aria-describedby={shared["aria-describedby"]} className="grid gap-2">
          {field.options.map((o) => (
            <label key={o.value} className="relative flex min-h-11 cursor-pointer items-center gap-4">
              <input type="checkbox" checked={chosen.includes(o.value)} onChange={(e) => onChange(field.options.map((other) => other.value).filter((v) => (v === o.value ? e.target.checked : chosen.includes(v))))} className={cover} />
              <Tick />
              <span>{o.label}</span>
            </label>
          ))}
        </div>
      );
    }
    case "channel":
    case "role":
      return (
        <Select {...shared} value={value as string} options={field.type === "role" ? rolesOf(server) : channelsOf(server, field.kinds)} onChange={onChange}>
          <option value="" disabled={field.required}>{field.required ? `Choose a ${field.type}` : "None"}</option>
        </Select>
      );
    case "channels":
    case "roles":
      return <Several {...shared} value={value as string[]} options={field.type === "roles" ? rolesOf(server) : channelsOf(server)} noun={field.type.slice(0, -1)} max={field.max ?? 25} onChange={onChange} />;
    case "rows":
      return <Rows field={field} id={id} value={value as Row[]} server={server} onChange={onChange} />;
  }
}

/** One setting: its name on the left, the control on the right. */
export const Setting = (props: Parameters<typeof Control>[0]) => (
  <div className="grid gap-x-16 gap-y-3 border-t py-6 md:grid-cols-2" {...(props.field.type === "rows" && { role: "group", "aria-labelledby": `${props.id}-ask` })}>
    <div><Label field={props.field} id={props.id} /></div>
    <div className="min-w-0"><Control {...props} /></div>
  </div>
);

export { Select, channelsOf, rolesOf };
