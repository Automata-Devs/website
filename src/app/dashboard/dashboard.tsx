"use client";

import { Accordion } from "@base-ui/react/accordion";
import { useEffect, useState, useSyncExternalStore } from "react";
import { problems } from "@/app/staff/staff-status";
import { Icon } from "@/components/icon";
import { SiteLink } from "@/components/live";
import { Star } from "@/components/logo";
import { Opening } from "@/components/opening";
import { SignInNote } from "@/components/privacy-note";
import { Button, buttonVariants } from "@/components/ui/button";
import { all, panels, type AnyFeature, type Area, type Dashboard as Data } from "@/lib/dashboard";
import type { Values } from "@/lib/website";
import { channelsOf, Select, Setting } from "./setting";

const views: Record<"overview" | Area, string> = { overview: "Overview", website: "Website", bot: "Bot", server: "Server", access: "Access" };
type View = keyof typeof views;

const SignIn = ({ children }: { children: React.ReactNode }) => <a href="/login?to=dashboard" className={buttonVariants({ size: "lg" })}><Icon name="discord" />{children}</a>;
const SwitchAccount = () => <a href="/logout?to=dashboard" className={buttonVariants({ size: "lg", variant: "outline" })}>Use another account</a>;

/** What worker/dashboard.js answers when a change isn't saved. Other answers are sentences already. */
const refusals: Record<string, React.ReactNode> = {
  signin: <>Your sign-in has ended. <a href="/login?to=dashboard" className="underline underline-offset-4">Sign in again</a>, then make the change once more.</>,
  access: "Your roles don’t allow this anymore. Nothing was saved.",
  join: "You’re not in our Discord server anymore. Nothing was saved.",
  failed: "We couldn’t confirm that this was saved. Reload the page to see how it is now.",
};

type Send = (feature: string, values: Values) => Promise<React.ReactNode>;
type Note = { ok: boolean; text: React.ReactNode };

/** Sends a change to worker/dashboard.js. The error is what the person reads. */
const post = <T,>(path: string, body: unknown): Promise<T | { error: React.ReactNode }> => fetch(path, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) })
  .then((res) => res.json() as Promise<T | { error: string }>)
  .catch(() => ({ error: "failed" }))
  .then((answer) => (Object(answer).error ? { error: refusals[(answer as { error: string }).error] ?? (answer as { error: string }).error } : answer));

const Status = ({ note }: { note?: Note }) => (
  <p role="status" className="flex items-center gap-2 font-bold empty:hidden">{note && <><Icon name={note.ok ? "check" : "error"} /><span>{note.text}</span></>}</p>
);

/** Puts the message of a feature in a channel, such as the button that opens a ticket. */
function PostPanel({ feature, server, dirty }: { feature: AnyFeature; server: Data["server"]; dirty: boolean }) {
  const [channel, setChannel] = useState("");
  const [posting, setPosting] = useState(false);
  const [note, setNote] = useState<Note>();
  const id = `${feature.id}-post`;
  const send = async () => {
    setPosting(true);
    setNote(undefined);
    const answer = await post<{ ok: true }>("/dashboard/post", { feature: feature.id, channel });
    setNote("error" in answer ? { ok: false, text: answer.error } : { ok: true, text: "Posted." });
    setPosting(false);
  };
  return (
    <div className="mt-6 grid gap-x-16 gap-y-3 border-t pt-6 md:grid-cols-2">
      <div>
        <label htmlFor={id} className="block font-bold">Post it in a channel</label>
        <p id={`${id}-hint`} className="max-w-[40ch] text-base text-muted-foreground">{dirty ? "Save your changes first." : "Members use this feature from that message."}</p>
      </div>
      <div className="grid justify-items-start gap-3">
        <div className="w-full"><Select id={id} aria-describedby={`${id}-hint`} value={channel} options={channelsOf(server)} onChange={setChannel}><option value="" disabled>Choose a channel</option></Select></div>
        <Button variant="outline" disabled={!channel || dirty || posting} onClick={send}>{posting ? "Posting…" : "Post message"}</Button>
        <Status note={note} />
      </div>
    </div>
  );
}

/** One feature: a row that opens to its settings. */
function FeatureItem({ feature, data, draft, onDraft, send }: { feature: AnyFeature; data: Data; draft: Values; onDraft: (draft: Values) => void; send: Send }) {
  const [saving, setSaving] = useState(false);
  const [note, setNote] = useState<Note>();
  const saved = data.values[feature.id];
  const dirty = Object.keys(draft).length > 0;

  const change = (id: string, value: Values[string]) => {
    setNote(undefined);
    const next = { ...draft, [id]: value };
    if (JSON.stringify(value) === JSON.stringify(saved[id])) delete next[id];
    onDraft(next);
  };
  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setNote(undefined);
    const problem = await send(feature.id, draft);
    setNote(problem ? { ok: false, text: problem } : { ok: true, text: "Saved." });
    setSaving(false);
  };

  return (
    <Accordion.Item value={feature.id} className="border-t-2 border-foreground">
      <Accordion.Header>
        <Accordion.Trigger className="group flex w-full cursor-pointer items-center gap-4 py-5 text-left md:gap-6">
          <Icon name={feature.icon} className="size-8" />
          <span className="min-w-0 flex-1">
            <span className="block text-item">{feature.name}</span>
            <span className="block text-body font-normal tracking-normal">{feature.about}</span>
          </span>
          <span className="shrink-0 text-base font-normal tracking-normal">{dirty ? "Not saved" : "on" in saved && (saved.on ? "On" : "Off")}</span>
          <Star className="size-7 shrink-0 transition-[rotate,scale] duration-350 ease-glide group-aria-expanded:scale-140 group-aria-expanded:rotate-90" />
        </Accordion.Trigger>
      </Accordion.Header>
      <Accordion.Panel className="h-(--accordion-panel-height) overflow-hidden transition-[height] duration-350 ease-glide data-ending-style:h-0 data-starting-style:h-0">
        {/* Room for the outlines, which the closing panel would cut off. */}
        <form onSubmit={save} className="px-2 pb-8 md:pl-14">
          {feature.fields.map((field) => (
            <Setting key={field.id} field={field} id={`${feature.id}-${field.id}`} value={field.id in draft ? draft[field.id] : saved[field.id]} server={data.server} onChange={(value) => change(field.id, value)} />
          ))}
          <div className="flex flex-wrap items-center gap-x-6 gap-y-3 border-t pt-6">
            <Button type="submit" disabled={!dirty || saving}>{saving ? "Saving…" : "Save changes"}</Button>
            {dirty && !saving && <button type="button" onClick={() => { onDraft({}); setNote(undefined); }} className="text-link cursor-pointer">Undo changes</button>}
            <Status note={note} />
          </div>
          {panels.includes(feature.id) && <PostPanel feature={feature} server={data.server} dirty={dirty} />}
        </form>
      </Accordion.Panel>
    </Accordion.Item>
  );
}

const when = (at: string) => new Date(`${at.replace(" ", "T")}Z`).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

const Overview = ({ data: { server, open, log } }: { data: Data }) => (
  <>
    <dl className="grid grid-cols-3 items-start gap-4 border-y-2 border-foreground py-8">
      {[["Members", server.members], ["Online now", server.online], ["Open applications", open]].map(([label, number]) => (
        <div key={label} className="flex flex-col-reverse justify-end">
          <dt>{label}</dt>
          <dd className="text-name font-bold">{number.toLocaleString("en")}</dd>
        </div>
      ))}
    </dl>
    <section>
      <h2 className="text-section">Latest changes</h2>
      {log.length ? (
        <ul className="mt-6 border-b">
          {log.map(({ at, name, feature, fields }, i) => {
            const about = all.find(({ id }) => id === feature);
            return (
              <li key={i} className="grid gap-x-16 gap-y-1 border-t py-4 md:grid-cols-2">
                <p><b className="font-bold">{name}</b> changed <b className="font-bold">{about?.name ?? feature}</b><span className="block text-base text-muted-foreground">{when(at)}</span></p>
                <p>{fields.map((id) => about?.fields.find((f) => f.id === id)?.label ?? id).join(", ")}</p>
              </li>
            );
          })}
        </ul>
      ) : <p className="mt-4">Nothing has been changed here in the last 90 days.</p>}
    </section>
  </>
);

const onHash = (listener: () => void) => {
  addEventListener("hashchange", listener);
  return () => removeEventListener("hashchange", listener);
};

function Panel({ data, setData }: { data: Data; setData: (change: (data: Data) => Data) => void }) {
  const [drafts, setDrafts] = useState<Record<string, Values>>({});
  const hash = useSyncExternalStore(onHash, () => location.hash.slice(1), () => "");
  const shown: View[] = ["overview", ...data.areas];
  const view = shown.find((v) => v === hash) ?? "overview";
  const dirty = Object.values(drafts).some((draft) => Object.keys(draft).length);

  useEffect(() => {
    if (!dirty) return;
    const ask = (e: BeforeUnloadEvent) => e.preventDefault();
    addEventListener("beforeunload", ask);
    return () => removeEventListener("beforeunload", ask);
  }, [dirty]);

  const send: Send = async (feature, values) => {
    const answer = await post<{ values: Values }>("/dashboard/settings", { feature, values });
    if ("error" in answer) return answer.error;
    // What someone typed while this was being saved stays a draft.
    setDrafts((drafts) => ({ ...drafts, [feature]: Object.fromEntries(Object.entries(drafts[feature] ?? {}).filter(([id, value]) => value !== values[id])) }));
    const about = all.find(({ id }) => id === feature)!;
    const at = new Date().toISOString().slice(0, 19).replace("T", " ");
    setData((data) => ({ ...data, values: { ...data.values, [feature]: answer.values }, log: [{ at, name: data.user.name, area: about.area, feature, fields: Object.keys(values) }, ...data.log] }));
  };

  return (
    <div className="page grid grid-cols-1 gap-10 pt-6 pb-(--section) md:pt-10">
      <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-2">
        <h1 className="text-name">Dashboard</h1>
        <p className="flex flex-wrap items-center gap-x-6">Signed in as {data.user.name}. <a href="/logout?to=dashboard" className="text-link">Sign out</a></p>
      </div>
      <nav aria-label="Dashboard" className="flex flex-wrap gap-2">
        {shown.map((v) => (
          <a key={v} href={`#${v}`} aria-current={v === view ? "page" : undefined} className={buttonVariants({ variant: v === view ? "default" : "outline" })}>{views[v]}</a>
        ))}
      </nav>
      {view === "overview" ? <Overview data={data} /> : (
        <section key={view}>
          <h2 className="sr-only">{views[view]}</h2>
          {view === "server" && data.serverError && <p className="prose mb-6 flex items-start gap-2 font-bold"><Icon name="error" /><span>{data.serverError}</span></p>}
          <Accordion.Root multiple defaultValue={view === "access" ? ["access"] : []} className="border-b-2 border-foreground">
            {all.filter(({ area, id }) => area === view && data.values[id]).map((feature) => (
              <FeatureItem key={feature.id} feature={feature} data={data} draft={drafts[feature.id] ?? {}} onDraft={(draft) => setDrafts((drafts) => ({ ...drafts, [feature.id]: draft }))} send={send} />
            ))}
          </Accordion.Root>
        </section>
      )}
    </div>
  );
}

/** The staff dashboard. Who gets in is decided by worker/dashboard.js, which sends no settings to anyone else. */
export function Dashboard() {
  const [state, setState] = useState<{ data?: Data; error?: string; name?: string | null }>();

  useEffect(() => {
    const stop = new AbortController();
    fetch("/dashboard/settings", { signal: AbortSignal.any([stop.signal, AbortSignal.timeout(20000)]) })
      .then(async (res) => (res.ok ? { data: (await res.json()) as Data } : ((await res.json()) as { error: string; name?: string | null })))
      .catch(() => ({ error: "failed" }))
      .then((answer) => stop.signal.aborted || setState(answer));
    return () => stop.abort();
  }, []);

  if (state?.data) return <Panel data={state.data} setData={(change) => setState((now) => now?.data && { data: change(now.data) })} />;

  const problem = state?.error === "signin" ? new URLSearchParams(location.search).get("problem") : null;
  return (
    <div aria-busy={!state} className="page sections">
      {!state ? <Opening title={["Staff", "dashboard"]} icon="shield" text={<p>One moment.</p>} />
        : state.error === "join" || problem === "join" ? (
          <Opening title={["Join the", "server", "first"]} icon="discord" text={<p>The dashboard is for staff of the Automata Devs server, and this account isn’t in it.</p>}
            actions={<><SiteLink to="discord" className={buttonVariants({ size: "lg" })}><Icon name="discord" />Join the server</SiteLink><SwitchAccount /></>} />
        ) : state.error === "access" ? (
          <Opening title={["Staff", "only"]} icon="lock" text={<p>You’re signed in as {state.name}, but your roles don’t open the dashboard. If they should, ask an administrator.</p>} actions={<SwitchAccount />} />
        ) : state.error === "signin" ? (
          <Opening title={["Staff", "dashboard"]} icon="shield" text={<p>{problem && Object.hasOwn(problems, problem) ? problems[problem] : "Change the website, the bot and the Discord server in one place. Your roles in the server decide what you can open."}</p>}
            actions={<><SignIn>Continue with Discord</SignIn><SignInNote /></>} />
        ) : <Opening title={["That", "didn’t", "work"]} icon="error" text={<p>Discord or our own server didn’t answer. Wait a moment and try again.</p>} actions={<Button size="lg" onClick={() => location.reload()}>Try again</Button>} />}
    </div>
  );
}
