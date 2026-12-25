/** Someone or something people can mention in a text field: "@" with a username, or "#" with the name of a channel. */
export type Mention = { sign: "@" | "#"; name: string; /** The display name of a member. */ shown?: string; /** The address of a member's picture. */ picture?: string; kind?: ChannelKind; /** The category a channel is in. */ group?: string };
export type ChannelKind = "text" | "voice" | "forum" | "news" | "stage";

// The same letters count first, so "#general" and a voice channel "#General" stay apart.
// shortcut: of two channels with exactly the same name the upper one counts, send ids from the page when the server gets such channels
export const byName = <T extends Mention>(list: T[]) => new Map([(name: string) => name.toLowerCase(), (name: string) => name].flatMap((key) => list.toReversed().map((m): [string, T] => [m.sign + key(m.name), m])));

/** Cuts a text into plain text and mentions. The website shows them with this and the worker links them with it, so both always agree. */
export function split<T extends Mention>(text: string, names: Map<string, T>) {
  const parts: { at: number; text: string; mention?: T }[] = [];
  const longest = Math.max(0, ...[...names.keys()].map((name) => name.length));
  let plain = 0;
  const add = (to: number) => { if (to > plain) parts.push({ at: plain, text: text.slice(plain, to) }); };
  for (let at = 0; at < text.length; at++) {
    // Not in the middle of an email or web address
    if (!"@#".includes(text[at]) || /[\p{L}\p{N}_/<]$/u.test(text.slice(Math.max(0, at - 2), at))) continue;
    for (let length = Math.min(longest, text.length - at); length > 1; length--) {
      const mention = names.get(text.slice(at, at + length)) ?? names.get(text.slice(at, at + length).toLowerCase());
      if (!mention || /^(?:[\p{L}\p{N}_-]|\.\w)/u.test(text.slice(at + length, at + length + 2))) continue;
      add(at);
      parts.push({ at, text: text.slice(at, at + length), mention });
      plain = at + length;
      at = plain - 1;
      break;
    }
  }
  add(text.length);
  return parts;
}
