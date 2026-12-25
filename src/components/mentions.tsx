"use client";

import { useEffect, useState } from "react";
import { byName, split, type Mention } from "@/lib/mentions";

// One list for the whole page. People who aren't signed in or not in the server have none, and see and write plain names.
let list: Promise<Mention[]> | undefined;
export const load = () => (list ??= fetch("/mentions").then((res) => {
  if (!res.ok) throw new Error(`mentions ${res.status}`);
  return res.json() as Promise<Mention[]>;
}).catch(() => { list = undefined; return []; }));

/** The text in parts, with the mentions apart as soon as the list is there. */
export function useMentions(text: string) {
  const [all, setAll] = useState<Mention[]>([]);
  const some = /[@#]/.test(text);
  useEffect(() => { if (some) load().then(setAll); }, [some]);
  return split(text, byName(all));
}

/** A text from a field with mentions, with the mentions as pills. */
export const Mentions = ({ children }: { children: string }) => useMentions(children).map(({ at, text, mention }) => (mention ? <span key={at} className="mention mx-0 rounded-full px-2">{text}</span> : text));
