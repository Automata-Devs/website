"use client";

import { Popover } from "@base-ui/react/popover";
import { useId, useRef, useState } from "react";
import { box } from "@/components/ui/field";
import type { Mention } from "@/lib/mentions";
import { cn } from "@/lib/utils";

// One list for all fields of the page. People who aren't signed in or not in the server have none, and write as usual.
let list: Promise<Mention[]> | undefined;
const load = () => (list ??= fetch("/mentions").then((res) => {
  if (!res.ok) throw new Error(`mentions ${res.status}`);
  return res.json() as Promise<Mention[]>;
}).catch(() => { list = undefined; return []; }));

/** The "@" or "#" someone is typing: where it starts, and what comes after it. */
function typing(field: HTMLTextAreaElement) {
  if (field.selectionStart !== field.selectionEnd) return;
  const found = field.value.slice(0, field.selectionStart).match(/(?<![\p{L}\p{N}_/])([@#])([^\s@#]{0,40})$/u);
  return found && { at: found.index!, sign: found[1], word: found[2].toLowerCase() };
}

/** Names that start with the word come first. */
function search(all: Mention[], sign: string, word: string) {
  const places = (m: Mention) => [m.name, m.shown ?? ""].map((name) => name.toLowerCase().indexOf(word)).filter((at) => at >= 0);
  return all.filter((m) => m.sign === sign && places(m).length).sort((a, b) => Number(places(a)[0] > 0) - Number(places(b)[0] > 0)).slice(0, 8);
}

/**
 * A text field of several lines where "@" mentions a member of the server and "#" a channel. Works like a textarea.
 * Its text holds names, such as "@d3v_c". The worker makes them real mentions with linker() from worker/mentions.ts.
 */
export function MentionField({ className, onChange, ...props }: React.ComponentProps<"textarea">) {
  const field = useRef<HTMLTextAreaElement>(null);
  const id = useId();
  const [found, setFound] = useState<Mention[]>([]);
  const [active, setActive] = useState(0);
  const open = found.length > 0;
  const close = () => setFound([]);

  const look = async () => {
    if (!typing(field.current!)) return close();
    const all = await load();
    // The text can have changed while the list was loading.
    const now = field.current && document.activeElement === field.current && typing(field.current);
    setFound(now ? search(all, now.sign, now.word) : []);
    setActive(0);
  };

  const pick = ({ sign, name }: Mention) => {
    const area = field.current!, now = typing(area);
    close();
    const text = `${sign}${name} `;
    if (!now || (area.maxLength >= 0 && area.value.length - now.word.length - 1 + text.length > area.maxLength)) return;
    area.setRangeText(text, now.at, area.selectionStart, "end");
    // The form and React then hear about it, as if it was typed.
    area.dispatchEvent(new Event("input", { bubbles: true }));
  };

  const press = (e: React.KeyboardEvent) => {
    if (!open || e.nativeEvent.isComposing) return;
    const step = { ArrowDown: 1, ArrowUp: -1 }[e.key];
    if (step) setActive((active + step + found.length) % found.length);
    else if (e.key === "Enter" || e.key === "Tab") pick(found[active]);
    else if (e.key === "Escape") close();
    else return;
    e.preventDefault();
  };

  return (
    <>
      <textarea placeholder="@ for a member, # for a channel" {...props} ref={field} onChange={(e) => { onChange?.(e); look(); }} onKeyDown={press} onClick={look} onBlur={close}
        aria-autocomplete="list" aria-haspopup="listbox" aria-controls={open ? id : undefined} aria-activedescendant={open ? `${id}-${active}` : undefined}
        className={cn(box, "block field-sizing-content max-h-[60svh] min-h-28 resize-none placeholder:text-muted-foreground", className)} />
      <Popover.Root open={open} onOpenChange={(open) => open || close()}>
        <Popover.Portal>
          <Popover.Positioner anchor={field} align="start" sideOffset={12} collisionPadding={16} className="z-50 w-(--anchor-width) max-w-96 outline-none">
            <Popover.Popup role="listbox" id={id} aria-label="Mention" initialFocus={false} finalFocus={false} className="max-h-[min(20.5rem,var(--available-height))] overflow-y-auto overscroll-contain rounded-panel border-2 border-foreground bg-background p-2 text-foreground outline-none">
              {found.map((m, i) => (
                // Pressing must not take the focus from the text.
                <div key={i} id={`${id}-${i}`} role="option" aria-selected={i === active} ref={i === active ? (el) => el?.scrollIntoView({ block: "nearest" }) : undefined}
                  onPointerDown={(e) => e.preventDefault()} onMouseDown={(e) => e.preventDefault()} onPointerMove={() => setActive(i)} onClick={() => pick(m)}
                  className="flex min-h-12 cursor-pointer items-center gap-3 rounded-2xl px-4 py-2 select-none aria-selected:bg-foreground aria-selected:text-background">
                  <span className="min-w-0 truncate font-bold">{m.sign}{m.name}</span>
                  {m.shown && m.shown !== m.name && <span className="min-w-0 truncate">{m.shown}</span>}
                </div>
              ))}
            </Popover.Popup>
          </Popover.Positioner>
        </Popover.Portal>
      </Popover.Root>
    </>
  );
}
