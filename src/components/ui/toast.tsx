"use client";

import { toast as show, Toaster as Sonner } from "sonner";
import { Icon } from "@/components/icon";
import { Ring } from "@/components/loading";

type More = { id?: string | number; description?: React.ReactNode; action?: React.ReactNode };

/** Short messages in the corner. Good news goes away by itself, a problem stays until someone closes it. With the `id` of `busy` it takes the place of that one. */
export const toast = {
  busy: (title: string) => show.loading(title),
  ok: (title: string, more?: More) => show.success(title, more),
  error: (why: React.ReactNode, { title = "That didn’t work", id }: { title?: string; id?: string | number } = {}) => show.error(title, { id, description: why, duration: Infinity }),
  clear: () => show.dismiss(),
};

const badge = "grid size-9 place-items-center rounded-full";

/** Where the messages appear. Once on every page that uses toast. */
export const Toaster = () => (
  <Sonner
    position="top-right"
    expand
    gap={8}
    offset={16}
    // Below the header that a small screen has.
    mobileOffset={{ top: 84, left: 16, right: 16 }}
    closeButton
    style={{ "--width": "24rem", fontFamily: "inherit" } as React.CSSProperties}
    icons={{
      success: <span className={`${badge} bg-accent text-accent-foreground`}><Icon name="check" className="size-4" /></span>,
      error: <span className={`${badge} bg-required text-[#1a0000]`}><Icon name="error" className="size-5" /></span>,
      loading: <span className={badge}><Ring className="size-6" /></span>,
      close: <Icon name="close" className="size-3.5" />,
    }}
    toastOptions={{
      unstyled: true,
      closeButtonAriaLabel: "Close message",
      classNames: {
        toast: "ink flex w-(--width) items-center gap-3 rounded-panel border border-border p-3 text-base leading-snug max-[600px]:w-full",
        icon: "shrink-0",
        content: "min-w-0 grow wrap-anywhere",
        title: "font-bold",
        description: "text-muted-foreground",
        closeButton: "order-last -my-1 -mr-1 grid size-11 shrink-0 cursor-pointer place-items-center rounded-full text-muted-foreground transition-colors duration-200 hover:bg-card hover:text-foreground",
      },
    }}
  />
);
