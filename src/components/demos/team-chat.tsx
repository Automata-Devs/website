import { useEffect, useRef, useState } from "react";

// Colours, sizes and words come from the plugin: src/Config/Theme.luau (Dark), src/UI and src/Config/Languages/en.luau.
const options = [
  { label: "Night", votes: 3 },
  { label: "Sunset", votes: 2 },
  { label: "Storm", votes: 1 },
];

const Glyph = ({ d, fill, className = "size-[18px]" }: { d: string; fill?: boolean; className?: string }) => (
  <svg
    aria-hidden
    viewBox="0 0 24 24"
    className={`shrink-0 ${className}`}
    fill={fill ? "currentColor" : "none"}
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d={d} />
  </svg>
);

const Message = ({ bot, children }: { bot?: boolean; children: React.ReactNode }) => (
  <div className="flex gap-2.5 px-2 py-1">
    <span
      aria-hidden
      className={`grid size-9 shrink-0 place-items-center rounded-full font-bold text-white ${bot ? "bg-[#335fff]" : "bg-[#f5cd30]"}`}
    >
      {bot ? <Glyph d="m8 6-6 6 6 6M16 6l6 6-6 6" /> : "D"}
    </span>
    <div className="min-w-0 flex-1">
      <p className="flex h-[18px] items-center gap-1 text-[15px] font-semibold">
        {bot ? "Team Chat" : <span className="text-[#f5cd30]">d3v_c</span>}
        {bot && (
          <span className="flex h-[15px] items-center gap-1 rounded bg-[#335fff] px-1 text-[10px] font-bold">
            <Glyph d="m4 12 5 5L20 6" className="size-2.5" />
            BOT
          </span>
        )}
      </p>
      {children}
    </div>
  </div>
);

function Poll() {
  const [vote, setVote] = useState<number>();
  const total = 6 + (vote === undefined ? 0 : 1);
  return (
    <div className="mt-1 flex max-w-[460px] flex-col gap-2 rounded-lg bg-[#121215] p-3 ring-1 ring-[#282931]">
      <p className="text-base leading-tight font-bold">Which sky do we ship?</p>
      <p className="text-xs text-[#bcbec8]">{total} votes&ensp;·&ensp;Click an option to change your vote</p>
      {options.map(({ label, votes }, i) => {
        const count = votes + (vote === i ? 1 : 0);
        const share = count / total;
        return (
          <button
            key={label}
            type="button"
            aria-pressed={vote === i}
            onClick={() => setVote(vote === i ? undefined : i)}
            className="relative flex h-10 cursor-pointer items-center justify-between overflow-hidden rounded-lg bg-[#2f3139] px-3 text-sm font-semibold"
          >
            <span
              aria-hidden
              className="absolute inset-y-0 left-0 rounded-lg bg-[#335fff]/42 transition-[width] duration-500 ease-glide"
              style={{ width: `${share * 100}%` }}
            />
            <span className="relative">{label}</span>
            <span className="relative text-xs tabular-nums">{Math.round(share * 100)}%&ensp;·&ensp;{count}</span>
          </button>
        );
      })}
    </div>
  );
}

const Roll = ({ result }: { result: number }) => (
  <div className="relative mt-2 max-w-[400px] rounded-lg bg-[#121215] py-[9px] pr-3 pl-[18px] ring-1 ring-[#282931]">
    <span aria-hidden className="absolute inset-y-2 left-1.5 w-[3px] rounded-sm bg-[#335fff]" />
    <p className="text-[15px] leading-tight font-bold">🎲 Rolled a {result}</p>
    <p className="mt-0.5 text-[13px] leading-tight text-[#bcbec8]">1 to 6</p>
  </div>
);

export function TeamChatDemo() {
  const [sent, setSent] = useState<{ text: string; roll?: number }[]>([]);
  const [text, setText] = useState("");
  const feed = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (sent.length) feed.current?.scrollTo({ top: feed.current.scrollHeight, behavior: "smooth" });
  }, [sent]);

  const send = (e: React.FormEvent) => {
    e.preventDefault();
    const message = text.trim();
    if (!message) return;
    setSent([...sent, { text: message, roll: message === "/roll" ? Math.ceil(Math.random() * 6) : undefined }]);
    setText("");
  };

  return (
    <div className="flex h-[33rem] flex-col overflow-hidden rounded-xl bg-[#191a1f] font-[Builder_Sans,Helvetica_Neue,Helvetica,Arial,sans-serif] text-sm leading-snug text-[#f7f7f8]">
      <div className="flex h-9 shrink-0 items-center gap-1.5 border-b border-[#282931] bg-[#121215] px-3 text-[#bcbec8]">
        <Glyph d="M4 9h16M4 15h16M10 3 8 21M16 3l-2 18" />
        <span className="flex-1 text-base font-bold text-[#f7f7f8]">Team Chat</span>
        <Glyph d="M12 17v5M9 3h6M10 3v7l-4 4v3h12v-3l-4-4V3" />
      </div>
      <div ref={feed} data-lenis-prevent tabIndex={0} role="log" aria-label="Sample chat" className="flex-1 overflow-y-auto overscroll-contain py-2">
        <Message>
          <p>
            I moved the bridge, look at <span className="rounded bg-[#335fff]/35 px-0.5 text-[#ebf1ff]">#OldBridge</span>
          </p>
        </Message>
        <Message><Poll /></Message>
        <Message><p>/roll</p></Message>
        <Message bot><Roll result={4} /></Message>
        {sent.map((m, i) => (
          <div key={i}>
            <Message><p className="break-words">{m.text}</p></Message>
            {m.roll && <Message bot><Roll result={m.roll} /></Message>}
          </div>
        ))}
      </div>
      <form onSubmit={send} className="flex h-[49px] shrink-0 items-center gap-2 border-t border-[#282931] bg-[#121215] px-2">
        <span aria-hidden className="grid size-[33px] shrink-0 place-items-center rounded-full bg-[#292a31] text-[#d5d7dd]">
          <Glyph d="M12 4v16M4 12h16" />
        </span>
        {/* 16px, or iPhones zoom in on the page. */}
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          maxLength={200}
          autoComplete="off"
          aria-label="Try the chat"
          placeholder="Type a message..."
          className="h-[33px] min-w-0 flex-1 rounded-full bg-[#292a31] px-3 text-base placeholder:text-[#81838c]"
        />
        <button type="submit" aria-label="Send" className="grid size-[33px] shrink-0 cursor-pointer place-items-center rounded-full bg-[#335fff]">
          <Glyph fill d="M3 4l18 8-18 8 3-8z" />
        </button>
      </form>
    </div>
  );
}
