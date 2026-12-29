"use client";

import { useEffect, useId, useState, type ReactNode } from "react";
import { Icon } from "@/components/icon";
import { Ring } from "@/components/loading";
import { Button } from "@/components/ui/button";
import type { IconName } from "@/lib/icons";
import { cn } from "@/lib/utils";

/* ---- Skeletons ---- */

/**
 * A loading placeholder that keeps the room of the real content from the first moment.
 * It stays invisible for the first half second (`show` comes from `useShown`), then fades in
 * with the turning ring in the middle. Screen readers hear `label` right away.
 */
export function Skeleton({ show, label, className, children, ring = true }: { show: boolean; label: string; className?: string; children: ReactNode; ring?: boolean }) {
  return (
    <div role="status" aria-live="polite" className={cn("relative transition-opacity duration-200", show ? "opacity-100" : "opacity-0", className)}>
      <div aria-hidden>{children}</div>
      {ring && (
        <span aria-hidden className="pointer-events-none absolute inset-0 grid place-items-center">
          <span className="grid place-items-center rounded-full bg-background p-2"><Ring className="size-10" /></span>
        </span>
      )}
      <span className="sr-only">{label}</span>
    </div>
  );
}

/** A bar that stands in for a line of text or a picture while it loads. */
export const Bone = ({ className }: { className?: string }) => <span aria-hidden className={cn("block rounded-full bg-card", className)} />;

/** Rows of a list, like applications, leave requests, members and the audit log. */
export function RowsSkeleton({ show, label = "Loading…", rows = 4, className }: { show: boolean; label?: string; rows?: number; className?: string }) {
  return (
    <Skeleton show={show} label={label} className={className}>
      <div className="border-b">
        {Array.from({ length: rows }, (_, i) => (
          <div key={i} className="flex items-center gap-4 border-t py-5 md:gap-6">
            <span className="hidden size-8 shrink-0 rounded-full bg-card sm:block" />
            <span className="grid min-w-0 flex-1 gap-2">
              <span className={cn("block h-6 rounded-full bg-card", i % 2 ? "w-2/5" : "w-1/3")} />
              <span className="block h-4 w-3/5 rounded-full bg-card" />
            </span>
            <span className="block h-5 w-16 shrink-0 rounded-full bg-card" />
          </div>
        ))}
      </div>
    </Skeleton>
  );
}

/** Cards in a grid, like projects, releases or team members. */
export function CardsSkeleton({ show, label = "Loading…", cards = 3, className, cardClassName = "min-h-40 rounded-panel bg-card" }: { show: boolean; label?: string; cards?: number; className?: string; cardClassName?: string }) {
  return (
    <Skeleton show={show} label={label} className={className}>
      <div className="grid gap-6 sm:grid-cols-2 md:grid-cols-3">
        {Array.from({ length: cards }, (_, i) => <div key={i} className={cardClassName} />)}
      </div>
    </Skeleton>
  );
}

/** Messages in a chat window, with a picture beside each group. */
export function ChatSkeleton({ show, label = "Loading messages…", className, ring = true }: { show: boolean; label?: string; className?: string; ring?: boolean }) {
  return (
    <Skeleton show={show} label={label} className={className} ring={ring}>
      <div className="grid gap-5 py-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className={cn("flex items-start gap-3 px-4", i % 2 ? "pl-16" : "")}>
            <span className="block size-10 shrink-0 rounded-full bg-card" />
            <span className="grid min-w-0 flex-1 gap-2 pt-1">
              <span className="block h-4 w-24 rounded-full bg-card" />
              <span className={cn("block h-5 rounded-full bg-card", i % 2 ? "w-4/5" : "w-3/5")} />
              {i === 1 && <span className="block h-5 w-2/5 rounded-full bg-card" />}
            </span>
          </div>
        ))}
      </div>
    </Skeleton>
  );
}

/** The big opening of a page whose words depend on who is signed in, such as the staff application or appeals. */
export function HeroSkeleton({ show = true, label = "Loading…" }: { show?: boolean; label?: string }) {
  return (
    <Skeleton show={show} label={label} className="grid grid-cols-1 items-center gap-8 md:grid-cols-2 md:gap-x-16">
      <div className="grid gap-5 py-2 pl-6 md:pl-10">
        <Bone className="h-14 w-3/4 rounded-2xl md:h-20" />
        <Bone className="h-14 w-1/2 rounded-2xl md:h-20" />
        <Bone className="mt-4 h-6 w-full max-w-[42ch]" />
        <Bone className="h-6 w-4/5 max-w-[42ch]" />
        <Bone className="mt-4 h-14 w-48" />
      </div>
      <Bone className="mx-auto aspect-square w-40 rounded-full md:w-4/5" />
    </Skeleton>
  );
}

/** Settings rows: a name and hint on the left, a field on the right. */
export function FormSkeleton({ show, label = "Loading…", rows = 4, className }: { show: boolean; label?: string; rows?: number; className?: string }) {
  return (
    <Skeleton show={show} label={label} className={className}>
      <div className="border-b">
        {Array.from({ length: rows }, (_, i) => (
          <div key={i} className="grid gap-3 border-t py-5 md:grid-cols-[minmax(0,14rem)_minmax(0,1fr)] md:items-center md:gap-8">
            <div className="grid gap-2">
              <Bone className="h-5 w-2/5" />
              <Bone className="h-4 w-4/5" />
            </div>
            <Bone className={cn("h-11", i % 3 === 0 ? "w-full max-w-sm" : "w-2/3")} />
          </div>
        ))}
      </div>
    </Skeleton>
  );
}

/* ---- Empty states ---- */

/** A section with nothing in it yet, or nothing that matches. Says why, and offers the next step. */
export function Empty({ icon = "missing", title, text, action, className, compact }: {
  icon?: IconName;
  title: string;
  text?: ReactNode;
  action?: ReactNode;
  className?: string;
  compact?: boolean;
}) {
  return (
    <div className={cn("grid justify-items-start gap-3", compact ? "py-2" : "rounded-panel bg-card p-6 md:p-8", className)}>
      <span aria-hidden className="grid size-11 place-items-center rounded-full bg-background">
        <Icon name={icon} className="size-6" />
      </span>
      <div className="grid gap-1">
        <p className="text-item font-bold wrap-anywhere">{title}</p>
        {text && <div className="max-w-[48ch] text-muted-foreground wrap-anywhere">{text}</div>}
      </div>
      {action && <div className="mt-2 flex flex-wrap gap-3">{action}</div>}
    </div>
  );
}

/* ---- Error states ---- */

/** A short reference people can read to support. Not a secret: it holds only what is already on the screen. */
function reference() {
  const bytes = new Uint8Array(4);
  if (typeof crypto !== "undefined" && typeof crypto.getRandomValues === "function") crypto.getRandomValues(bytes);
  else for (let i = 0; i < bytes.length; i++) bytes[i] = Math.floor(Math.random() * 256);
  return `AD-${[...bytes].map((b) => b.toString(16).padStart(2, "0")).join("").toUpperCase()}`;
}

/**
 * Something that did not load. Says what failed, offers to try again, and for an important failure
 * shows a reference with a copy button. `reference` is off by default for small, inline problems.
 */
export function Problem({ title = "This part didn’t load", text, onRetry, retryLabel = "Try again", className, compact, reference: withReference = false, children }: {
  title?: string;
  text?: ReactNode;
  onRetry?: () => void;
  retryLabel?: string;
  className?: string;
  compact?: boolean;
  reference?: boolean;
  children?: ReactNode;
}) {
  const heading = useId();
  const [code] = useState(() => (withReference ? reference() : ""));
  const [copied, setCopied] = useState<"idle" | "ok" | "no">("idle");
  useEffect(() => {
    if (copied === "idle") return;
    const timer = setTimeout(() => setCopied("idle"), 2500);
    return () => clearTimeout(timer);
  }, [copied]);
  const copy = async () => {
    const line = `${code} · ${title}${typeof text === "string" ? ` · ${text}` : ""} · ${new Date().toISOString()}`;
    try {
      await navigator.clipboard.writeText(line);
      setCopied("ok");
    } catch {
      setCopied("no");
    }
  };
  return (
    <div role="alert" aria-labelledby={heading} className={cn("grid justify-items-start gap-3 rounded-panel border-2 border-foreground p-5 md:p-6", compact && "gap-2 p-4", className)}>
      <div className="flex items-start gap-3">
        <Icon name="error" className="mt-1 size-6 shrink-0" />
        <div className="min-w-0">
          <p id={heading} className="font-bold wrap-anywhere">{title}</p>
          {text && <div className="mt-1 text-muted-foreground wrap-anywhere">{text}</div>}
        </div>
      </div>
      {children}
      {(onRetry || withReference) && (
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pl-9">
          {onRetry && <Button type="button" variant="outline" onClick={onRetry}>{retryLabel}</Button>}
          {withReference && (
            <span className="flex flex-wrap items-center gap-2 text-base text-muted-foreground">
              <span>Reference <code className="font-bold text-foreground">{code}</code></span>
              <button type="button" onClick={copy} className="text-link cursor-pointer text-base text-foreground" aria-label={copied === "ok" ? "Reference copied" : `Copy reference ${code}`}>
                <Icon name={copied === "ok" ? "check" : "link"} className="size-4" />
                {copied === "ok" ? "Copied" : "Copy"}
              </button>
            </span>
          )}
        </div>
      )}
      <span role="status" aria-live="polite" className="sr-only">
        {copied === "ok" ? "Reference copied to the clipboard." : copied === "no" ? "The reference could not be copied." : ""}
      </span>
    </div>
  );
}
