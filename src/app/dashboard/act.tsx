"use client";

import { AlertDialog } from "@base-ui/react/alert-dialog";
import { CSPProvider } from "@base-ui/react/csp-provider";
import { useId, useState } from "react";
import { Button } from "@/components/ui/button";
import { MentionField } from "@/components/ui/mention-field";
import { toast } from "@/components/ui/toast";
import type { ShownCase } from "@/lib/appeals";
import type { Action } from "@/lib/dashboard";
import { textOf } from "@/lib/format";
import { post, when } from "./ask";
import { Select } from "./setting";

/** Sends one action at a time and says how it went. `running` is the key of the button that waits, so only that one shows the ring. */
export function useAct(done: () => void) {
  const [busy, setBusy] = useState(false);
  const [running, setRunning] = useState<string>();
  const act = async (action: Action, key?: string) => {
    if (busy) return;
    setBusy(true);
    setRunning(key ?? action.do);
    const sending = post<{ ok: true; text: string }>("/dashboard/act", action);
    const id = toast.busy("One moment…");
    const answer = await sending;
    setBusy(false);
    setRunning(undefined);
    if ("error" in answer) return toast.error(answer.error, { id });
    toast.ok(answer.text, { id });
    done();
  };
  return { act, busy, running };
}

/** A button for something that can't simply be undone: a pop-up asks once more. */
export function Sure({ children, ask, small, className, disabled, loading, onClick }: { children: React.ReactNode; ask: string; small?: boolean; className?: string; disabled: boolean; loading?: boolean; onClick: () => void }) {
  return (
    // The pop-up would otherwise bring its own <style>, which our security headers block.
    <CSPProvider disableStyleElements>
      <AlertDialog.Root>
        <AlertDialog.Trigger
          disabled={disabled || loading}
          render={small
            ? <button type="button" className="text-link cursor-pointer" />
            : <Button type="button" variant="outline" className={className} loading={loading} />}
        >{children}</AlertDialog.Trigger>
        <AlertDialog.Portal>
          <AlertDialog.Backdrop className="fixed inset-0 z-50 bg-foreground/40 transition-opacity duration-200 ease-glide data-ending-style:opacity-0 data-starting-style:opacity-0" />
          <AlertDialog.Popup className="fixed top-1/2 left-1/2 z-50 w-[min(28rem,calc(100vw-2rem))] -translate-1/2 rounded-panel border-2 border-foreground bg-background p-6 text-foreground outline-none transition-[opacity,scale] duration-200 ease-glide data-ending-style:scale-97 data-ending-style:opacity-0 data-starting-style:scale-97 data-starting-style:opacity-0">
            <AlertDialog.Title className="text-item wrap-anywhere">{ask}</AlertDialog.Title>
            <div className="mt-6 flex flex-wrap items-center justify-end gap-3">
              <AlertDialog.Close render={<Button type="button" variant="outline" />}>Cancel</AlertDialog.Close>
              <AlertDialog.Close render={<Button type="button" disabled={disabled} loading={loading} />} onClick={onClick}>Yes</AlertDialog.Close>
            </div>
          </AlertDialog.Popup>
        </AlertDialog.Portal>
      </AlertDialog.Root>
    </CSPProvider>
  );
}

export const Reason = ({ title = "Reason", value, hint, max, onChange }: { title?: string; value: string; hint: string; max: number; onChange: (value: string) => void }) => {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="font-bold">{title}</label>
      <p id={`${id}-hint`} className="text-base text-muted-foreground">{hint}</p>
      <MentionField id={id} aria-describedby={`${id}-hint`} maxLength={max} value={value} onChange={(e) => onChange(e.target.value)} className="mt-2 max-h-[40svh]" />
    </div>
  );
};

export const Choice = ({ label, ...props }: { label: string } & Omit<React.ComponentProps<typeof Select>, "id">) => {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="mb-2 block font-bold">{label}</label>
      <Select id={id} {...props} />
    </div>
  );
};

const kinds: Record<string, string> = { warn: "Warned", timeout: "Timed out", untimeout: "Timeout ended", kick: "Kicked", ban: "Banned", unban: "Unbanned" };

/** What was done to someone, by whom and when. */
export const happened = (c: ShownCase) => `${kinds[c.kind] ?? textOf(c.kind, "Decision")} by ${textOf(c.by, "someone Discord no longer knows")}${c.at ? `, ${when(c.at)}` : ""}${c.until ? `, until ${when(c.until)}` : ""}`;
