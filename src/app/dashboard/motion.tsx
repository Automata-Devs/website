import { Component, createElement, createRef, useState } from "react";
import { count } from "@/lib/format";

const digits = [..."0123456789"];

/** A number whose digits roll to the new ones when it changes. Odd values become a dash instead of "NaN". */
export function Rolling({ value }: { value: number | null | undefined }) {
  const text = typeof value === "number" && Number.isFinite(value) ? count(value) : "—";
  const [first] = useState(text.length);
  return (
    <span className="relative inline-flex">
      <span className="sr-only">{text}</span>
      {/* Counted from the right, so 9 becomes 10 by adding a digit in front. */}
      {[...text].map((c, i) => [text.length - i, c] as const).map(([place, c]) => (
        <span key={place} aria-hidden className={place > first ? "swap" : undefined}>
          {digits.includes(c) ? <span className="digit" style={{ "--digit": c } as React.CSSProperties}><span>{digits.map((d) => <span key={d} className="block text-center">{d}</span>)}</span></span> : c}
        </span>
      ))}
    </span>
  );
}

/** A word that comes up into place when it changes, but not when the page opens. */
export function Swap({ children }: { children: string }) {
  const [first] = useState(children);
  return <span key={children} className={children === first ? undefined : "swap inline-block"}>{children}</span>;
}

type Props = { of?: string; as?: "div" | "ul"; className?: string; children: React.ReactNode };
/**
 * A list in which new rows come up and the others glide to their new place. The rows need a key.
 * When `of` changes it is another list, such as the next page, and nothing moves.
 */
export class Glide extends Component<Props> {
  list = createRef<HTMLElement>();
  // Only a class can look at the page right before it changes.
  getSnapshotBeforeUpdate(before: Props) {
    if (before.of !== this.props.of) return null;
    return new Map([...this.list.current!.children].map((row) => [row, row.getBoundingClientRect().top]));
  }
  componentDidUpdate(_: Props, __: unknown, was: Map<Element, number> | null) {
    if (!was || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const rows = [...this.list.current!.children];
    const gliding = rows.flatMap((row) => row.getAnimations().filter(({ id }) => id === "glide"));
    // Nothing came, went or changed places, so what still moves may go on.
    if (rows.length === was.size && [...was.keys()].every((row, i) => row === rows[i])) return;
    gliding.forEach((a) => a.cancel());
    const now = rows.map((row) => row.getBoundingClientRect().top);
    rows.forEach((row, i) => {
      const from = was.get(row);
      if (from !== undefined && Math.abs(from - now[i]) < 1) return;
      row.animate([from === undefined ? { opacity: 0, transform: "translateY(-1rem)" } : { transform: `translateY(${from - now[i]}px)` }, {}], { id: "glide", duration: 600, easing: "cubic-bezier(0.19, 1, 0.22, 1)" });
    });
  }
  render() {
    const { as = "div", className, children } = this.props;
    return createElement(as, { ref: this.list, className }, children);
  }
}
