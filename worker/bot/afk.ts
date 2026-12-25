import { DiscordError, type User } from '../discord.ts';
import { post, say, type Dispatch, type Part } from './kit.ts';
import { card, message, quote, when, type Component } from './ui.ts';

const PAUSE = 5 * 60e3;
type Away = { user_id: string; reason: string | null; at: number };
type Message = { id: string; type: number; channel_id: string; author: User; webhook_id?: string; mentions?: User[] };

/** Only looks at who wrote and who is mentioned, never at the text. */
async function hear({ env }: Dispatch, m: Message) {
  // 0 is a normal message and 19 a reply
  if (m.author.bot || m.webhook_id || ![0, 19].includes(m.type)) return;
  const reply = (body: Component) => post(env, m.channel_id, { ...message(body), message_reference: { message_id: m.id, fail_if_not_exists: false } })
    // The bot can't write in every channel
    .catch((error) => { if (!(error instanceof DiscordError && [403, 404].includes(error.status))) throw error; });

  const back = await env.DB.prepare('DELETE FROM afk WHERE user_id = ? RETURNING at').bind(m.author.id).first<{ at: number }>();
  if (back) await reply(card('welcome', 'Welcome back', `<@${m.author.id}>, you’re no longer away. You left ${when(back.at)}.`));

  const mentioned = (m.mentions ?? []).map((u) => u.id).filter((id) => id !== m.author.id);
  if (!mentioned.length) return;
  // Once per 5 minutes in a channel, so a conversation about someone isn't full of this
  const now = Date.now();
  const { results } = await env.DB.prepare('UPDATE afk SET told_in = ?1, told_at = ?2 WHERE user_id IN (SELECT value FROM json_each(?3)) AND (told_in IS NOT ?1 OR told_at <= ?4) RETURNING user_id, reason, at')
    .bind(m.channel_id, now, JSON.stringify(mentioned), now - PAUSE).all<Away>();
  // More than 5 reasons may not fit in one message
  if (results.length) await reply(card('clock', 'Away right now', results.slice(0, 5).map((a) => `<@${a.user_id}> left ${when(a.at)}.${a.reason ? `\n${quote(a.reason)}` : ''}`).join('\n')));
}

export const afk: Part = {
  id: 'tools',
  on: (s) => s.tools.afk,
  commands: [{
    name: 'afk', description: 'Tell people who mention you that you’re away, until you write again',
    options: [{ type: 3, name: 'reason', description: 'Why are you away? Everyone can see this', max_length: 200 }],
    run: async (use) => {
      const reason = String(use.values.reason ?? '').trim();
      await use.env.DB.prepare('INSERT OR REPLACE INTO afk (user_id, reason, at) VALUES (?, ?, ?)').bind(use.user.id, reason || null, Date.now()).run();
      return say(card('clock', 'Away for now', `<@${use.user.id}> is away.${reason ? `\n${quote(reason)}` : ''}\n-# I’ll tell people who mention them. It ends when they write a message.`));
    },
  }],
  events: { MESSAGE_CREATE: hear },
};
