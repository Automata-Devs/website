"use client";

import { useState } from "react";
import { Icon } from "@/components/icon";
import { Button } from "@/components/ui/button";

const roles = ["Bots", "Plugins", "Mods"];
const Mention = ({ children }: { children: string }) => (
  <span className="rounded-[3px] bg-[#5865f2]/30 px-0.5 font-medium text-[#c9cdfb]">@{children}</span>
);

/** A Discord embed. The colours are the ones in Cogwright's src/lib/embeds.ts. */
const Embed = ({ color = "#c08a3e", children }: { color?: string; children: React.ReactNode }) => (
  <div className="mt-1 w-fit max-w-full rounded-[4px] border-l-4 bg-[#2b2d31] py-3 pr-4 pl-3 text-sm leading-[1.3]" style={{ borderColor: color }}>
    {children}
  </div>
);
const Private = () => <p className="mt-1 text-xs text-[#a3a6ad]">Only you can see this</p>;

const Rank = () => (
  <Embed>
    <p className="flex items-center gap-2 font-semibold text-white">
      <span aria-hidden className="grid size-6 place-items-center rounded-full bg-[#5865f2] text-xs">d</span>
      d3v_c
    </p>
    <p className="mt-2">
      <span aria-hidden className="block font-mono text-xs tracking-[-0.02em] sm:text-sm">{"█".repeat(10) + "░".repeat(6)}</span>
      590 / 955 XP to level 10
    </p>
    <dl className="mt-2 grid grid-cols-3 gap-4">
      {[["Rank", "#4"], ["Level", "9"], ["Total XP", "4,310"]].map(([name, value]) => (
        <div key={name}>
          <dt className="font-semibold text-white">{name}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  </Embed>
);

function RolePanel() {
  const [mine, setMine] = useState<string[]>([]);
  const [last, setLast] = useState<string>();
  return (
    <>
      <Embed>
        <p className="text-base font-semibold text-white">Pick your roles</p>
        <p className="mt-2">Click a button to add or remove the role.</p>
      </Embed>
      <div className="mt-2 flex flex-wrap gap-2">
        {roles.map((role) => (
          <button
            key={role}
            type="button"
            onClick={() => {
              setMine(mine.includes(role) ? mine.filter((r) => r !== role) : [...mine, role]);
              setLast(role);
            }}
            className="min-h-9 cursor-pointer rounded-lg bg-[#4e5058] px-4 text-sm font-medium text-white transition-colors hover:bg-[#6d6f78]"
          >
            {role}
          </button>
        ))}
      </div>
      {last && (
        <div className="mt-3">
          <Embed color="#3ba55d">{mine.includes(last) ? "Added" : "Removed"} <Mention>{last}</Mention>.</Embed>
          <Private />
        </div>
      )}
    </>
  );
}

const Warn = () => (
  <>
    <Embed color="#3ba55d">Warned <Mention>new-member</Mention> · Case #12</Embed>
    <Private />
  </>
);

const commands = [
  { name: "rank", Reply: Rank },
  { name: "role-panel", Reply: RolePanel },
  { name: "warn", Reply: Warn },
];

/** Cogwright's real replies, word for word from its code, the way Discord shows them. */
export function CogwrightDemo() {
  const [picked, setPicked] = useState(0);
  const { name, Reply } = commands[picked];

  return (
    <div className="w-full max-w-3xl flex flex-col gap-6">
      <div role="group" aria-label="Try a command" className="flex flex-wrap gap-3">
        {commands.map((c, i) => (
          <Button key={c.name} variant="outline" className="aria-pressed:[--key-text:var(--paper)] aria-pressed:[--key:var(--ink)]" aria-pressed={i === picked} onClick={() => setPicked(i)}>
            /{c.name}
          </Button>
        ))}
      </div>
      <div
        aria-live="polite"
        className="min-h-80 rounded-panel bg-[#313338] p-4 font-[gg_sans,Noto_Sans,Helvetica_Neue,Helvetica,Arial,sans-serif] text-base leading-snug text-[#dbdee1]"
      >
        <div key={name}>
          {/* A role panel is posted as its own message, not as a reply. */}
          {name !== "role-panel" && (
            <p className="mb-1 flex items-center gap-1.5 pl-13 text-sm text-[#b5bac1]">
              <span aria-hidden className="grid size-4 place-items-center rounded-full bg-[#5865f2] text-[0.6rem] font-semibold text-white">d</span>
              <span><b className="font-medium text-white">d3v_c</b> used <span className="text-[#a9b1ff]">/{name}</span></span>
            </p>
          )}
          <div className="flex gap-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-full bg-[#c08a3e] text-white">
              <Icon name="cogwright" className="size-6" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="flex items-center gap-1.5 font-medium text-white">
                Cogwright
                <span className="rounded-[4px] bg-[#5865f2] px-1 text-[0.65rem] leading-4 font-semibold">APP</span>
              </p>
              <Reply />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
