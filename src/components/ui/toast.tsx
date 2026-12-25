"use client";

import { Toast } from "@base-ui/react/toast";
import { Icon } from "@/components/icon";

const manager = Toast.createToastManager();

/** Short messages in the corner. Good news goes away by itself, a problem stays until someone closes it. */
export const toast = {
  ok: (text: React.ReactNode) => manager.add({ type: "ok", description: text }),
  error: (text: React.ReactNode, title?: string) => manager.add({ type: "error", title, description: text, timeout: 0, priority: "high" }),
  clear: () => manager.close(),
};

const List = () =>
  Toast.useToastManager().toasts.map((t) => (
    <Toast.Root
      key={t.id}
      toast={t}
      swipeDirection={["up", "right"]}
      className="ink translate-x-(--toast-swipe-movement-x) translate-y-(--toast-swipe-movement-y) rounded-panel border border-border transition-[opacity,translate] duration-350 ease-glide data-limited:hidden data-swiping:transition-none data-ending-style:opacity-0 data-starting-style:-translate-y-4 data-starting-style:opacity-0"
    >
      <Toast.Content className="flex items-start gap-3 py-2 pr-2 pl-5">
        <Icon name={t.type === "error" ? "error" : "check"} className="mt-2.5 size-6" />
        <div className="min-w-0 grow py-2 wrap-anywhere">
          <Toast.Title className="text-base font-bold" />
          <Toast.Description className="text-base" />
        </div>
        <Toast.Close aria-label="Close message" className="grid size-11 shrink-0 cursor-pointer place-items-center rounded-full -outline-offset-6"><Icon name="close" className="size-4" /></Toast.Close>
      </Toast.Content>
    </Toast.Root>
  ));

/** Where the messages appear. Once on every page that uses toast. */
export const Toaster = () => (
  <Toast.Provider toastManager={manager}>
    <Toast.Portal>
      {/* Below the header that a small screen has. */}
      <Toast.Viewport className="fixed top-20 right-4 left-4 z-50 ml-auto grid max-w-md gap-2 side:top-4"><List /></Toast.Viewport>
    </Toast.Portal>
  </Toast.Provider>
);
