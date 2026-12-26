import { icons, type IconName } from '../../src/lib/icons.ts';

/** Cream, like the website. */
export const CREAM = 0xfdf8ed;
export const EPHEMERAL = 64;
const V2 = 1 << 15;

export type Component = Record<string, unknown>;
export type Message = { components?: Component[]; flags?: number; allowed_mentions?: object; poll?: object; [other: string]: unknown };

/** Every icon of the website is also an emoji of the bot. scripts/bot-icons.mjs draws them in public/bot. */
export const emojiNames = Object.keys(icons) as (keyof typeof icons)[];

/** Raise it after a redraw. The icons then get new names in Discord, so old messages keep the ones they were sent with. */
const VERSION = 2;
/** The name in Discord, which takes no hyphens. */
export const uploadName = (name: string) => `${name.replace('-', '_')}_${VERSION}`;

let ids: Record<string, string> = {};
export const setEmojis = (saved: Record<string, string>) => { ids = saved; };
/** The icon in a text, or nothing while it isn't uploaded yet. */
export const icon = (name: IconName) => { const upload = uploadName(name); return ids[upload] ? `<:${upload}:${ids[upload]}> ` : ''; };
export const emoji = (name?: IconName) => { const upload = name && uploadName(name); return upload && ids[upload] ? { emoji: { id: ids[upload], name: upload } } : {}; };

export const text = (content: string): Component => ({ type: 10, content });
export const line = (): Component => ({ type: 14, divider: true, spacing: 1 });
/** Titles that open and close their text. The first one starts open. */
export const collapsible = (items: [title: string, content: string][]): Component => ({ type: 24, items: items.map(([label, content], i) => ({ label, expanded: !i, components: [text(content)] })) });
export const row = (...components: Component[]): Component => ({ type: 1, components });
export const button = (custom_id: string, label: string, style: 'plain' | 'main' | 'good' | 'bad' = 'plain', name?: IconName, disabled = false): Component =>
  ({ type: 2, style: { main: 1, plain: 2, good: 3, bad: 4 }[style], label, custom_id, disabled, ...emoji(name) });
export const linkButton = (url: string, label: string, name?: IconName): Component => ({ type: 2, style: 5, label, url, ...emoji(name) });

/** The look of everything the bot says: one cream-edged card with an icon, a title and what belongs to it. Without a title, only the text. */
export function card(name: IconName, title: string, body = '', parts: Component[] = [], image?: string): Component {
  const head = text(title ? `### ${icon(name)}${title}${body && `\n${body}`}` : body);
  return { type: 17, accent_color: CREAM, components: [image ? { type: 9, components: [head], accessory: { type: 11, media: { url: image } } } : head, ...parts] };
}

/** A message made of cards. It notifies only the users and roles that are named here. */
export const message = (components: Component | Component[], notify: { users?: string[]; roles?: string[] } = {}): Message =>
  ({ flags: V2, components: [components].flat(), allowed_mentions: { parse: [], ...notify } });

export type Input = Component & { type: number; custom_id: string };
export const label = (title: string, component: Input, description?: string): Component => ({ type: 18, label: title.slice(0, 45), ...(description && { description: description.slice(0, 100) }), component });
export const input = (custom_id: string, options: { long?: boolean; max: number; value?: string; placeholder?: string; optional?: boolean }): Input =>
  ({ type: 4, custom_id, style: options.long ? 2 : 1, max_length: options.max, required: !options.optional, ...(options.value && { value: options.value }), ...(options.placeholder && { placeholder: options.placeholder }) });

/** Text from members, shown exactly as they typed it. */
export const plain = (value: string) => value.replace(/[\\*_~`|>#[\]()<\-]/g, '\\$&');
/** Text from members where line breaks, links and mentions should keep working. */
export const quote = (value: string) => value.split('\n').map((l) => `> ${l.replace(/[\\*_~`|]|#(?!\d+>)/g, '\\$&')}`).join('\n');
/** The reason in a message to the person it is about. */
export const because = (reason?: string | null): Component[] => (reason ? [text(`-# Reason\n${quote(reason)}`)] : []);
export const when = (ms: number, style: 'R' | 'f' | 'D' | 'T' = 'R') => `<t:${Math.floor(ms / 1000)}:${style}>`;
/** When something in Discord was made, which is part of its id. */
export const born = (id: string) => Number((BigInt(id) >> 22n) + 1420070400000n);
export const cut = (value: string, max: number) => (value.length > max ? `${value.slice(0, max - 1).replace(/<[@#]\d*$/, '')}…` : value);

const units = { m: 60e3, h: 3600e3, d: 86400e3, w: 604800e3 };
/** Reads "30m", "2 hours" or "1d 12h" as milliseconds. */
export function duration(value: string, max = 365 * units.d): number | undefined {
  const found = [...value.toLowerCase().matchAll(/(\d{1,6})\s*(m|h|d|w)[a-z]*/g)];
  if (!found.length || value.toLowerCase().replace(/(\d{1,6})\s*(m|h|d|w)[a-z]*/g, '').replace(/and|[\s,]/g, '')) return;
  const total = found.reduce((sum, [, n, unit]) => sum + Number(n) * units[unit as keyof typeof units], 0);
  return total >= units.m && total <= max ? total : undefined;
}
export const DURATION = 'Write a time such as `30m`, `2h` or `1d 12h`.';
