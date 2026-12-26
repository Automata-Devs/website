import Link from "next/link";
import { Icon } from "@/components/icon";
import { SiteLink } from "@/components/live";
import { buttonVariants } from "@/components/ui/button";
import type { IconName } from "@/lib/icons";

// Each one is something the server really has: tickets and an FAQ, a suggestions channel, level roles and giveaways.
export const offers: { icon: IconName; title: string; text: string }[] = [
  { icon: "question", title: "Help with our projects", text: "Ask in the server or open a private ticket." },
  { icon: "idea", title: "Your ideas, heard", text: "Post a suggestion and see what others think." },
  { icon: "levels", title: "Levels and roles", text: "Earn XP as you talk and unlock roles." },
  { icon: "gift", title: "Giveaways", text: "Join giveaways run by the team." },
];

/** The invitation to our Discord server: what is there, and the one button to get in. */
export const CommunityBand = () => (
  <section aria-labelledby="community" className="reveal relative overflow-hidden notch panel">
    <div aria-hidden className="grid-lines absolute inset-0 opacity-50" />
    <div aria-hidden className="absolute inset-0 bg-[radial-gradient(50%_80%_at_100%_0%,var(--accent-soft),transparent_70%)]" />
    <div className="relative grid gap-10 p-6 sm:p-10 lg:grid-cols-[1fr_1.1fr] lg:gap-16 lg:p-14">
      <div>
        <p className="eyebrow"><span aria-hidden className="h-px w-8 bg-accent" />Community</p>
        <h2 id="community" className="mt-4 text-section">Talk to the people who make it</h2>
        <p className="mt-4 max-w-md text-muted-foreground">Our Discord server is the place for questions, ideas and news about our projects. Everyone is welcome.</p>
        <div className="mt-8 flex flex-wrap items-center gap-3">
          <SiteLink to="discord" className={buttonVariants({ size: "lg" })}><Icon name="discord" />Join our Discord</SiteLink>
          <Link href="/join" className={buttonVariants({ size: "lg", variant: "outline" })}>What is there</Link>
        </div>
      </div>
      <ul className="grid gap-3 sm:grid-cols-2">
        {offers.map(({ icon, title, text }) => (
          <li key={title} className="notch border bg-background/60 p-5">
            <Icon name={icon} className="size-6 text-accent" />
            <p className="mt-4 font-bold">{title}</p>
            <p className="mt-1 text-base text-muted-foreground">{text}</p>
          </li>
        ))}
      </ul>
    </div>
  </section>
);
