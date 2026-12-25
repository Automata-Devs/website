"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ApplicationFigure } from "@/components/application-figure";
import { FindYourRole } from "@/components/find-your-role";
import { Icon } from "@/components/icon";
import { Lines } from "@/components/lines";
import { Seen } from "@/components/seen";
import { Facts, RoleGuide, StaffPage } from "@/components/staff-page";
import { SignInNote } from "@/components/privacy-note";
import { StaffSteps } from "@/components/staff-steps";
import { buttonVariants } from "@/components/ui/button";
import type { IconName } from "@/lib/icons";
import { guide } from "@/lib/roles";
import { site } from "@/lib/site";

/** What worker/index.js answers on /staff/me. */
type Me = {
  name: string | null;
  application: { decision: string | null; role: string | null } | null;
};

const signedOut: Me = { name: null, application: null };

// worker/index.js sends people here with one of these, or with "join", when it can't open the form.
const problems: Record<string, string> = {
  cancelled: "The Discord sign-in was cancelled or took too long.",
  signin: "Discord didn’t complete the sign-in. Wait a moment and try again.",
  membership: "Discord couldn’t confirm your membership. Wait a moment and try again.",
  busy: "That was too many tries in a short time. Wait a minute and try again.",
  ours: "Something went wrong on our side. Wait a moment and try again.",
};

// The worker answers these addresses, so they are plain links that load a page.
const Go = ({ href, icon, outline, children }: { href: string; icon: IconName; outline?: boolean; children: React.ReactNode }) => (
  <a href={href} className={buttonVariants({ size: "lg", variant: outline ? "outline" : "default" })}><Icon name={icon} />{children}</a>
);

const ApplyAgain = () => <Go href="/apply" icon="apply">Apply again</Go>;
const OpenServer = () => <Go href={site.discord} icon="discord">Open the server</Go>;

function View({ me, problem }: { me: Me; problem: string | null }) {
  const { name, application } = me;

  if (problem === "join") {
    return (
      <StaffPage
        title={["Join the", "server", "first"]}
        icon="discord"
        text={<p>You need to be a member of the Automata Devs server to apply. Join it, then come back and check again.</p>}
        actions={<><Go href={site.discord} icon="discord">Join the server</Go><Go href="/apply" icon="check" outline>I’ve joined, check again</Go></>}
      />
    );
  }
  if (problem && Object.hasOwn(problems, problem)) {
    return <StaffPage title={["That", "didn’t", "work"]} icon="error" text={<p>{problems[problem]}</p>} actions={<><Go href="/login" icon="sync">Try again</Go><SignInNote /></>} />;
  }

  if (!application) {
    return (
      <StaffPage
        title={["Apply", "for staff"]}
        figure={<ApplicationFigure className="w-1/2 md:drift md:absolute md:top-1/2 md:right-[4%] md:w-[34%] xl:w-[41%] md:-translate-y-1/2" />}
        text={<><p>Help run a game and software dev community.</p>{!name && <p>Already applied? Sign in to see your status.</p>}</>}
        actions={
          <>
            {name ? <Go href="/apply" icon="apply">Start application</Go> : <Go href="/login" icon="discord">Continue with Discord</Go>}
            <Link href="/roles" className={buttonVariants({ size: "lg", variant: "outline" })}><Icon name="roles" />See the roles</Link>
            {!name && <SignInNote />}
          </>
        }
      >
        <section className="shell pt-12 pb-24 md:pb-36">
          <Seen>
            <h2 className="text-heading leading-none"><Lines>{["How it works"]}</Lines></h2>
            <p className="fade-up mt-3 mb-10 max-w-[52ch] text-xl [--i:1]">Open a step and try it. The samples send nothing anywhere.</p>
          </Seen>
          <StaffSteps signedIn={Boolean(name)} />
        </section>
        <FindYourRole />
      </StaffPage>
    );
  }

  const { decision, role } = application;
  if (!decision) {
    return (
      <StaffPage title={["You’ve", "applied"]} icon="pending" actions={<OpenServer />}
        text={<p>We have your application and we’re reviewing it. Our bot will send you a Discord DM when there’s a decision.</p>} />
    );
  }
  if (decision === "denied") {
    return (
      <StaffPage title={["Not this", "time"]} icon="apply" actions={<ApplyAgain />}
        text={<><p>Your last application wasn’t accepted, but it’s not the end of the world. If we gave a reason, it’s in your DM from our bot.</p><p>Improve your answers and apply again whenever you’re ready.</p></>} />
    );
  }
  if (decision === "blacklisted") {
    return (
      <StaffPage title={["You can’t", "apply"]} icon="blocked" actions={<OpenServer />}
        text={<p>Your application was denied, and the team decided that you can’t apply again. If you think this is a mistake, contact a moderator in the server.</p>} />
    );
  }
  if (decision === "fired") {
    return (
      <StaffPage title={["No longer", "on staff"]} icon="roles" actions={<ApplyAgain />}
        text={<><p>The team removed you from the staff team. If we gave a reason, it’s in your DM from our bot.</p><p>You’re welcome to apply again whenever you’re ready.</p></>} />
    );
  }
  if (decision === "fired_blocked") {
    return (
      <StaffPage title={["No longer", "on staff"]} icon="blocked" actions={<OpenServer />}
        text={<p>The team removed you from the staff team, and you can’t apply again. If you think this is a mistake, contact a moderator in the server.</p>} />
    );
  }

  const about = guide(role);
  return (
    <StaffPage title={["You’re in!"]} icon="success" actions={<OpenServer />}
      text={<p>Your application was approved. The team will contact you on Discord with the next steps.</p>}>
      {role && (
        <section className="shell pt-12 pb-24 md:pb-36">
          <Facts items={[["Your role", role]]} />
          {about && <Seen className="mt-12 md:mt-16"><p className="fade-up mb-10 text-lead font-medium">{about.about}</p><RoleGuide guide={about} /></Seen>}
        </section>
      )}
    </StaffPage>
  );
}

/** The start page of the staff application. It holds its entrance back until it knows who is signed in. */
export function StaffStatus() {
  const [state, setState] = useState<{ me: Me; problem: string | null }>();

  useEffect(() => {
    const stop = new AbortController();
    fetch("/staff/me", { signal: AbortSignal.any([stop.signal, AbortSignal.timeout(8000)]) })
      .then((res) => (res.ok ? (res.json() as Promise<Me>) : signedOut))
      .catch(() => signedOut) // Signing in still works, and that shows their status too.
      .then((me) => {
        if (!stop.signal.aborted) setState({ me, problem: new URLSearchParams(location.search).get("problem") });
      });
    return () => stop.abort();
  }, []);

  const { me, problem } = state ?? { me: signedOut, problem: null };
  return (
    <div data-wait={state ? undefined : ""} aria-busy={!state}>
      <View me={me} problem={problem} />
      {me.name && (
        <p className="shell py-6 text-muted-foreground">
          Signed in as {me.name}. <a href="/logout" className="inline-flex min-h-11 items-center font-semibold text-foreground underline underline-offset-4">Sign out</a>{" "}
          <Link href="/privacy#your-data" className="ml-4 inline-flex min-h-11 items-center font-semibold text-foreground underline underline-offset-4">Get or delete your data</Link>
        </p>
      )}
    </div>
  );
}
