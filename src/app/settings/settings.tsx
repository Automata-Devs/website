"use client";

import Link from "next/link";
import { Icon } from "@/components/icon";
import { Opening } from "@/components/opening";
import { SignInNote } from "@/components/privacy-note";
import { Rows, type Row } from "@/components/rows";
import { buttonVariants } from "@/components/ui/button";
import { useMe } from "@/lib/live";

const about: Row[] = [
  { icon: "discord", title: "Your Discord account", text: "Your username and picture. This website doesn’t keep a name or picture of its own." },
  { icon: "gavel", title: "Yours on this website", text: "Appeals, and a staff application if you sent one." },
  { icon: "logout", title: "Sign out", text: "Ends the sign-in on this website. You stay signed in to Discord." },
];

/** The account of the person who is signed in. Nothing here is stored apart from the sign-in the site already keeps. */
export function SettingsPage() {
  const { name, picture, open } = useMe();
  const known = picture !== undefined;

  if (!known) {
    return (
      <div aria-busy="true" className="page sections">
        <Opening title={["Your", "settings"]} icon="style" text={<p>The Discord account this website knows.</p>} />
      </div>
    );
  }

  if (!picture) {
    return (
      <div className="page sections">
        <Opening
          title={["Your", "settings"]}
          icon="style"
          text={<p>Sign in with Discord to see the account this website knows, and to sign out.</p>}
          actions={<><a href="/login?to=/settings" className={buttonVariants({ size: "lg" })}><Icon name="discord" />Continue with Discord</a><SignInNote /></>}
        />
        <section>
          <h2 className="reveal text-section">What you’ll find</h2>
          <Rows items={about} />
        </section>
      </div>
    );
  }

  const here: Row[] = [
    { icon: "gavel", title: "Appeals", text: <>A warning, timeout, kick or ban about you. <Link href="/appeals" className="underline underline-offset-4">Open appeals</Link></> },
    { icon: "apply", title: "Staff application", text: <>Apply for the staff team, or see where yours stands. <Link href="/staff" className="underline underline-offset-4">Staff application</Link></> },
    ...(open ? [{ icon: "crown" as const, title: "Staff dashboard", text: <>Where staff run the website, the bot and the server. <Link href="/dashboard" className="underline underline-offset-4">Open the dashboard</Link></> }] : []),
    { icon: "lock", title: "Your data", text: <>Ask for a copy of what we store, or have it deleted. <Link href="/privacy#your-data" className="underline underline-offset-4">Privacy policy</Link></> },
  ];
  return (
    <div className="page sections">
      <Opening
        title={["Your", "settings"]}
        figure={(
          <div className="relative aspect-square w-40 justify-self-center overflow-hidden rounded-full bg-card md:w-4/5">
            {/* eslint-disable-next-line @next/next/no-img-element -- the Worker serves it, so next/image can't optimise it. */}
            <img src={picture} alt="" className="size-full object-cover" />
          </div>
        )}
        text={<p>Your name and picture come from Discord. Change them there, then sign in here again to see them.</p>}
      />
      <section>
        <h2 className="reveal text-section">Your account</h2>
        <Rows items={[{ icon: "discord", title: "Discord", text: <>Signed in as <b className="font-bold">{name}</b>. This is your Discord username.</> }]} />
      </section>
      <section>
        <h2 className="reveal text-section">On this website</h2>
        <Rows items={here} />
      </section>
      <p className="flex flex-wrap items-center gap-x-6 border-t pt-4">
        Signed in as {name}.
        <a href="/logout?to=/settings" className="text-link">Sign out</a>
      </p>
    </div>
  );
}
