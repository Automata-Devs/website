import { audit } from '../audit.ts';
import { discord, DiscordError, permission, type Channel } from '../discord.ts';
import { form, post, Problem, slow, whisper, type Part, type Use } from './kit.ts';
import { button, card, cut, icon, input, label, line, message, quote, row, text, type Component } from './ui.ts';

type Ticket = { id: number; user_id: string; topic: string; thread_id: string | null; claimed_by: string | null; status: string };

const helper = (use: Use) => use.can(permission.server) || use.member.roles.some((r) => use.settings.tickets.roles.includes(r));
const mine = async (use: Use) => {
  const ticket = await use.env.DB.prepare("SELECT * FROM tickets WHERE id = ? AND status = 'open'").bind(Number(use.args[0])).first<Ticket>();
  if (!ticket) throw new Problem('This ticket is already closed.');
  return ticket;
};
const log = async (use: Use, body: Component) => { if (use.settings.tickets.channel) await post(use.env, use.settings.tickets.channel, message(body)).catch((error) => console.error('ticket log', error)); };

const face = (t: Ticket, question: string): Component => card('messages', `Ticket ${t.id}`, `**${t.topic}**  ·  <@${t.user_id}>\n${question}`, [
  line(), text(t.claimed_by ? `${icon('check')}<@${t.claimed_by}> is helping you.` : `${icon('clock')}Someone from our staff will be with you soon. You can already add more details here.`),
  row(button(`ticket-claim:${t.id}`, t.claimed_by ? 'Taken' : 'I’ll take this', 'main', 'check', !!t.claimed_by), button(`ticket-close:${t.id}`, 'Close', 'plain', 'lock')),
]);

async function open(use: Use): Promise<Component> {
  const { env, settings: { tickets: s } } = use;
  if (!s.roles.length) throw new Problem('Tickets aren’t ready yet. Staff still have to choose who answers them.');
  const topic = String(use.values.topic);
  if (!s.topics.includes(topic)) throw new Problem('That topic no longer exists. Please try again.');

  const old = await env.DB.prepare("SELECT * FROM tickets WHERE user_id = ? AND status = 'open'").bind(use.user.id).first<Ticket>();
  if (old?.thread_id) {
    const thread = await discord<Channel & { thread_metadata?: { locked: boolean } }>(env, 'GET', `/channels/${old.thread_id}`).catch((error) => { if (error instanceof DiscordError && error.status === 404) return null; throw error; });
    if (thread && !thread.thread_metadata?.locked) throw new Problem(`You already have an open ticket: <#${old.thread_id}>`);
    // Staff deleted or locked the thread by hand
    await env.DB.prepare("UPDATE tickets SET status = 'closed' WHERE id = ?").bind(old.id).run();
  }
  // One open ticket each, also when someone sends the form twice at once
  const ticket = await env.DB.prepare('INSERT INTO tickets (user_id, topic, at) VALUES (?, ?, ?) ON CONFLICT DO NOTHING RETURNING *').bind(use.user.id, topic, Date.now()).first<Ticket>();
  if (!ticket) throw new Problem('Your ticket is already being opened.');
  try {
    const thread = await discord<{ id: string }>(env, 'POST', `/channels/${use.channel}/threads`, { name: cut(`${ticket.id} · ${use.user.username} · ${topic}`, 100), type: 12, invitable: false, auto_archive_duration: 10080 });
    await env.DB.prepare('UPDATE tickets SET thread_id = ? WHERE id = ?').bind(thread.id, ticket.id).run();
    await discord(env, 'PUT', `/channels/${thread.id}/thread-members/${use.user.id}`);
    await post(env, thread.id, message([face(ticket, quote(String(use.values.question))), text(`-# <@${use.user.id}> ${s.roles.map((r) => `<@&${r}>`).join(' ')}`)], { users: [use.user.id], roles: s.roles }));
    use.later(log(use, card('messages', `Ticket ${ticket.id} was opened`, `<@${use.user.id}>  ·  **${topic}**\n<#${thread.id}>`)));
    return card('check', 'Your ticket is open', `Continue in <#${thread.id}>.`);
  } catch (error) {
    await env.DB.prepare('DELETE FROM tickets WHERE id = ?').bind(ticket.id).run();
    throw error;
  }
}

export const ticketPanel = (title: string, body: string): Component => card('messages', title, body, [row(button('ticket', 'Open a ticket', 'main', 'messages'))]);

export const tickets: Part = {
  id: 'tickets',
  actions: {
    ticket: (use) => form('ticket-open', 'Open a ticket', [
      label('What is it about?', { type: 3, custom_id: 'topic', placeholder: 'Choose a topic', options: use.settings.tickets.topics.map((t) => ({ label: t, value: t })) }),
      label('How can we help?', input('question', { long: true, max: 1500 }), 'Never share a password or token, not even with staff.'),
    ]),
    'ticket-open': (use) => slow(use, () => open(use)),
    'ticket-claim': async (use) => {
      if (!helper(use)) return whisper(card('lock', 'Staff only', 'Someone from our staff takes your ticket here.'));
      const ticket = await use.env.DB.prepare("UPDATE tickets SET claimed_by = ? WHERE id = ? AND status = 'open' AND claimed_by IS NULL RETURNING *").bind(use.user.id, Number(use.args[0])).first<Ticket>();
      if (!ticket) return whisper(card('error', 'Too late', 'Someone else took this ticket, or it’s closed.'));
      use.later(audit(use.env, use.user, 'bot', 'tickets', `Took ticket ${ticket.id}`));
      // Everything below the first two lines of the card is the member's question
      const box = use.event.message!.components[0] as { components: { content?: string }[] };
      const question = (box.components[0].content ?? '').split('\n').slice(2).join('\n');
      return { type: 7, data: message(face(ticket, question)) };
    },
    'ticket-close': async (use) => {
      const ticket = await mine(use);
      if (ticket.user_id !== use.user.id && !helper(use)) return whisper(card('lock', 'This isn’t your ticket'));
      return form(`ticket-closed:${ticket.id}`, 'Close this ticket', [label('How did it end?', input('why', { long: true, max: 500, optional: true }), 'Optional. Everyone in the ticket sees it.')]);
    },
    'ticket-closed': (use) => slow(use, async () => {
      const ticket = await mine(use);
      if (ticket.user_id !== use.user.id && !helper(use)) throw new Problem('This isn’t your ticket.');
      const { meta } = await use.env.DB.prepare("UPDATE tickets SET status = 'closed' WHERE id = ? AND status = 'open'").bind(ticket.id).run();
      if (!meta.changes) throw new Problem('This ticket is already closed.');
      if (ticket.user_id !== use.user.id) await audit(use.env, use.user, 'bot', 'tickets', `Closed ticket ${ticket.id}`);
      const why = String(use.values.why ?? '').trim();
      const body = `Closed by <@${use.user.id}>.${why ? `\n${quote(why)}` : ''}`;
      await post(use.env, ticket.thread_id!, message(card('lock', `Ticket ${ticket.id} is closed`, body)));
      await log(use, card('lock', `Ticket ${ticket.id} was closed`, `<@${ticket.user_id}>  ·  **${ticket.topic}**\n${body}\n<#${ticket.thread_id}>`));
      use.later(discord(use.env, 'PATCH', `/channels/${ticket.thread_id}`, { locked: true, archived: true }).catch((error) => console.error('ticket lock', error)));
      return card('check', 'Ticket closed', 'You can open a new one at any time.');
    }),
  },
};
