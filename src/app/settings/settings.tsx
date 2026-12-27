"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import { Icon } from "@/components/icon";
import { Opening } from "@/components/opening";
import { SignInNote } from "@/components/privacy-note";
import { SaveBar } from "@/components/save-bar";
import { Button, buttonVariants } from "@/components/ui/button";
import { box, cover, ring } from "@/components/ui/field";
import { noteMe, useMe } from "@/lib/live";

type Prefs = { display: string; pronouns: string; look: "cream" | "ink"; motion: "device" | "less"; listed: boolean; messages: boolean };
const empty: Prefs = { display: "", pronouns: "", look: "cream", motion: "device", listed: true, messages: false };

const problems: Record<string, string> = {
  name: "Use at most 32 characters, with no line breaks.",
  pronouns: "Use at most 20 characters, such as they/them.",
  look: "Choose cream or ink.",
  motion: "Choose one.",
  listed: "Choose on or off.",
  messages: "Choose on or off.",
  signin: "Your sign-in has ended. Sign in again, then save.",
  busy: "That was too many tries in a short time. Wait a minute.",
  failed: "We couldn’t save that. Try again.",
};

const apply = (look: Prefs["look"], motion: Prefs["motion"]) => {
  const root = document.documentElement;
  root.classList.toggle("ink", look === "ink");
  root.classList.toggle("reduce-motion", motion === "less");
};

/** A name and a sentence on the left, the control on the right. */
function Line({ title, hint, children }: { title: string; hint: string; children: React.ReactNode }) {
  return (
    <div className="grid gap-x-16 gap-y-3 border-t py-6 md:grid-cols-2">
      <div>
        <p className="font-bold">{title}</p>
        <p className="max-w-[40ch] text-base text-muted-foreground">{hint}</p>
      </div>
      <div className="min-w-0">{children}</div>
    </div>
  );
}

function Choice<T extends string>({ name, value, options, onChange }: { name: string; value: T; options: { value: T; label: string; text: string }[]; onChange: (value: T) => void }) {
  return (
    <div role="radiogroup" aria-label={name} className="grid gap-3">
      {options.map((option) => (
        <label key={option.value} className="relative flex min-h-11 cursor-pointer items-start gap-4">
          <input type="radio" name={name} checked={value === option.value} onChange={() => onChange(option.value)} className={cover} />
          <span aria-hidden className={`mt-0.5 grid size-7 shrink-0 place-items-center rounded-full border-2 border-foreground ${ring}`}>{value === option.value && <span className="size-3 rounded-full bg-foreground" />}</span>
          <span><span className="block font-bold">{option.label}</span><span className="block text-base text-muted-foreground">{option.text}</span></span>
        </label>
      ))}
    </div>
  );
}

/** Profile, appearance and privacy for the signed-in person. The Discord account itself is not changed here. */
export function SettingsPage() {
  const me = useMe();
  const known = me.picture !== undefined;
  const field = useId();
  const [saved, setSaved] = useState<Prefs>();
  const [draft, setDraft] = useState<Prefs>(empty);
  const [problem, setProblem] = useState<string>();
  const [saving, setSaving] = useState(false);
  const wasDirty = useRef(false);
  const dirty = !!saved && JSON.stringify(draft) !== JSON.stringify(saved);

  useEffect(() => {
    if (!me.picture) return;
    const stop = new AbortController();
    fetch("/settings/me", { signal: AbortSignal.any([stop.signal, AbortSignal.timeout(8000)]) })
      .then((res) => (res.ok ? res.json() as Promise<Prefs & { name: string | null }> : Promise.reject()))
      .then((body) => {
        if (!body.name) return;
        const next = { display: body.display, pronouns: body.pronouns, look: body.look, motion: body.motion, listed: body.listed, messages: body.messages };
        setSaved(next);
        setDraft(next);
      })
      .catch(() => stop.signal.aborted || setProblem("failed"));
    return () => stop.abort();
  }, [me.picture]);

  useEffect(() => {
    if (!saved) return;
    apply(draft.look, draft.motion);
    return () => apply(saved.look, saved.motion);
  }, [draft.look, draft.motion, saved]);

  // The bar comes up over the field that was just changed, so bring that field back into view.
  useEffect(() => {
    if (dirty && !wasDirty.current && document.activeElement instanceof HTMLElement) document.activeElement.scrollIntoView({ block: "center" });
    wasDirty.current = dirty;
  }, [dirty]);

  if (!known) {
    return (
      <div aria-busy="true" className="page sections">
        <Opening title={["Your", "settings"]} icon="style" text={<p>Your name on this website, how it looks, and who can see you.</p>} />
      </div>
    );
  }

  if (!me.picture) {
    return (
      <div className="page sections">
        <Opening
          title={["Your", "settings"]}
          icon="style"
          text={<p>Sign in with Discord to choose the name this website uses, how it looks, and whether you appear on the About page.</p>}
          actions={<><a href="/login?to=/settings" className={buttonVariants({ size: "lg" })}><Icon name="discord" />Continue with Discord</a><SignInNote /></>}
        />
      </div>
    );
  }

  if (!saved) {
    return (
      <div aria-busy={!problem} className="page sections">
        <Opening title={["Your", "settings"]} icon={problem ? "error" : "style"} text={<p>{problem ? problems[problem] : "Your name on this website, how it looks, and who can see you."}</p>} actions={problem ? <Button size="lg" onClick={() => location.reload()}>Try again</Button> : undefined} />
      </div>
    );
  }

  const changes = saved ? (Object.keys(draft) as (keyof Prefs)[]).filter((key) => draft[key] !== saved[key]).length : 0;
  const set = (part: Partial<Prefs>) => setDraft({ ...draft, ...part });
  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!dirty) return;
    setSaving(true);
    setProblem(undefined);
    const error = await fetch("/settings/me", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(draft) })
      .then(async (res) => (res.ok ? undefined : ((await res.json()) as { error: string }).error)).catch(() => "failed");
    setSaving(false);
    if (error) return setProblem(Object.hasOwn(problems, error) ? error : "failed");
    setSaved(draft);
    noteMe({ shown: draft.display || me.name || undefined, look: draft.look, motion: draft.motion });
  };

  return (
    <>
    <form id="settings" onSubmit={save} className={`page sections ${dirty ? "pb-44" : ""}`}>
      <Opening
        title={["Your", "settings"]}
        figure={(
          <div className="relative aspect-square w-40 justify-self-center overflow-hidden rounded-full bg-card md:w-4/5">
            {/* eslint-disable-next-line @next/next/no-img-element -- the Worker serves it, so next/image can't optimise it. */}
            <img src={me.picture} alt="" className="size-full object-cover" />
          </div>
        )}
        text={<p>Your Discord username is <b className="font-bold">{me.name}</b>. Your password, picture and sign-in stay on Discord. These settings are only for this website.</p>}
      />
      <section>
        <h2 className="reveal text-section">Profile</h2>
        <div className="mt-6 md:mt-8">
          <Line title="Display name" hint="How this website says your name. Leave it empty to use your Discord username.">
            <input id={`${field}-name`} aria-label="Display name" maxLength={32} value={draft.display} onChange={(e) => set({ display: e.target.value })} className={`${box} min-h-14 rounded-full px-6`} />
          </Line>
          <Line title="Pronouns" hint="Shown next to your name on the About page, when you are listed there. Such as they/them.">
            <input id={`${field}-pronouns`} aria-label="Pronouns" maxLength={20} value={draft.pronouns} onChange={(e) => set({ pronouns: e.target.value })} className={`${box} min-h-14 rounded-full px-6`} />
          </Line>
        </div>
      </section>
      <section>
        <h2 className="reveal text-section">Appearance</h2>
        <div className="mt-6 md:mt-8">
          <Line title="Look" hint="Cream is the usual look of the site. Ink is the same shapes in dark.">
            <Choice name="Look" value={draft.look} onChange={(look) => set({ look })} options={[{ value: "cream", label: "Cream", text: "Warm paper, the way the site is made." }, { value: "ink", label: "Ink", text: "Dark, for a dim room." }]} />
          </Line>
          <Line title="Motion" hint="The site already stays still when your device asks it to.">
            <Choice name="Motion" value={draft.motion} onChange={(motion) => set({ motion })} options={[{ value: "device", label: "Follow this device", text: "Move, unless the device asked for less." }, { value: "less", label: "Less motion", text: "Keep the pages still." }]} />
          </Line>
        </div>
      </section>
      <section>
        <h2 className="reveal text-section">Privacy</h2>
        <div className="mt-6 border-b md:mt-8">
          <Line title="About page" hint="Staff are listed there with a name and picture. Switch this off to leave yourself out. It can take a few minutes.">
            <label className="relative inline-flex min-h-11 cursor-pointer items-center gap-3">
              <input type="checkbox" role="switch" checked={draft.listed} onChange={(e) => set({ listed: e.target.checked })} className={cover} />
              <span aria-hidden className={`flex h-8 w-14 items-center rounded-full border-2 border-foreground px-1 transition-colors duration-200 peer-checked:bg-foreground *:size-5 *:rounded-full *:bg-foreground *:transition-[translate] *:duration-200 *:ease-glide peer-checked:*:translate-x-6 peer-checked:*:bg-background ${ring}`}><span /></span>
              <span>{draft.listed ? "Shown" : "Hidden"}</span>
            </label>
          </Line>
          <Line title="Messages" hint="Off unless you switch it on. Anyone signed in can then open a chat with you. You read and answer it here and in the staff dashboard. It is not sent to Discord.">
            <label className="relative inline-flex min-h-11 cursor-pointer items-center gap-3">
              <input type="checkbox" role="switch" checked={draft.messages} onChange={(e) => set({ messages: e.target.checked })} className={cover} />
              <span aria-hidden className={`flex h-8 w-14 items-center rounded-full border-2 border-foreground px-1 transition-colors duration-200 peer-checked:bg-foreground *:size-5 *:rounded-full *:bg-foreground *:transition-[translate] *:duration-200 *:ease-glide peer-checked:*:translate-x-6 peer-checked:*:bg-background ${ring}`}><span /></span>
              <span>{draft.messages ? "Open" : "Closed"}</span>
            </label>
            <p className="mt-3"><Link href="/chat" className="text-link">Your chats</Link></p>
          </Line>
          <div className="grid gap-x-16 gap-y-3 border-t py-6 md:grid-cols-2">
            <div>
              <p className="font-bold">Your data</p>
              <p className="max-w-[40ch] text-base text-muted-foreground">Ask for a copy of what we store, or have it deleted. That includes these settings and your chats.</p>
            </div>
            <p><Link href="/privacy#your-data" className="text-link">Privacy policy</Link></p>
          </div>
        </div>
      </section>
      <p role="alert" className="font-bold empty:hidden">{problem && (problems[problem] ?? problems.failed)}</p>
    </form>
    <SaveBar form="settings" count={changes} saving={saving} onUndo={() => { setDraft(saved); setProblem(undefined); }} />
    </>
  );
}
