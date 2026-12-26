"use client";

import { Popover } from "@base-ui/react/popover";
import { Fragment, useId, useLayoutEffect, useRef, useState } from "react";
import { Icon } from "@/components/icon";
import { load, useMentions } from "@/components/mentions";
import { box } from "@/components/ui/field";
import type { Mention } from "@/lib/mentions";
import { cn } from "@/lib/utils";

const kinds = { text: "Text", voice: "Voice", forum: "Forum", news: "Announcement", stage: "Stage" };

/** The "@" or "#" someone is typing: where it starts, and what comes after it. */
function typing(field: HTMLTextAreaElement) {
  if (field.selectionStart !== field.selectionEnd) return;
  const found = field.value.slice(0, field.selectionStart).match(/(?<![\p{L}\p{N}_/])([@#])([^\s@#]{0,40})$/u);
  return found && { at: found.index!, sign: found[1], word: found[2].toLowerCase() };
}

/** Members whose name starts with the word come first. Channels stay in the order of Discord. */
function search(all: Mention[], sign: string, word: string) {
  const places = (m: Mention) => [m.name, m.shown ?? ""].map((name) => name.toLowerCase().indexOf(word)).filter((at) => at >= 0);
  const fits = all.filter((m) => m.sign === sign && places(m).length);
  return sign === "#" ? fits : fits.sort((a, b) => Number(places(a)[0] > 0) - Number(places(b)[0] > 0)).slice(0, 8);
}

// shortcut: older Safari on iPhones puts 3px beside the text of a textarea, remove when nobody uses a Safari from before field-sizing
const inset = () => {
  if (!CSS.supports("-webkit-touch-callout", "none")) return 0;
  if (!CSS.supports("field-sizing", "content")) return 3;
  const probe = document.createElement("textarea");
  probe.style.cssText = "field-sizing:content;position:absolute;border:0;padding:0;min-width:0;min-height:0";
  document.body.append(probe);
  const width = probe.offsetWidth;
  probe.remove();
  return width >= 6 ? 3 : 0;
};

/**
 * A text field of several lines where "@" mentions a member of the server and "#" a channel. Works like a textarea.
 * Its text holds names, such as "@d3v_c". The worker makes them real mentions with linker() from worker/mentions.ts.
 */
export function MentionField({ className, onChange, ...props }: React.ComponentProps<"textarea">) {
  const field = useRef<HTMLTextAreaElement>(null);
  const id = useId();
  const [found, setFound] = useState<Mention[]>([]);
  const [active, setActive] = useState(0);
  const layer = useRef<HTMLDivElement>(null);
  const [typed, setTyped] = useState(String(props.defaultValue ?? ""));
  const [[from, to], setSelection] = useState([0, 0]);
  const parts = useMentions(props.value === undefined ? typed : String(props.value));
  const open = found.length > 0;
  const close = () => setFound([]);

  // The layer with the pills lies over the text, so it has to scroll and wrap like it.
  const follow = () => { layer.current!.scrollTop = field.current!.scrollTop; };
  useLayoutEffect(follow);
  useLayoutEffect(() => { layer.current!.style.setProperty("--inset", `${inset()}px`); }, []);

  const look = async () => {
    if (!typing(field.current!)) return close();
    const all = await load();
    // The text can have changed while the list was loading.
    const now = field.current && document.activeElement === field.current && typing(field.current);
    const next = now ? search(all, now.sign, now.word) : [];
    setFound(next);
    setActive(Math.max(0, next.findIndex((m) => now && m.name.toLowerCase().startsWith(now.word))));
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

  // Keys the list of mentions doesn't take go to the field's own onKeyDown.
  const press = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (!open || e.nativeEvent.isComposing) return props.onKeyDown?.(e);
    const step = { ArrowDown: 1, ArrowUp: -1 }[e.key];
    if (step) setActive((active + step + found.length) % found.length);
    else if (e.key === "Enter" || e.key === "Tab") pick(found[active]);
    else if (e.key === "Escape") close();
    else return props.onKeyDown?.(e);
    e.preventDefault();
  };

  return (
    <div className="relative flow-root">
      <textarea placeholder="@ for a member, # for a channel" {...props} ref={field} onChange={(e) => { onChange?.(e); setTyped(e.target.value); look(); }} onKeyDown={press} onClick={look} onBlur={close} onScroll={follow}
        onSelect={(e) => setSelection([e.currentTarget.selectionStart, e.currentTarget.selectionEnd])}
        aria-autocomplete="list" aria-haspopup="listbox" aria-controls={open ? id : undefined} aria-activedescendant={open ? `${id}-${active}` : undefined}
        className={cn(box, "block field-sizing-content max-h-[60svh] min-h-28 resize-none placeholder:text-muted-foreground", className)} />
      {/* The pills. The text in the field stays the real one: a mention turns back into it while the cursor or the selection is in it. */}
      <div ref={layer} aria-hidden className={cn(box, "pointer-events-none absolute inset-0 overflow-y-auto border-transparent wrap-break-word whitespace-pre-wrap text-transparent select-none [scrollbar-color:transparent_transparent] forced-colors:hidden", className)}>
        <div className="px-(--inset)">
          {parts.map(({ at, text, mention }) => (mention && !(from < at + text.length && to > at) ? <span key={at} className="mention">{text}</span> : text))}
          {/* A last empty line takes up space only when something is on it. */}
          {"\u200b"}
        </div>
      </div>
      <Popover.Root open={open} onOpenChange={(open) => open || close()}>
        <Popover.Portal>
          <Popover.Positioner anchor={field} align="start" sideOffset={12} collisionPadding={16} className="z-50 w-(--anchor-width) max-w-96 outline-none">
            <Popover.Popup role="listbox" id={id} aria-label="Mention" initialFocus={false} finalFocus={false} className="max-h-[min(20.5rem,var(--available-height))] overflow-y-auto overscroll-contain rounded-panel border-2 border-foreground bg-background p-2 text-foreground outline-none">
              {found.map((m, i) => (
                <Fragment key={i}>
                  {m.group && m.group !== found[i - 1]?.group && <p role="presentation" onPointerDown={(e) => e.preventDefault()} onMouseDown={(e) => e.preventDefault()} className="truncate px-4 pt-3 pb-1 text-base text-muted-foreground">{m.group}</p>}
                  {/* Pressing must not take the focus from the text. */}
                  <div id={`${id}-${i}`} role="option" aria-selected={i === active} ref={i === active ? (el) => el?.scrollIntoView({ block: "nearest" }) : undefined}
                    onPointerDown={(e) => e.preventDefault()} onMouseDown={(e) => e.preventDefault()} onPointerMove={() => setActive(i)} onClick={() => pick(m)}
                    className="flex min-h-12 cursor-pointer items-center gap-3 rounded-2xl px-4 py-2 select-none aria-selected:bg-foreground aria-selected:text-background">
                    {/* The channel's icon stands in for the "#". A picture that doesn't load leaves an empty circle. */}
                    {/* eslint-disable-next-line @next/next/no-img-element -- Small already, and Next.js can't resize on a static site. */}
                    {m.kind ? <Icon name={`channel-${m.kind}`} label={`${kinds[m.kind]} channel`} className="size-6" /> : <span className="size-8 shrink-0 overflow-hidden rounded-full bg-border"><img src={m.picture} alt="" className="size-full" /></span>}
                    <span className="min-w-0 truncate font-bold">{m.name}</span>
                    {m.shown && m.shown !== m.name && <span className="min-w-0 truncate">{m.shown}</span>}
                  </div>
                </Fragment>
              ))}
            </Popover.Popup>
          </Popover.Positioner>
        </Popover.Portal>
      </Popover.Root>
    </div>
  );
}
