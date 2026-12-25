import type { IconName } from '../../src/lib/icons.ts';
import { audit } from '../audit.ts';
import { discord } from '../discord.ts';
import { dm, form, isStaff, post, slow, update, whisper, type Part, type Use } from './kit.ts';
import { button, card, cut, icon, input, label, line, message, plain, quote, row, text, type Component } from './ui.ts';

type Suggestion = { id: number; user_id: string; title: string; text: string; status: string; reason: string | null; decided_by: string | null };
const states = { open: 'Open for votes', planned: 'Planned', done: 'Done', declined: 'Not now' } as const;
const looks: Record<keyof typeof states, IconName> = { open: 'poll', planned: 'event', done: 'success', declined: 'close' };

const find = (use: Use, id: unknown) => use.env.DB.prepare('SELECT * FROM suggestions WHERE id = ?').bind(Number(id)).first<Suggestion>();

async function face(use: Use, s: Suggestion): Promise<Component> {
  const { up, down } = (await use.env.DB.prepare('SELECT COUNT(*) FILTER (WHERE vote = 1) AS up, COUNT(*) FILTER (WHERE vote = -1) AS down FROM votes WHERE suggestion_id = ?').bind(s.id).first<{ up: number; down: number }>())!;
  const state = s.status as keyof typeof states;
  const closed = s.status === 'done' || s.status === 'declined';
  return card('idea', plain(s.title), `${cut(quote(s.text), 2400)}\n-# Suggestion ${s.id} by <@${s.user_id}>`, [
    line(),
    text(`${icon(looks[state])}**${states[state]}**${s.decided_by ? `  ·  <@${s.decided_by}>` : ''}${s.reason ? `\n${quote(s.reason)}` : ''}`),
    row(button(`vote:${s.id}:1`, `Yes, ${up}`, 'good', 'check', closed), button(`vote:${s.id}:-1`, `No, ${down}`, 'bad', 'close', closed), button(`decide:${s.id}`, 'Decide', 'plain', 'gavel')),
  ]);
}

export const suggestions: Part = {
  id: 'suggestions',
  on: (s) => s.suggestions.on && !!s.suggestions.channel,
  commands: [{ name: 'suggest', description: 'Suggest something for the server or a project', run: () => form('suggest', 'Make a suggestion', [
    label('Your idea in a few words', input('title', { max: 80 })),
    label('Tell us more', input('text', { long: true, max: 1500 }), 'What should change, and who does it help?'),
  ]) }],
  actions: {
    suggest: (use) => slow(use, async () => {
      const { channel, thread } = use.settings.suggestions;
      const made = (await use.env.DB.prepare('INSERT INTO suggestions (user_id, title, text, at) VALUES (?, ?, ?, ?) RETURNING *').bind(use.user.id, String(use.values.title).trim(), String(use.values.text).trim(), Date.now()).first<Suggestion>())!;
      const sent = await post(use.env, channel, message(await face(use, made))).catch(async (error) => {
        await use.env.DB.prepare('DELETE FROM suggestions WHERE id = ?').bind(made.id).run();
        throw error;
      });
      if (thread) use.later(discord(use.env, 'POST', `/channels/${channel}/messages/${sent.id}/threads`, { name: cut(made.title, 100), auto_archive_duration: 10080 }).catch((error) => console.error('suggestion thread', error)));
      return card('check', 'Thanks for your idea', `Others can vote on it in <#${channel}>. I’ll message you when staff decide.`);
    }),
    vote: async (use) => {
      const s = await find(use, use.args[0]);
      const vote = use.args[1] === '1' ? 1 : -1;
      if (!s || s.status === 'done' || s.status === 'declined') return whisper(card('error', 'Voting has ended'));
      // The same vote again takes it back
      const undone = await use.env.DB.prepare('DELETE FROM votes WHERE suggestion_id = ? AND user_id = ? AND vote = ?').bind(s.id, use.user.id, vote).run();
      if (!undone.meta.changes) await use.env.DB.prepare('INSERT INTO votes (suggestion_id, user_id, vote) VALUES (?1, ?2, ?3) ON CONFLICT DO UPDATE SET vote = ?3').bind(s.id, use.user.id, vote).run();
      return update(await face(use, s));
    },
    decide: async (use) => {
      if (!isStaff(use)) return whisper(card('lock', 'Staff only', 'You can still vote.'));
      const s = await find(use, use.args[0]);
      if (!s) return whisper(card('error', 'I can’t find this suggestion'));
      return form(`decided:${s.id}`, 'Decide on this suggestion', [
        label('What happens with it?', { type: 21, custom_id: 'status', options: Object.entries(states).map(([value, name]) => ({ value, label: name, ...(value === s.status && { default: true }) })) }),
        label('Why?', input('why', { long: true, max: 500, optional: true }), 'Everyone sees this, and the member gets it in a DM.'),
      ]);
    },
    decided: async (use) => {
      const status = String(use.values.status);
      if (!isStaff(use) || !(status in states)) return whisper(card('lock', 'Staff only'));
      const open = status === 'open';
      const s = await use.env.DB.prepare('UPDATE suggestions SET status = ?, reason = ?, decided_by = ? WHERE id = ? RETURNING *').bind(status, String(use.values.why ?? '').trim() || null, open ? null : use.user.id, Number(use.args[0])).first<Suggestion>();
      if (!s) return whisper(card('error', 'I can’t find this suggestion'));
      use.later(audit(use.env, use.user, 'bot', 'suggestions', `Set “${s.title}” to: ${states[status as keyof typeof states]}`));
      if (!open) use.later(dm(use.env, s.user_id, message(card(looks[status as keyof typeof states], 'News about your suggestion', `**${plain(s.title)}** is now: **${states[status as keyof typeof states]}**${s.reason ? `\n${quote(s.reason)}` : ''}`))).catch((error) => console.error(error)));
      return update(await face(use, s));
    },
  },
};
