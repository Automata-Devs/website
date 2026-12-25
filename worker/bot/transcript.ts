import type { Settings } from '../../src/lib/settings.ts';
import { discord, type User } from '../discord.ts';
import type { Env } from '../env.ts';
import { readable, visible, words, type Posted } from './assistant.ts';
import { contentIntent } from './sync.ts';

type Entry = Posted & { id: string; type: number; author: User; timestamp: string; mentions?: User[]; attachments?: { filename: string }[]; sticker_items?: { name: string }[] };
// shortcut: the newest 1,000 messages, split the file when tickets get longer than that
const PAGES = 10;

/** Everything that was written in a ticket before this message, oldest first, as a text file. */
export async function transcript(env: Env, s: Settings, ticket: { id: number; topic: string; thread_id: string | null }, before: string): Promise<File> {
  // Discord leaves out what others wrote while the bot may not read messages
  const [{ guild, open }] = await Promise.all([visible(env, s), contentIntent(env)]);
  const all: Entry[] = [];
  for (let page = 0; page < PAGES; page++) {
    const next = await discord<Entry[]>(env, 'GET', `/channels/${ticket.thread_id}/messages?limit=100&before=${all.at(-1)?.id ?? before}`);
    all.push(...next);
    if (next.length < 100) break;
  }
  const people = new Map(all.flatMap((m) => [m.author, ...(m.mentions ?? [])]).map((u) => [u.id, u.username]));
  const written = all.reverse().filter((m) => [0, 19].includes(m.type)).map((m) => [
    `[${m.timestamp.slice(0, 16).replace('T', ' ')}] ${m.author.username}${m.author.bot ? ' (bot)' : ''}`,
    readable(words(m), guild, open, people) || (m.attachments?.length || m.sticker_items?.length ? '' : '(no text)'),
    ...(m.attachments ?? []).map((a) => `(File: ${a.filename})`), ...(m.sticker_items ?? []).map((x) => `(Sticker: ${x.name})`),
  ].filter(Boolean).join('\n'));
  return new File([`${guild.name}, ticket ${ticket.id}: ${ticket.topic}\nTimes are in UTC.\n\n${written.join('\n\n')}\n`], `ticket-${ticket.id}.txt`, { type: 'text/plain;charset=utf-8' });
}
