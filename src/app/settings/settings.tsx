"use client";

import { Tabs } from "@base-ui/react/tabs";
import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import { Icon } from "@/components/icon";
import { Opening } from "@/components/opening";
import { SignInNote } from "@/components/privacy-note";
import { SaveBar } from "@/components/save-bar";
import { Button, buttonVariants, choiceVariants } from "@/components/ui/button";
import { box, cover, ring } from "@/components/ui/field";
import { setClock } from "@/lib/clock";
import { noteMe, useMe } from "@/lib/live";

type Prefs = {
  display: string; pronouns: string;
  look: "cream" | "ink" | "device"; motion: "device" | "less";
  size: "normal" | "large"; space: "normal" | "compact"; links: "always" | "hover";
  named: boolean; clock: "24" | "12";
  contrast: "normal" | "high"; width: "normal" | "wide";
  start: "overview" | "applications" | "messages" | "last"; confirm: boolean;
  listed: boolean; messages: boolean;
};
const empty: Prefs = { display: "", pronouns: "", look: "cream", motion: "device", size: "normal", space: "normal", links: "always", named: false, clock: "24", contrast: "normal", width: "normal", start: "overview", confirm: true, listed: true, messages: false };
const tabs = ["Profile", "Appearance", "Staff", "Privacy"] as const;

const problems: Record<string, string> = {
  name: "Use at most 32 characters, with no line breaks.",
  pronouns: "Use at most 20 characters, such as they/them.",
  look: "Choose cream, ink, or this device.",
  motion: "Choose one.",
  size: "Choose one.",
  space: "Choose one.",
  links: "Choose one.",
  named: "Choose on or off.",
  clock: "Choose 24 hours or 12 hours.",
  contrast: "Choose one.",
  width: "Choose one.",
  start: "Choose one.",
  confirm: "Choose on or off.",
  listed: "Choose on or off.",
  messages: "Choose on or off.",
  signin: "Your sign-in has ended. Sign in again, then save.",
  busy: "That was too many tries in a short time. Wait a minute.",
  failed: "We couldn’t save that. Try again.",
};

const dark = () => matchMedia("(prefers-color-scheme: dark)").matches;

const apply = (prefs: Prefs) => {
  const root = document.documentElement;
  root.classList.toggle("ink", prefs.look === "ink" || (prefs.look === "device" && dark()));
  root.classList.toggle("reduce-motion", prefs.motion === "less");
  root.classList.toggle("large-text", prefs.size === "large");
  root.classList.toggle("compact", prefs.space === "compact");
  root.classList.toggle("underline-hover", prefs.links === "hover");
  root.classList.toggle("high-contrast", prefs.contrast === "high");
  root.classList.toggle("wide", prefs.width === "wide");
  setClock(prefs.clock);
};

const pick = (body: Prefs): Prefs => ({
  display: body.display, pronouns: body.pronouns, look: body.look, motion: body.motion,
  size: body.size, space: body.space, links: body.links, named: body.named, clock: body.clock,
  contrast: body.contrast, width: body.width, start: body.start, confirm: body.confirm,
  listed: body.listed, messages: body.messages,
});

/** A name and a sentence on the left, the control on the right. */
function Line({ title, hint, children }: { title: string; hint: string; children: React.ReactNode }) {
  return (
    <div className="grid gap-3 border-t py-4 sm:grid-cols-[minmax(0,14rem)_minmax(0,1fr)] sm:items-center sm:gap-8">
      <div>
        <p className="font-bold">{title}</p>
        <p className="text-base text-muted-foreground">{hint}</p>
      </div>
      <div className="min-w-0">{children}</div>
    </div>
  );
}

function Choice<T extends string>({ name, value, options, onChange }: { name: string; value: T; options: { value: T; label: string }[]; onChange: (value: T) => void }) {
  return (
    <div role="radiogroup" aria-label={name} className="flex flex-wrap gap-2">
      {options.map((option) => (
        <label key={option.value} className={`relative ${choiceVariants({ selected: value === option.value })}`}>
          <input type="radio" name={name} checked={value === option.value} onChange={() => onChange(option.value)} className={cover} />
          {option.label}
        </label>
      ))}
    </div>
  );
}

function Switch({ label, on, children, onChange }: { label: string; on: boolean; children: React.ReactNode; onChange: (on: boolean) => void }) {
  return (
    <label className="relative inline-flex min-h-11 cursor-pointer items-center gap-3">
      <input type="checkbox" role="switch" aria-label={label} checked={on} onChange={(e) => onChange(e.target.checked)} className={cover} />
      <span aria-hidden className={`flex h-8 w-14 items-center rounded-full border-2 border-foreground px-1 transition-colors duration-200 peer-checked:bg-foreground *:size-5 *:rounded-full *:bg-foreground *:transition-[translate] *:duration-200 *:ease-glide peer-checked:*:translate-x-6 peer-checked:*:bg-background ${ring}`}><span /></span>
      <span>{children}</span>
    </label>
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
  const [tab, setTab] = useState<(typeof tabs)[number]>("Profile");
  // A search result can point at one tab, such as #appearance.
  useEffect(() => {
    const show = () => {
      const found = tabs.find((name) => name.toLowerCase() === location.hash.slice(1));
      if (found && (found !== "Staff" || me.open)) setTab(found);
    };
    show();
    addEventListener("hashchange", show);
    return () => removeEventListener("hashchange", show);
  }, [me.open]);
  const wasDirty = useRef(false);
  const dirty = !!saved && JSON.stringify(draft) !== JSON.stringify(saved);

  useEffect(() => {
    if (!me.picture) return;
    const stop = new AbortController();
    fetch("/settings/me", { signal: AbortSignal.any([stop.signal, AbortSignal.timeout(8000)]) })
      .then((res) => (res.ok ? res.json() as Promise<Prefs & { name: string | null }> : Promise.reject()))
      .then((body) => {
        if (!body.name) return;
        const next = pick(body);
        setSaved(next);
        setDraft(next);
      })
      .catch(() => stop.signal.aborted || setProblem("failed"));
    return () => stop.abort();
  }, [me.picture]);

  useEffect(() => {
    if (!saved) return;
    apply(draft);
    const media = matchMedia("(prefers-color-scheme: dark)");
    const follow = () => { if (draft.look === "device") apply(draft); };
    media.addEventListener("change", follow);
    return () => media.removeEventListener("change", follow);
  }, [draft.look, draft.motion, draft.size, draft.space, draft.links, draft.clock, draft.contrast, draft.width, draft, saved]);

  useEffect(() => {
    if (!saved) return;
    return () => apply(saved);
  }, [saved]);

  useEffect(() => {
    if (!saved) return;
    noteMe({ shown: draft.display || me.name || undefined, named: draft.named });
  }, [draft.display, draft.named, saved, me.name]);

  useEffect(() => {
    if (!saved) return;
    return () => noteMe({ shown: saved.display || me.name || undefined, named: saved.named });
  }, [saved, me.name]);

  // The bar comes up over the field that was just changed, so bring that field back into view.
  useEffect(() => {
    if (dirty && !wasDirty.current && document.activeElement instanceof HTMLElement) document.activeElement.scrollIntoView({ block: "center" });
    wasDirty.current = dirty;
  }, [dirty]);

  if (!known) {
    return (
      <div aria-busy="true" className="page sections">
        <Opening title={["Your", "settings"]} icon="settings" text={<p>Your name on this website, how it looks, and who can see you.</p>} />
      </div>
    );
  }

  if (!me.picture) {
    return (
      <div className="page sections">
        <Opening
          title={["Your", "settings"]}
          icon="settings"
          text={<p>Sign in with Discord to choose the name this website uses, how it looks, and whether you appear on the About page.</p>}
          actions={<><a href="/login?to=/settings" className={buttonVariants({ size: "lg" })}><Icon name="discord" />Continue with Discord</a><SignInNote /></>}
        />
      </div>
    );
  }

  if (!saved) {
    return (
      <div aria-busy={!problem} className="page sections">
        <Opening title={["Your", "settings"]} icon={problem ? "error" : "settings"} text={<p>{problem ? problems[problem] : "Loading your settings."}</p>} actions={problem ? <Button size="lg" onClick={() => location.reload()}>Try again</Button> : undefined} />
      </div>
    );
  }

  const changes = (Object.keys(draft) as (keyof Prefs)[]).filter((key) => draft[key] !== saved[key]).length;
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
    noteMe({ shown: draft.display || me.name || undefined, look: draft.look, motion: draft.motion, size: draft.size, space: draft.space, links: draft.links, named: draft.named, clock: draft.clock, contrast: draft.contrast, width: draft.width, start: draft.start, confirm: draft.confirm });
  };

  return (
    <>
      <form id="settings" onSubmit={save} className={`page flex flex-col gap-6 py-8 md:py-10 ${dirty ? "pb-44" : ""}`}>
        <div className="flex items-center gap-4">
          {/* eslint-disable-next-line @next/next/no-img-element -- the Worker serves it, so next/image can't optimise it. */}
          <img src={me.picture} alt="" width={64} height={64} className="size-16 shrink-0 rounded-full bg-card object-cover" />
          <div className="min-w-0">
            <h1 className="text-name">Your settings</h1>
            <p className="mt-1 max-w-[48ch] text-base text-muted-foreground">Signed in as <b className="font-bold text-foreground">{me.name}</b>. Discord keeps your password and picture. These stay on this website.</p>
          </div>
        </div>
        <Tabs.Root value={tab} onValueChange={(value) => setTab(value as typeof tab)}>
          <Tabs.List activateOnFocus aria-label="Settings" className="flex flex-wrap gap-2">
            {tabs.filter((name) => name !== "Staff" || me.open).map((name) => (
              <Tabs.Tab key={name} value={name} className={choiceVariants({ selected: tab === name })}>
                {name}
              </Tabs.Tab>
            ))}
          </Tabs.List>
          <Tabs.Panel value="Profile" className="mt-2 outline-none">
            <Line title="Display name" hint="Leave it empty to use your Discord username.">
              <input id={`${field}-name`} aria-label="Display name" maxLength={32} value={draft.display} onChange={(e) => set({ display: e.target.value })} className={`${box} min-h-12 rounded-full px-5`} />
            </Line>
            <Line title="Pronouns" hint="Shown on the About page when you are listed. Such as they/them.">
              <input id={`${field}-pronouns`} aria-label="Pronouns" maxLength={20} value={draft.pronouns} onChange={(e) => set({ pronouns: e.target.value })} className={`${box} min-h-12 rounded-full px-5`} />
            </Line>
          </Tabs.Panel>
          <Tabs.Panel value="Appearance" className="mt-2 outline-none">
            <Line title="Look" hint="Cream is the usual site. Ink is the same shapes in dark.">
              <Choice name="Look" value={draft.look} onChange={(look) => set({ look })} options={[{ value: "cream", label: "Cream" }, { value: "ink", label: "Ink" }, { value: "device", label: "This device" }]} />
            </Line>
            <Line title="Text" hint="Large makes every page a little bigger.">
              <Choice name="Text" value={draft.size} onChange={(size) => set({ size })} options={[{ value: "normal", label: "Normal" }, { value: "large", label: "Large" }]} />
            </Line>
            <Line title="Spacing" hint="Compact pulls the sections closer together.">
              <Choice name="Spacing" value={draft.space} onChange={(space) => set({ space })} options={[{ value: "normal", label: "Normal" }, { value: "compact", label: "Compact" }]} />
            </Line>
            <Line title="Links" hint="Underlined always, or only when you point at them.">
              <Choice name="Links" value={draft.links} onChange={(links) => set({ links })} options={[{ value: "always", label: "Always" }, { value: "hover", label: "On hover" }]} />
            </Line>
            <Line title="Header" hint="Show your name next to your picture.">
              <Switch label="Show name in the header" on={draft.named} onChange={(named) => set({ named })}>{draft.named ? "Shown" : "Hidden"}</Switch>
            </Line>
            <Line title="Clock" hint="Times on the status page, chats and the dashboard.">
              <Choice name="Clock" value={draft.clock} onChange={(clock) => set({ clock })} options={[{ value: "24", label: "24 hours" }, { value: "12", label: "12 hours" }]} />
            </Line>
            <Line title="Motion" hint="The site already stays still when your device asks it to.">
              <Choice name="Motion" value={draft.motion} onChange={(motion) => set({ motion })} options={[{ value: "device", label: "Follow this device" }, { value: "less", label: "Less motion" }]} />
            </Line>
            <Line title="Contrast" hint="High makes the edges stronger and the quieter text darker.">
              <Choice name="Contrast" value={draft.contrast} onChange={(contrast) => set({ contrast })} options={[{ value: "normal", label: "Normal" }, { value: "high", label: "High" }]} />
            </Line>
            <Line title="Width" hint="Wide gives the pages more room on a large screen.">
              <Choice name="Width" value={draft.width} onChange={(width) => set({ width })} options={[{ value: "normal", label: "Normal" }, { value: "wide", label: "Wide" }]} />
            </Line>
          </Tabs.Panel>
          {me.open && <Tabs.Panel value="Staff" className="mt-2 outline-none">
            <Line title="Dashboard" hint="Which part opens when the address does not name one. Last remembers the part you looked at on this device.">
              <Choice name="Dashboard" value={draft.start} onChange={(start) => set({ start })} options={[{ value: "overview", label: "Overview" }, { value: "applications", label: "Applications" }, { value: "messages", label: "Messages" }, { value: "last", label: "Last part" }]} />
            </Line>
            <Line title="Posting" hint="Ask once more before the bot posts in the server.">
              <Switch label="Ask before posting" on={draft.confirm} onChange={(confirm) => set({ confirm })}>{draft.confirm ? "Ask" : "Post straight away"}</Switch>
            </Line>
          </Tabs.Panel>}
          <Tabs.Panel value="Privacy" className="mt-2 border-b outline-none">
            <Line title="About page" hint="Staff are listed with a name and picture. Hidden can take a few minutes.">
              <Switch label="Listed on the About page" on={draft.listed} onChange={(listed) => set({ listed })}>{draft.listed ? "Shown" : "Hidden"}</Switch>
            </Line>
            <Line title="Messages" hint="Off unless you switch it on. Anyone signed in can then chat with you here, not on Discord.">
              <div>
                <Switch label="Messages" on={draft.messages} onChange={(messages) => set({ messages })}>{draft.messages ? "Open" : "Closed"}</Switch>
                <p><Link href="/chat" className="text-link">Your chats</Link></p>
              </div>
            </Line>
            <Line title="Your data" hint="Ask for a copy, or have your settings and chats deleted.">
              <Link href="/privacy#your-data" className="text-link">Privacy policy</Link>
            </Line>
          </Tabs.Panel>
        </Tabs.Root>
        <p role="alert" className="font-bold empty:hidden">{problem && (problems[problem] ?? problems.failed)}</p>
      </form>
      <SaveBar form="settings" count={changes} saving={saving} onUndo={() => { setDraft(saved); setProblem(undefined); }} />
    </>
  );
}
