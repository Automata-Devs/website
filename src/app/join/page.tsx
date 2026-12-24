import type { Metadata } from "next";
import { AnimatedLogo } from "@/components/animated-logo";
import { Band } from "@/components/band";
import { Lines } from "@/components/lines";
import { Seen } from "@/components/seen";
import { buttonVariants } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "Join us",
  description: "Discord staff wanted. Help run a game and software dev community. Volunteer role, unpaid.",
};

export default function Join() {
  return (
    <>
      <section className="shell relative flex flex-col justify-between gap-10 overflow-x-clip pt-8 pb-16 md:min-h-[calc(100svh-6rem)] md:pt-10 md:pb-14">
        <h1 className="relative text-hero leading-[0.86] md:text-hero-wide">
          <Lines>{["Discord", "staff", "wanted"]}</Lines>
        </h1>
        <AnimatedLogo className="w-full md:drift md:absolute md:top-1/2 md:right-[2.5%] md:w-[45%] md:-translate-y-1/2" />
        <div className="relative flex flex-col items-start gap-7">
          <div className="fade-up text-lead [--i:3] leading-snug font-semibold">
            <p>Help run a game and software dev community.</p>
            <p className="font-extrabold">Volunteer role, unpaid.</p>
          </div>
          {/* These two pages come from worker/index.js, so they need a full page load. */}
          <div className="fade-up flex flex-wrap gap-3 [--i:4]">
            <a href="/staff" className={buttonVariants({ size: "lg" })}>Apply now</a>
            <a href="/roles" className={buttonVariants({ size: "lg", variant: "outline" })}>See the roles</a>
          </div>
        </div>
      </section>
      <Band>
        <Seen className="shell grid gap-6 py-20 md:py-28 lg:grid-cols-2 lg:gap-20">
          <h2 className="text-heading leading-none"><Lines>{["Rather write code?"]}</Lines></h2>
          <div className="fade-up flex flex-col items-start gap-6 [--i:2]">
            <p className="max-w-[48ch] text-xl">
              Team Chat takes translations, bug fixes and features from anyone. Read the guide first, then open a
              pull request.
            </p>
            <a
              href="https://github.com/Automata-Devs/team-chat-plugin/blob/main/CONTRIBUTING.md"
              className={buttonVariants({ size: "lg" })}
            >
              Read the guide
            </a>
          </div>
        </Seen>
      </Band>
    </>
  );
}
