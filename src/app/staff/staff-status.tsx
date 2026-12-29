"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ApplicationFigure } from "@/components/application-figure";
import { Ending } from "@/components/ending";
import { Icon } from "@/components/icon";
import { useShown } from "@/components/loading";
import { text } from "@/components/legal";
import { SiteLink } from "@/components/live";
import { Opening } from "@/components/opening";
import { RoleGuide } from "@/components/role-guide";
import { Rows, type Row } from "@/components/rows";
import { SignInNote } from "@/components/privacy-note";
import { Button, buttonVariants } from "@/components/ui/button";
import { box } from "@/components/ui/field";
import { Bone, HeroSkeleton, Problem, Skeleton } from "@/components/ui/states";
import type { IconName } from "@/lib/icons";
import { follow } from "@/lib/follow";
import { guide } from "@/lib/roles";
import { useSite } from "@/lib/live";

/** What worker/index.js answers on /staff/me. */
type Me = {
  name: string | null;
  application: { decision: string | null; role: string | null } | null;
};


// worker/index.js sends people here with one of these, or with "join", when it can't open the form.
export const problems: Record<string, string> = {
  cancelled: "The Discord sign-in was cancelled or took too long.",
  signin: "Discord didn’t complete the sign-in. Wait a moment and try again.",
  membership: "Discord couldn’t confirm your membership. Wait a moment and try again.",
  busy: "That was too many tries in a short time. Wait a minute and try again.",
  ours: "Our server didn’t answer. Wait a moment and try again.",
};

/** What worker/index.js answers on /staff/edit. */
type EditInfo = { state: "available" | "requested" | "locked" | "none" | "unavailable"; edits?: number; reason?: string | null; error?: string };

/** The edit button, or the form to ask the team for another edit. */
function EditBox() {
  const [info, setInfo] = useState<EditInfo>();
  const [failed, setFailed] = useState(false);
  const [reason, setReason] = useState("");
  const [sending, setSending] = useState(false);
  const [note, setNote] = useState<{ ok: boolean; text: string }>();
  const [turn, setTurn] = useState(0);
  const loading = !info && !failed;
  const shown = useShown(loading);

  useEffect(() => {
    const stop = new AbortController();
    fetch("/staff/edit", { signal: AbortSignal.any([stop.signal, AbortSignal.timeout(8000)]) })
      .then(async (res) => {
        if (!res.ok && res.status !== 401) throw new Error(`edit ${res.status}`);
        return res.json() as Promise<EditInfo>;
      })
      .then((value) => {
        if (stop.signal.aborted) return;
        if (value.error) {
          if (value.error === "signin") setInfo({ state: "none" });
          else setFailed(true);
          return;
        }
        setInfo(value);
      })
      .catch(() => { if (!stop.signal.aborted) setFailed(true); });
    return () => stop.abort();
  }, [turn]);

  if (failed) {
    return (
      <section className="mt-10 border-t pt-8">
        <h2 className="text-item">Edit your application</h2>
        <Problem
          className="mt-4"
          compact
          title="We couldn’t check whether you can edit"
          text="Our server didn’t answer. Your application is not changed."
          onRetry={() => { setFailed(false); setTurn((n) => n + 1); }}
        />
      </section>
    );
  }
  if (loading || shown) {
    return (
      <section aria-busy="true" className="mt-10 border-t pt-8">
        <Skeleton show={shown} label="Checking whether you can edit your application…">
          <Bone className="h-7 w-56 max-w-full" />
          <Bone className="mt-4 h-5 w-full max-w-[48ch]" />
          <Bone className="mt-2 h-5 w-4/5 max-w-[40ch]" />
          <Bone className="mt-5 h-11 w-44" />
        </Skeleton>
      </section>
    );
  }
  if (!info || info.state === "none" || info.state === "unavailable") return null;

  const request = async () => {
    if (!reason.trim() || sending) return;
    setSending(true);
    setNote(undefined);
    const answer = await fetch("/edit/request", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ reason }) })
      .then(async (res) => (res.json().catch(() => ({ error: "failed" }))) as Promise<{ ok?: true; error?: string }>)
      .catch(() => ({ error: "failed" }));
    setSending(false);
    if (answer.error) {
      const message = answer.error === "asked" || answer.error === "free"
        ? "You can edit your application now, or a reviewer is already looking at your request. Reload the page to see it."
        : answer.error === "reason" ? "Write why you want to edit your application."
        : answer.error === "signin" ? "Your sign-in has ended. Sign in again, then send your request."
        : "That didn’t work. Your reason is still here. Wait a moment and try again.";
      return setNote({ ok: false, text: message });
    }
    setInfo({ state: "requested", reason: reason.trim() });
    setReason("");
    setNote({ ok: true, text: "Request sent. Every application reviewer got a DM from our bot with your reason." });
  };

  return (
    <section className="mt-10 border-t pt-8">
      <h2 className="text-item">Edit your application</h2>
      {info.state === "available" && (
        <div className="mt-4 grid justify-items-start gap-4">
          <p className="prose">{info.edits === 0
            ? "You can edit your application once without asking. After that, edits need a request to the team."
            : "A reviewer allowed you to edit your application once. After this edit, you need to ask again."}</p>
          <a href="/edit" className={buttonVariants({ variant: "outline" })}>Edit your application</a>
        </div>
      )}
      {info.state === "requested" && (
        <div className="mt-4 grid gap-2">
          <p>You asked to edit your application.</p>
          {info.reason && <p className="text-muted-foreground wrap-anywhere">Your reason: “{info.reason}”</p>}
          <p className="text-muted-foreground">A reviewer will answer in a DM from our bot. Keep direct messages from server members turned on.</p>
        </div>
      )}
      {info.state === "locked" && (
        <div className="mt-4 grid max-w-xl gap-4">
          <p>You already edited your application once. To edit it again, ask the team and say why. Every application reviewer gets a DM from our bot with your reason.</p>
          <label htmlFor="edit-reason" className="grid gap-2 font-bold">
            Why do you want to edit it?
            <textarea id="edit-reason" value={reason} maxLength={500} onChange={(e) => { setReason(e.target.value); setNote(undefined); }} className={`${box} min-h-28 font-normal`} placeholder="For example: I made a mistake in my time zone." />
          </label>
          <div><Button type="button" variant="outline" loading={sending} disabled={!reason.trim()} onClick={request}>Request an edit</Button></div>
        </div>
      )}
      {note && (
        <p role={note.ok ? "status" : "alert"} className="mt-4 flex items-start gap-2 font-bold wrap-anywhere">
          <Icon name={note.ok ? "check" : "error"} className="mt-1 size-5 shrink-0" />
          <span>{note.text}</span>
        </p>
      )}
    </section>
  );
}

const steps: Row[] = [
  { icon: "discord", title: "Sign in", text: "Use your Discord account. We only read your username, your user ID and your membership in our server. We can’t post or see your messages." },
  { icon: "shield", title: "Quick check", text: <>Staff applications are open to members of our Discord server. If you’re not in it yet, <SiteLink to="discord" className={text}>join first</SiteLink>.</> },
  { icon: "apply", title: "The form", text: "Choose a role and answer the questions for that role. It takes about 5 minutes, and you can apply for one role at a time." },
  { icon: "messages", title: "Your answer", text: "Our bot messages you when there’s a decision. Keep direct messages from server members turned on so it can reach you. If it’s a no, you can improve your answers and apply again." },
];

// The worker answers these addresses, so they are plain links that load a page.
const Go = ({ href, icon, outline, children }: { href: string; icon?: IconName; outline?: boolean; children: React.ReactNode }) => (
  <a href={href} className={buttonVariants({ size: "lg", variant: outline ? "outline" : "default" })}>{icon && <Icon name={icon} />}{children}</a>
);

const ApplyAgain = () => <Go href="/apply">Apply again</Go>;
const Server = ({ children }: { children: React.ReactNode }) => <SiteLink to="discord" className={buttonVariants({ size: "lg" })}><Icon name="discord" />{children}</SiteLink>;
const OpenServer = () => <Server>Open the server</Server>;

function View({ me, problem }: { me: Me; problem: string | null }) {
  const { name, application } = me;
  const { applications } = useSite();

  if (problem === "join") {
    return (
      <Opening
        title={["Join the", "server", "first"]}
        icon="discord"
        text={<p>You need to be a member of the Automata Devs server to apply. Join it, then come back and check again.</p>}
        actions={<><Server>Join the server</Server><Go href="/apply" outline>I’ve joined, check again</Go></>}
      />
    );
  }
  if (problem && Object.hasOwn(problems, problem)) {
    return <Opening title={["That", "didn’t", "work"]} icon="error" text={<p>{problems[problem]}</p>} actions={<><Go href="/login">Try again</Go><SignInNote /></>} />;
  }

  // Someone who applied before still sees where they stand.
  if (!application && (!applications.on || problem === "closed")) {
    return (
      <Opening title={["Closed", "for now"]} icon="lock" text={<><p>{applications.closed || "We’re not looking for staff right now."}</p>{!name && <p>Already applied? Sign in to see your status.</p>}</>}
        actions={<><OpenServer />{!name && <><a href="/login" className={buttonVariants({ size: "lg", variant: "outline" })}>Sign in</a><SignInNote /></>}</>} />
    );
  }
  if (!application) {
    return (
      <>
        <Opening
          title={["Apply", "for staff"]}
          figure={<ApplicationFigure className="w-2/5 md:row-span-2 md:w-4/5 md:justify-self-center" />}
          text={<><p>Help run a game and software dev community. Volunteer role, unpaid.</p>{!name && <p>Already applied? Sign in to see your status.</p>}</>}
          actions={
            <>
              {name ? <Go href="/apply">Start application</Go> : <Go href="/login" icon="discord">Continue with Discord</Go>}
              <Link href="/roles" className={buttonVariants({ size: "lg", variant: "outline" })}>See the roles</Link>
              {!name && <SignInNote />}
            </>
          }
        />
        <section>
          <h2 className="reveal text-section">How it works</h2>
          <Rows items={name ? steps.slice(1) : steps} />
        </section>
      </>
    );
  }

  const { decision, role } = application;
  if (!decision) {
    return (
      <>
        <Opening title={["You’ve", "applied"]} icon="pending" actions={<OpenServer />}
          text={<p>We have your application and we’re reviewing it. Our bot will send you a Discord DM when there’s a decision.</p>} />
        <EditBox />
      </>
    );
  }
  if (decision === "denied") {
    return (
      <Opening title={["Not this", "time"]} icon="apply" actions={<ApplyAgain />}
        text={<><p>Your last application wasn’t accepted, but it’s not the end of the world. If we gave a reason, it’s in your DM from our bot.</p><p>Improve your answers and apply again whenever you’re ready.</p></>} />
    );
  }
  if (decision === "blacklisted") {
    return (
      <Opening title={["You can’t", "apply"]} icon="blocked" actions={<OpenServer />}
        text={<p>Your application was denied, and the team decided that you can’t apply again. If you think this is a mistake, contact a moderator in the server.</p>} />
    );
  }
  if (decision === "fired") {
    return (
      <Opening title={["No longer", "on staff"]} icon="roles" actions={<ApplyAgain />}
        text={<><p>The team removed you from the staff team. If we gave a reason, it’s in your DM from our bot.</p><p>You’re welcome to apply again whenever you’re ready.</p></>} />
    );
  }
  if (decision === "fired_blocked") {
    return (
      <Opening title={["No longer", "on staff"]} icon="blocked" actions={<OpenServer />}
        text={<p>The team removed you from the staff team, and you can’t apply again. If you think this is a mistake, contact a moderator in the server.</p>} />
    );
  }

  const about = guide(role);
  return (
    <>
      <Opening title={["You’re in!"]} icon="success" actions={<OpenServer />}
        text={<p>Your application was approved. The team will contact you on Discord with the next steps.</p>} />
      {role && (
        <section>
          <h2 className="text-section wrap-anywhere">Your role: {role}</h2>
          {about && <><p className="prose mt-4 font-sub text-item">{about.about}</p><div className="mt-8 border-t pt-6"><RoleGuide guide={about} /></div></>}
        </section>
      )}
    </>
  );
}

/** The start page of the staff application. Shows a skeleton until it knows who is signed in, then their real status. */
export function StaffStatus() {
  const [state, setState] = useState<{ me: Me; problem: string | null } | { failed: true }>();
  const [turn, setTurn] = useState(0);
  const { applications } = useSite();
  const shown = useShown(!state);

  useEffect(() => {
    const stop = new AbortController();
    fetch("/staff/me", { signal: AbortSignal.any([stop.signal, AbortSignal.timeout(8000)]) })
      .then(async (res) => {
        if (!res.ok) throw new Error(`staff ${res.status}`);
        return res.json() as Promise<Me>;
      })
      .then((me) => {
        if (!stop.signal.aborted) setState({ me, problem: new URLSearchParams(location.search).get("problem") });
      })
      .catch(() => {
        if (!stop.signal.aborted) setState({ failed: true });
      });
    return () => stop.abort();
  }, [turn]);

  // Whoever is signed in sees a decision as soon as it is there.
  const name = state && "me" in state ? state.me.name : undefined;
  useEffect(() => (name ? follow<Me>("/staff/me", "", (me) => { if (!("error" in me)) setState((now) => (now && "me" in now ? { ...now, me } : now)); }, false) : undefined), [name]);

  if (!state) {
    return (
      <div aria-busy="true" className="page sections">
        <HeroSkeleton show={shown} label="Checking your application…" />
      </div>
    );
  }
  if ("failed" in state) {
    return (
      <div className="page sections">
        <Opening
          title={["That", "didn’t", "work"]}
          icon="error"
          text={<p>We couldn’t check your application. Our server didn’t answer. Wait a moment and try again.</p>}
          actions={<Button size="lg" onClick={() => { setState(undefined); setTurn((n) => n + 1); }}>Try again</Button>}
        />
      </div>
    );
  }

  const { me, problem } = state;
  const { on } = applications;
  return (
    <div aria-busy={!state}>
      <div className="page sections">
        {/* The key makes a decision open like a new page. */}
        <View key={me.application?.decision ?? "none"} me={me} problem={problem} />
        {me.name && (
          <p className="flex flex-wrap items-center gap-x-6 gap-y-2 border-t pt-4">
            <span className="min-w-0 wrap-anywhere">Signed in as {me.name}.</span>
            <a href="/logout" className="text-link">Sign out</a>
            <Link href="/privacy#your-data" className="text-link">Get or delete your data</Link>
          </p>
        )}
      </div>
      {!me.application && !problem && on && (
        <Ending>
          <div>
            <h2 className="text-name">Find your role</h2>
            <p className="mt-4 font-sub text-item">You can apply for one role at a time.</p>
          </div>
          <Link href="/roles" className={buttonVariants({ size: "lg" })}>See the roles</Link>
        </Ending>
      )}
    </div>
  );
}
