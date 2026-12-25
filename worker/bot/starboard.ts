import { discord, guildOf, permission, type Channel, type User } from '../discord.ts';
import type { Env } from '../env.ts';
import { post, type Part } from './kit.ts';
import { card, linkButton, message, row } from './ui.ts';

/** Whether every member can read the channel. Something from a private channel must never end up on the starboard. */
async function open(env: Env, id: string): Promise<{ open: boolean; parent?: string }> {
  let channel = await discord<Channel>(env, 'GET', `/channels/${id}`);
  if (channel.type === 12) return { open: false };
  const parent = [10, 11].includes(channel.type) ? channel.parent_id! : undefined;
  if (parent) channel = await discord<Channel>(env, 'GET', `/channels/${parent}`);
  const everyone = channel.permission_overwrites?.find((o) => o.id === env.GUILD_ID);
  if (BigInt(everyone?.deny ?? 0) & permission.view) return { open: false, parent };
  if (BigInt(everyone?.allow ?? 0) & permission.view) return { open: true, parent };
  const role = (await guildOf(env)).roles.find((r) => r.id === env.GUILD_ID);
  return { open: !!(BigInt(role?.permissions ?? 0) & permission.view), parent };
}

type Reaction = { channel_id: string; message_id: string; emoji: { name: string | null } };

export const starboard: Part = {
  id: 'starboard',
  on: (s) => s.starboard.on && !!s.starboard.channel,
  events: {
    MESSAGE_REACTION_ADD: async ({ env, settings: { starboard: s } }, { channel_id, message_id, emoji }: Reaction) => {
      if (emoji.name !== '⭐' || channel_id === s.channel || s.ignored.includes(channel_id)) return;
      if (await env.DB.prepare('SELECT 1 FROM starred WHERE message_id = ?').bind(message_id).first()) return;
      const m = await discord<{ author: User; reactions?: { count: number; emoji: { name: string } }[] }>(env, 'GET', `/channels/${channel_id}/messages/${message_id}`);
      const stars = m.reactions?.find((r) => r.emoji.name === '⭐')?.count ?? 0;
      if (stars < s.stars) return;
      const place = await open(env, channel_id);
      if (!place.open || (place.parent && s.ignored.includes(place.parent))) return;
      if (!(await env.DB.prepare('INSERT INTO starred (message_id) VALUES (?) ON CONFLICT DO NOTHING').bind(message_id).run()).meta.changes) return;
      try {
        // Discord shows the message itself when the bot may read it. Otherwise the card alone links to it
        await discord(env, 'POST', `/channels/${s.channel}/messages`, { message_reference: { type: 1, channel_id, message_id } }).catch((error) => console.warn('forward', String(error)));
        await post(env, s.channel, message(card('star', `${stars} stars`, `<@${m.author.id}> in <#${channel_id}>`, [row(linkButton(`https://discord.com/channels/${env.GUILD_ID}/${channel_id}/${message_id}`, 'Go to the message', 'arrow'))])));
      } catch (error) {
        await env.DB.prepare('DELETE FROM starred WHERE message_id = ?').bind(message_id).run();
        throw error;
      }
    },
  },
};
