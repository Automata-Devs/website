"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Icon } from "@/components/icon";
import { useShown } from "@/components/loading";
import { Opening } from "@/components/opening";
import { TalkRoom } from "@/components/talks";
import { Button, buttonVariants } from "@/components/ui/button";
import { HeroSkeleton } from "@/components/ui/states";
import { reloadAccess, useMe } from "@/lib/live";

const idOf = (value: string | null) => (value && /^\d{17,20}$/.test(value) ? value : null);

/** Inbox and one chat, for anyone who is signed in. Staff who allow messages can be written to. */
export function ChatPage() {
  const me = useMe();
  const withId = idOf(useSearchParams().get("with"));
  const back = withId ? `/chat?with=${withId}` : "/chat";
  const shown = useShown(me.picture === undefined);
  if (me.picture === undefined) {
    return (
      <div aria-busy="true" className="page sections">
        <HeroSkeleton show={shown} label="Opening your chats…" />
      </div>
    );
  }
  if (me.failed) {
    return (
      <div className="page sections">
        <Opening title={["Your", "chats"]} icon="error" text={<p>We couldn’t check who is signed in. Our server didn’t answer.</p>} actions={<Button size="lg" onClick={reloadAccess}>Try again</Button>} />
      </div>
    );
  }
  if (!me.name) {
    return (
      <div className="page sections">
        <Opening title={["Your", "chats"]} icon="messages" text={<p>Sign in with Discord to talk with someone on the team. The chat stays on this website.</p>} actions={<a href={`/login?to=${encodeURIComponent(back)}`} className={buttonVariants()}><Icon name="discord" />Log in with Discord</a>} />
      </div>
    );
  }
  return (
    <div className="page sections">
      <Opening title={["Your", "chats"]} icon="messages" text={<p>A private conversation with someone on the team. Nothing here is sent to Discord.</p>} actions={<Link href="/about" className={buttonVariants({ variant: "outline" })}>The team</Link>} />
      <TalkRoom active={withId} href={(id) => (id ? `/chat?with=${id}` : "/chat")} />
    </div>
  );
}
