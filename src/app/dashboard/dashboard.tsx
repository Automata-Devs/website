"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { problems } from "@/app/staff/staff-status";
import { Icon } from "@/components/icon";
import { SiteLink } from "@/components/live";
import { useShown } from "@/components/loading";
import { Logo } from "@/components/logo";
import { Opening } from "@/components/opening";
import { SignInNote } from "@/components/privacy-note";
import { SaveBar } from "@/components/save-bar";
import { TalkRoom } from "@/components/talks";
import { Button, buttonVariants } from "@/components/ui/button";
import { Bone, Problem, Skeleton } from "@/components/ui/states";
import { toast, Toaster } from "@/components/ui/toast";
import { all, places, settingId, type Dashboard as Data } from "@/lib/dashboard";
import { follow } from "@/lib/follow";
import { useMe } from "@/lib/live";
import type { Values } from "@/lib/website";
import { AnalyticsPage } from "./analytics";
import { AppealsPage } from "./appeals";
import { ApplicationsPage } from "./applications";
import { post, shut, trouble } from "./ask";
import { AuditPage } from "./audit";
import { ChatPage } from "./chat";
import { LeavePage } from "./leave";
import { MembersPage } from "./members";
import { blank, MessagesPage } from "./messages";
import { MyLeavePage } from "./my-leave";
import { Overview } from "./overview";
import { inSettings, SettingsPage } from "./settings";
import { Shell } from "./shell";
import { SupportDesk } from "./support";
import { settings, views, type View } from "./views";

const Name = () => <p className="flex min-h-11 items-center gap-3 font-bold"><Logo className="w-12" />Staff dashboard</p>;

/** What people see who aren't in: no sections, only the way back. */
const Door = ({ children }: { children: React.ReactNode }) => (
  <div className="flex min-h-svh flex-col">
    <header className="ink">
      <div className="page flex h-18 items-center justify-between gap-4">
        <Name />
        <Link href="/" className={buttonVariants()}><Icon name="home" /><span className="sm:hidden">Website</span><span className="max-sm:hidden">Back to the website</span></Link>
      </div>
    </header>
    <main className="page sections">{children}</main>
  </div>
);

// Signing in forgets the #section. The Worker sends /leave to that one.
const SignIn = ({ children }: { children: React.ReactNode }) => <a href={`/login?to=${location.hash === "#my-leave" ? "/leave" : "dashboard"}`} className={buttonVariants({ size: "lg" })}><Icon name="discord" />{children}</a>;
const SwitchAccount = () => <a href="/logout?to=dashboard" className={buttonVariants({ size: "lg", variant: "outline" })}>Use another account</a>;

const onHash = (listener: () => void) => {
  addEventListener("hashchange", listener);
  return () => removeEventListener("hashchange", listener);
};

function Panel({ data, setData, onShut }: { data: Data; setData: (change: (data: Data) => Data) => void; onShut: (answer: { error: string }) => void }) {
  const [drafts, setDrafts] = useState<Record<string, Values>>({});
  const [message, setMessage] = useState(blank);
  const hash = useSyncExternalStore(onHash, () => location.hash.slice(1), () => "");
  const shown: View[] = [
    "overview", ...places.filter((v) => data.areas.includes(v)), "talks", ...(data.staff ? ["my-leave" as const] : []),
    ...(data.areas.some((a) => settings.includes(a)) ? ["settings" as const] : []),
  ];
  // #chat=<application> is the chat with an applicant. #with=<user> is a chat from the website.
  const chat = hash.startsWith("chat=") && shown.includes("applications") ? decodeURIComponent(hash.slice(5)) : null;
  const withId = /^with=\d{17,20}$/.test(hash) ? hash.slice(5) : null;
  const helpId = /^help=\d+$/.test(hash) ? Number(hash.slice(5)) : null;
  // #applications=<id> opens one application beside the list. The same goes for leave, appeals and members.
  const [, place, item] = /^(applications|leave|appeals|members)=(.+)$/.exec(hash) ?? [];
  const me = useMe();
  const remembered = typeof localStorage === "undefined" ? "" : localStorage.getItem("dashboard-view") ?? "";
  const start = me.start === "last" ? remembered : me.start ?? "";
  // A search result can point at one setting, such as #welcome. #applications stays the list of people.
  const wanted = settingId(hash);
  const setting = wanted ? all.find((feature) => feature.id === wanted && data.areas.includes(feature.area) && data.values[feature.id]) : undefined;
  const parts = settings.filter((v) => data.areas.includes(v));
  // A link to one part of the settings, such as #bot.
  const named = parts.find((v) => v === hash);
  const view: View = chat ? "applications" : withId ? "talks" : helpId && shown.includes("support") ? "support" : setting || named ? "settings" : shown.find((v) => v === (place ?? hash)) ?? shown.find((v) => v === start) ?? shown[0];
  const part = setting?.area ?? named ?? parts[0];
  useEffect(() => { if (me.start === "last" && !chat && !withId) localStorage.setItem("dashboard-view", view); }, [me.start, chat, withId, view]);
  useEffect(() => { document.title = `${views[view].label} | Staff dashboard`; }, [view]);
  const [saving, setSaving] = useState(false);
  const [lost, setLost] = useState<React.ReactNode>();
  const [retry, setRetry] = useState(0);
  const changed = all.filter(({ id }) => Object.keys(drafts[id] ?? {}).length);
  const unposted = !!(message.title || message.text || message.link || message.picture);

  useEffect(() => { scrollTo(0, 0); }, [view]);
  // Not while something is saved, so an older answer can't undo what was just saved. Drafts are apart and stay.
  const loaded = useRef(true);
  useEffect(() => {
    if (saving) return;
    // The first answer was there before this.
    const first = !loaded.current;
    loaded.current = false;
    return follow<Data>("/dashboard/settings", "counts", (answer, missed) => {
      if (!("error" in answer)) {
        setLost(undefined);
        // Without an answer from Discord its settings are missing, so the ones from before stay.
        return setData((now) => (answer.serverError && !now.serverError ? { ...answer, values: { ...now.values, ...answer.values }, serverError: undefined } : answer));
      }
      if (shut(answer.error)) return onShut(answer);
      if (missed > 1 || answer.error === "signin") setLost(trouble(answer.error));
    }, first);
  }, [saving, setData, onShut, retry]);
  useEffect(() => {
    if (!unposted) return;
    const ask = (e: BeforeUnloadEvent) => e.preventDefault();
    addEventListener("beforeunload", ask);
    return () => removeEventListener("beforeunload", ask);
  }, [unposted]);

  const send = async (feature: string, values: Values) => {
    const answer = await post<{ values: Values }>("/dashboard/settings", { feature, values });
    if ("error" in answer) return answer.error;
    // What someone typed while this was being saved stays a draft.
    setDrafts((drafts) => ({ ...drafts, [feature]: Object.fromEntries(Object.entries(drafts[feature] ?? {}).filter(([id, value]) => value !== values[id])) }));
    setData((data) => ({ ...data, values: { ...data.values, [feature]: answer.values } }));
  };
  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!changed.length || saving) return;
    setSaving(true);
    const saved: string[] = [];
    const problems: [name: string, problem: React.ReactNode][] = [];
    for (const { id, name } of changed) {
      const problem = await send(id, drafts[id]);
      if (problem) problems.push([name, problem]);
      else saved.push(name);
    }
    setSaving(false);
    if (saved.length) toast.ok("Saved", { description: saved.join(", ") });
    for (const [name, problem] of problems) toast.error(problem, { title: name });
  };

  const opened = !!(item || setting);
  return (
    <Shell data={data} shown={shown} view={view}>
      <div className={`page grid grid-cols-1 gap-6 pt-6 md:gap-8 side:pt-8 ${changed.length ? "pb-48" : "pb-28 side:pb-16"}`}>
        {lost && <Problem compact title="The dashboard can’t refresh right now" text={lost} onRetry={() => { setLost(undefined); setRetry((n) => n + 1); }} />}
        {chat ? <ChatPage key={chat} id={chat} /> : <>
        {/* On a small screen what is open has the page for itself. */}
        <div className={opened ? "max-side:sr-only" : ""}>
          <h1 className="text-section wrap-anywhere">{view === "overview" ? `Hello, ${data.user.name}` : views[view].label}</h1>
          <p className="prose mt-1 max-w-[46rem] text-muted-foreground">{views[view].about}</p>
        </div>
        {view === "overview" ? <Overview data={data} shown={shown} />
        : view === "applications" ? <ApplicationsPage server={data.server} open={item} />
        : view === "talks" ? <TalkRoom active={withId} href={(id) => (id ? `#with=${id}` : "#talks")} />
        : view === "my-leave" ? <MyLeavePage />
        : view === "leave" ? <LeavePage open={item} />
        : view === "appeals" ? <AppealsPage open={item} />
        : view === "members" ? <MembersPage server={data.server} open={item} />
        : view === "messages" ? <MessagesPage draft={message} setDraft={setMessage} />
        : view === "support" ? <SupportDesk active={helpId} href={(id) => (id ? `#help=${id}` : "#support")} />
        : view === "analytics" ? <AnalyticsPage />
        : view === "audit" ? <AuditPage server={data.server} partOf={(area) => views[area].label} />
        : <SettingsPage data={data} part={part} feature={setting} drafts={drafts} onDraft={(feature, draft) => setDrafts((drafts) => ({ ...drafts, [feature]: draft }))} onSubmit={save} />}
        </>}
      </div>
      <SaveBar form="settings-form" count={changed.reduce((n, { id }) => n + Object.keys(drafts[id]).length, 0)} saving={saving} keeps={inSettings} className="max-side:bottom-16 side:left-68" onUndo={() => setDrafts({})} />
      <Toaster />
    </Shell>
  );
}

/** What the first screen of the dashboard shows while its data comes in. */
const DashboardLoading = ({ show }: { show: boolean }) => (
  <div aria-busy="true" className="page pt-6 side:pt-8">
    <Skeleton show={show} label="Loading the dashboard…" className="grid gap-8">
      <div className="grid gap-3">
        <Bone className="h-9 w-2/3 max-w-sm" />
        <Bone className="h-5 w-1/2 max-w-md" />
      </div>
      <div className="mt-8 grid gap-4 md:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <Bone className="h-72 rounded-panel" />
        <Bone className="h-72 rounded-panel" />
      </div>
    </Skeleton>
  </div>
);

/** The staff dashboard. Who gets in is decided by worker/dashboard.js, which sends no settings to anyone else. */
export function Dashboard() {
  const [state, setState] = useState<{ data?: Data; error?: string; name?: string | null }>();
  const setData = useCallback((change: (data: Data) => Data) => setState((now) => now?.data && { data: change(now.data) }), []);
  const shown = useShown(!state);

  useEffect(() => {
    const stop = new AbortController();
    fetch("/dashboard/settings", { signal: AbortSignal.any([stop.signal, AbortSignal.timeout(20000)]) })
      .then(async (res) => (res.ok ? { data: (await res.json()) as Data } : ((await res.json()) as { error: string; name?: string | null })))
      .catch(() => ({ error: "failed" }))
      .then((answer) => stop.signal.aborted || setState(answer));
    return () => stop.abort();
  }, []);

  if (state?.data) return <Panel data={state.data} setData={setData} onShut={setState} />;

  if (!state) return <Shell><DashboardLoading show={shown} /></Shell>;

  const problem = state.error === "signin" ? new URLSearchParams(location.search).get("problem") : null;
  return (
    <Door>
      {state.error === "join" || problem === "join" ? (
          <Opening title={["Join the", "server", "first"]} icon="discord" text={<p>The dashboard is for staff of the Automata Devs server, and this account isn’t in it.</p>}
            actions={<><SiteLink to="discord" className={buttonVariants({ size: "lg" })}><Icon name="discord" />Join the server</SiteLink><SwitchAccount /></>} />
        ) : state.error === "access" ? (
          <Opening title={["Staff", "only"]} icon="lock" text={<p>You’re signed in as {state.name}, but your roles don’t open the dashboard. If they should, ask an administrator.</p>} actions={<SwitchAccount />} />
        ) : state.error === "signin" ? (
          <Opening title={["Staff", "dashboard"]} icon="shield" text={<p>{problem && Object.hasOwn(problems, problem) ? problems[problem] : "Ask for leave, and change the website, the bot and the Discord server. Your roles in the server decide what you can open."}</p>}
            actions={<><SignIn>Continue with Discord</SignIn><SignInNote /></>} />
        ) : <Opening title={["That", "didn’t", "work"]} icon="error" text={<p>Discord or our own server didn’t answer. Wait a moment and try again.</p>} actions={<Button size="lg" onClick={() => location.reload()}>Try again</Button>} />}
    </Door>
  );
}
