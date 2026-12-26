// Messages that staff write on the dashboard and the bot posts. worker/dashboard.js decides who gets here.
import { limits, type Messages } from '../src/lib/dashboard.ts';
import { announce, checkExtras, publish } from './bot/announcements.ts';
import { Problem, sentence } from './bot/kit.ts';
import { loadEmojis } from './bot/sync.ts';
import { channelsOf } from './discord.ts';
import type { Env } from './env.ts';
import { remember } from './news.ts';
import { linker, sees } from './mentions.ts';
import { readSettings } from './settings.ts';
import type { Asker } from './team.ts';

/** Text and announcement channels that this person sees in Discord. Only the bot has to be allowed to write there. */
async function open(env: Env, { guild, member }: Asker) {
  return (await channelsOf(env)).filter((c) => [0, 5].includes(c.type) && sees(guild, member, c));
}

/** What the page needs to know before someone writes. */
export async function messages(env: Env, who: Asker): Promise<Messages> {
  const [channels, { announcements: { on, role } }] = await Promise.all([open(env, who), readSettings(env)]);
  return { channels: channels.map(({ id, name }) => ({ id, name })), announce: on, role: who.guild.roles.find((r) => r.id === role)?.name ?? null };
}

/** Posts one message. The answer has its address in Discord, and what to write in the log. */
export async function postMessage(env: Env, who: Asker, sent: FormData): Promise<{ url: string; log: string } | { error: string }> {
  const read = (name: string) => { const value = sent.get(name); return typeof value === 'string' ? value.replace(/\r\n/g, '\n').trim() : ''; };
  const [kind, title, text, link] = ['kind', 'title', 'text', 'link'].map(read);
  const file = sent.get('picture');
  const picture = file && typeof file !== 'string' ? file as File : undefined;
  try {
    if (kind !== 'announcement' && kind !== 'message') throw new Problem('Choose what to post first.');
    const announcement = kind === 'announcement';
    if (!text && (announcement || !picture)) throw new Problem('Write a text first.');
    if (title.length > limits.title || text.length > limits[kind] || link.length > limits.link) throw new Problem('That is too much text.');
    checkExtras(announcement ? link : '', picture);
    const [channels, settings, linked] = await Promise.all([open(env, who), readSettings(env), linker(env, who.member, text), loadEmojis(env)]);
    // The bot could write anywhere it is, so only channels this person sees count
    const channel = channels.find(({ id }) => id === read('channel'));
    if (!channel) throw new Problem('Choose a channel first.');
    if (announcement && !settings.announcements.on) throw new Problem('Announcements are switched off in the settings of the bot.');
    const body = linked(text, limits[kind]);
    const { id } = announcement
      ? await announce(env, settings, { channel: channel.id, title, body, ping: read('ping') === 'yes', ...(link && { link }) }, picture)
      : await publish(env, channel.id, () => ({ content: body, allowed_mentions: { parse: [] } }), picture);
    const url = `https://discord.com/channels/${env.GUILD_ID}/${channel.id}/${id}`;
    // The words as staff wrote them: the website can't show Discord's mentions
    const shown = announcement && read('news') === 'yes';
    if (shown) await remember(env, { title, text, link, url });
    return { url, log: `Posted ${announcement ? 'an announcement' : 'a message'} in #${channel.name}${shown ? ', also on the news page' : ''}` };
  } catch (error) {
    return { error: sentence(error) };
  }
}
