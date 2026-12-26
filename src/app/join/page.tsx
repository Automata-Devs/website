import type { Metadata } from "next";
import Link from "next/link";
import { offers } from "@/components/community";
import { Icon } from "@/components/icon";
import { SiteLink } from "@/components/live";
import { Opening } from "@/components/opening";
import { SectionHead } from "@/components/section-head";
import { StaffOpen } from "@/components/staff-wanted";
import { buttonVariants } from "@/components/ui/button";
import type { IconName } from "@/lib/icons";
import { roles } from "@/lib/roles";

export const metadata: Metadata = {
  title: "Join us",
  description: "Join the Automata Devs Discord server for help, ideas and news, or apply for a volunteer place on the staff team.",
};

const steps = [
  { title: "Open the invite", text: "Discord asks you to sign in or make an account." },
  { title: "Agree to the rules", text: "Discord shows our rules and lets you pick the channels you want to see." },
  { title: "Say hello", text: "Ask a question, share what you build or open a ticket for private help." },
];

const help: { icon: IconName; title: string; text: string; to: "discord" | "github" | "email" | "/appeals" }[] = [
  { icon: "question", title: "A question about a project", text: "Ask on Discord, or open a private ticket there.", to: "discord" },
  { icon: "error", title: "Something is broken", text: "Report it on the project's GitHub page.", to: "github" },
  { icon: "gavel", title: "A moderation decision", text: "Appeal a warning, timeout, kick or ban.", to: "/appeals" },
  { icon: "mail", title: "Anything else", text: "Email us and a person answers.", to: "email" },
];

export default function Join() {
  return (
    <div className="page sections">
      <Opening
        eyebrow="Community"
        title={["Join the", "community"]}
        icon="welcome"
        text={<p>On our Discord server you can ask for help with our projects, share ideas and talk to the people who make them.</p>}
        actions={<SiteLink to="discord" className={buttonVariants({ size: "lg" })}><Icon name="discord" />Join our Discord</SiteLink>}
      />

      <section aria-labelledby="find">
        <SectionHead eyebrow="Inside" title="What you will find" id="find" />
        <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4 md:mt-10">
          {offers.map(({ icon, title, text }) => (
            <li key={title} className="reveal notch panel p-6">
              <Icon name={icon} className="size-7 text-accent" />
              <h3 className="mt-6 text-item">{title}</h3>
              <p className="mt-1 text-muted-foreground">{text}</p>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="in">
        <SectionHead eyebrow="Getting in" title="Three steps" id="in" />
        <ol className="mt-8 grid border-b md:mt-10 md:grid-cols-3 md:border-b-0">
          {steps.map(({ title, text }, i) => (
            <li key={title} className="reveal border-t py-6 md:border-t-0 md:border-l md:px-8 md:py-2 md:first:border-l-0 md:first:pl-0">
              <span aria-hidden className="font-sub text-name leading-none font-semibold text-accent [font-stretch:85%]">{i + 1}</span>
              <h3 className="mt-4 text-item">{title}</h3>
              <p className="mt-1 text-muted-foreground">{text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="staff">
        <SectionHead eyebrow="Volunteer" title="Help run the server" id="staff">
          <p>Our staff are volunteers from the community. Every role is unpaid, and you choose your own hours.</p>
        </SectionHead>
        <ul className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-5 md:mt-10">
          {roles.map((r) => (
            <li key={r.name} className="reveal">
              <Link href="/roles" className="group flex h-full flex-col notch panel p-5 transition-colors duration-300 hover:bg-raised">
                <Icon name={r.icon} className="size-7 text-accent" />
                <span className="mt-5 font-bold">{r.name}</span>
                <span className="mt-1 text-base text-muted-foreground">{r.about}</span>
              </Link>
            </li>
          ))}
        </ul>
        <div className="reveal mt-8 flex flex-wrap items-center gap-x-8 gap-y-3">
          <StaffOpen />
          <Link href="/roles" className="text-link">What each role does</Link>
        </div>
      </section>

      <section aria-labelledby="help">
        <SectionHead eyebrow="Support" title="Need help?" id="help" />
        <ul className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-4 md:mt-10">
          {help.map(({ icon, title, text, to }) => {
            const inner = (
              <>
                <Icon name={icon} className="size-6 text-muted-foreground transition-colors group-hover:text-accent" />
                <span className="mt-5 block font-bold">{title}</span>
                <span className="mt-1 block text-base text-muted-foreground">{text}</span>
              </>
            );
            const box = "group block h-full notch panel p-5 transition-colors duration-300 hover:bg-raised";
            return (
              <li key={title} className="reveal">
                {to.startsWith("/") ? <Link href={to} className={box}>{inner}</Link> : <SiteLink to={to as "discord" | "github" | "email"} className={box}>{inner}</SiteLink>}
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}
