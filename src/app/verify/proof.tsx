"use client";

import { useEffect, useState } from "react";
import { Icon } from "@/components/icon";
import { Facts, StaffPage } from "@/components/staff-page";
import { buttonVariants } from "@/components/ui/button";
import { site } from "@/lib/site";

/** What worker/index.js answers on /verify/check. */
type Answer = { member: { id: string; name: string; at: number } | null };

/** Staff open this from an application, to compare it with the username and ID in there. */
export function Proof() {
  const [answer, setAnswer] = useState<Answer | "failed">();

  useEffect(() => {
    const stop = new AbortController();
    fetch(`/verify/check${location.search}`, { signal: stop.signal })
      .then<Answer | "failed">((res) => (res.ok ? res.json() : "failed"))
      .catch(() => "failed" as const)
      .then((next) => {
        if (!stop.signal.aborted) setAnswer(next);
      });
    return () => stop.abort();
  }, []);

  if (!answer) return <p role="status" className="shell min-h-[60vh] pt-14 text-lead font-medium">Checking this proof…</p>;
  if (answer === "failed") {
    return (
      <StaffPage title={["Couldn’t", "check"]} icon="error" text={<p>We couldn’t check this proof right now. This says nothing about the application, so try again.</p>}
        actions={<button type="button" onClick={() => location.reload()} className={buttonVariants({ size: "lg" })}><Icon name="sync" />Try again</button>} />
    );
  }
  const { member } = answer;
  if (!member) {
    return (
      <StaffPage title={["Not", "verified"]} icon="error" text={<p>This proof is not genuine. Treat the application as unchecked.</p>}
        actions={<a href={site.discord} className={buttonVariants({ size: "lg" })}><Icon name="discord" />Open the server</a>} />
    );
  }
  return (
    <StaffPage title={["Verified", "member"]} icon="success" text={<p>The username and user ID must match the application.</p>}
      actions={<a href={`https://discord.com/users/${member.id}`} className={buttonVariants({ size: "lg" })}><Icon name="discord" />Open Discord profile</a>}>
      <div className="shell pt-12 pb-24 md:pb-36">
          <Facts items={[["Username", member.name], ["User ID", member.id], ["Checked", new Date(member.at).toUTCString()]]} />
      </div>
    </StaffPage>
  );
}
