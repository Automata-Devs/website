import { permission } from '../discord.ts';
import type { Env } from '../env.ts';
import { readSettings } from '../settings.ts';
import { sentence, whisper, type Answer, type Command, type Event, type Job, type Use } from './kit.ts';
import { decideEdit, rateChat } from './applications.ts';
import { decideReview } from './review.ts';
import { claimSupport } from '../support.ts';
import { rateTicket } from './tickets.ts';
import { isOn, parts } from './parts.ts';
import { loadEmojis, refresh } from './sync.ts';
import { card } from './ui.ts';

type Waiting = { waitUntil(work: Promise<unknown>): void };
const json = (body: unknown) => Response.json(body, { headers: { 'cache-control': 'no-store' } });
const hex = (s: string | null) => Uint8Array.from((s ?? '').match(/../g) ?? [], (h) => parseInt(h, 16));

/** Whether this really comes from Discord, and just now: an old request that someone caught must not run again. */
async function signed(request: Request, env: Env, body: string) {
  const at = request.headers.get('x-signature-timestamp') ?? '';
  const key = await crypto.subtle.importKey('raw', hex(env.DISCORD_PUBLIC_KEY), 'Ed25519', false, ['verify']);
  const valid = await crypto.subtle.verify('Ed25519', key, hex(request.headers.get('x-signature-ed25519')), new TextEncoder().encode(at + body)).catch(() => false);
  return valid && Math.abs(Date.now() / 1000 - Number(at)) < 300;
}

/** Answers a command, button, menu or form. Discord waits 3 seconds. */
async function answer(event: Event, env: Env, ctx: Waiting): Promise<Answer> {
  const { data, member } = event;
  // Buttons that work in DMs: an applicant rates the chat with staff, and a member rates the staff who took their ticket
  if (!event.guild_id && event.user && data.custom_id?.startsWith('chatrate:')) return rateChat(env, event);
  if (!event.guild_id && event.user && data.custom_id?.startsWith('ticketrate:')) return rateTicket(env, event);
  if (!event.guild_id && event.user && /^review-(approve|deny):/.test(data.custom_id ?? '')) return decideReview(env, event, (work) => ctx.waitUntil(work.catch((error) => console.error(error))));
  if (!event.guild_id && event.user && /^edit-(allow|deny):/.test(data.custom_id ?? '')) return decideEdit(env, event, (work) => ctx.waitUntil(work.catch((error) => console.error(error))));
  // Website support stays available when Discord tickets are switched off.
  if (event.guild_id === env.GUILD_ID && event.member && data.custom_id?.startsWith('support-claim:')) return claimSupport(env, event);
  if (event.guild_id !== env.GUILD_ID || !member) return whisper(card('error', 'Not here', 'I only work in the Automata Devs server.'));
  const [settings] = await Promise.all([readSettings(env), loadEmojis(env)]);

  // /giveaway start has its options one level deeper, and /role add all two
  const top = data.options?.[0];
  const first = top?.type === 2 ? top.options?.[0] : top;
  const sub = first?.type === 1 ? first : undefined;
  const options = sub?.options ?? data.options ?? [];
  const [name, ...args] = (data.custom_id ?? '').split(':');
  const permissions = BigInt(member.permissions ?? 0);
  const fields = (data.components ?? []).flatMap((c) => (c.component ? [[c.component.custom_id, c.component.value ?? c.component.values]] : []));
  const use: Use = {
    env, event, settings, member, user: member.user, channel: event.channel?.id ?? event.message?.channel_id ?? '', sub: sub?.name, args, picked: data.resolved ?? {},
    values: Object.fromEntries([...options.map((o) => [o.name, o.value]), ...fields]),
    can: (needed) => !!(permissions & permission.admin) || (permissions & needed) === needed,
    later: (work) => ctx.waitUntil(work.catch((error) => console.error(error))),
  };

  const all = parts();
  if (event.type === 2 || event.type === 4) {
    const part = all.find((p) => p.commands?.some((c) => c.name === data.name));
    const command: Command | undefined = part?.commands!.find((c) => c.name === data.name);
    const ready = part && command && isOn(part, settings) && (!command.needs || use.can(command.needs));
    if (event.type === 4) {
      const typed = String(options.find((o) => o.focused)?.value ?? '');
      return { type: 8, data: { choices: ready && command.complete ? (await command.complete(use, typed)).slice(0, 25) : [] } };
    }
    if (!part || !command || !isOn(part, settings)) return whisper(card('error', 'That’s switched off', 'Staff switched this command off.'));
    if (!ready) return whisper(card('lock', 'You can’t use this', 'You need more permissions in this server.'));
    return command.run(use);
  }
  const part = all.find((p) => p.actions && Object.hasOwn(p.actions, name));
  if (!part) return whisper(card('error', 'I don’t know that button', 'It may be from an older version of me.'));
  if (!isOn(part, settings)) return whisper(card('error', 'That’s switched off', 'Staff switched this off.'));
  return part.actions![name](use);
}

export async function interactions(request: Request, env: Env, ctx: Waiting) {
  const body = await request.text();
  if (!(await signed(request, env, body))) return new Response('Bad signature', { status: 401 });
  const event = JSON.parse(body) as Event;
  if (event.type === 1) return json({ type: 1 });
  try {
    return json(await answer(event, env, ctx));
  } catch (error) {
    if (event.type === 4) return json({ type: 8, data: { choices: [] } });
    return json(whisper(card('error', 'That didn’t work', sentence(error))));
  }
}

const TRIES = 5;
/** Runs what is due. Also when its feature is off: a ban still has to end. */
export async function runJobs(env: Env) {
  const [settings] = await Promise.all([readSettings(env), loadEmojis(env)]);
  const now = Date.now();
  const { results } = await env.DB.prepare('SELECT * FROM jobs WHERE at <= ? ORDER BY at LIMIT 50').bind(now).all<Job>();
  for (const job of results) {
    // Take it for 5 minutes, so two runs at once never do the same thing. If this run dies, the next one tries again
    const mine = await env.DB.prepare('UPDATE jobs SET at = ?, attempts = attempts + 1 WHERE id = ? AND at = ?').bind(now + 5 * 60e3, job.id, job.at).run();
    if (!mine.meta.changes) continue;
    try {
      await parts().find((p) => p.jobs?.[job.kind])?.jobs![job.kind]({ env, settings }, JSON.parse(job.data) as never, job);
    } catch (error) {
      console.error('job', job.kind, job.id, error);
      if (job.attempts + 1 < TRIES) continue;
    }
    await env.DB.prepare('DELETE FROM jobs WHERE id = ?').bind(job.id).run();
  }
}

const DAY = 86400e3;
/** Deletes what the privacy policy (src/app/privacy/page.tsx) says the bot doesn't keep. Change them together. */
async function tidy(env: Env) {
  const now = Date.now();
  const old = (sql: string, days: number) => env.DB.prepare(sql).bind(now - days * DAY);
  await env.DB.batch([
    old('DELETE FROM cases WHERE at < ? AND NOT (kind = \'ban\' AND until > unixepoch() * 1000)', 365),
    env.DB.prepare("DELETE FROM dashboard_log WHERE at < datetime('now', '-90 days')"),
    env.DB.prepare('DELETE FROM appeals WHERE case_id NOT IN (SELECT id FROM cases)'),
    env.DB.prepare("DELETE FROM leaves WHERE ends < date('now', '-90 days')"),
    old('DELETE FROM levels WHERE at < ?', 365),
    old('DELETE FROM afk WHERE at < ?', 90),
    old("DELETE FROM tickets WHERE at < ? AND status = 'closed'", 90),
    env.DB.prepare('DELETE FROM ticket_steps WHERE ticket_id NOT IN (SELECT id FROM tickets)'),
    old("DELETE FROM support_chats WHERE at < ? AND status = 'closed'", 90),
    env.DB.prepare('DELETE FROM support_lines WHERE chat_id NOT IN (SELECT id FROM support_chats)'),
    env.DB.prepare('DELETE FROM support_steps WHERE chat_id NOT IN (SELECT id FROM support_chats)'),
    env.DB.prepare('DELETE FROM chat_questions WHERE application_id NOT IN (SELECT id FROM applications)'),
    env.DB.prepare('DELETE FROM chat_closes WHERE application_id NOT IN (SELECT id FROM applications)'),
    // A decision can come in while the AI still reads
    env.DB.prepare("DELETE FROM bot_state WHERE key LIKE 'review:%' AND substr(key, 8) NOT IN (SELECT id FROM applications WHERE decision IS NULL)"),
    old("DELETE FROM giveaway_entries WHERE giveaway_id IN (SELECT id FROM giveaways WHERE status = 'ended' AND ends_at < ?)", 30),
    old("DELETE FROM giveaways WHERE status = 'ended' AND ends_at < ?", 30),
  ]);
}

/** Every 15 minutes: keeps the bot online and up to date, and lets features look around. */
export async function tick(env: Env) {
  const settings = await readSettings(env).catch(async (error) => {
    // Without the database the bot can still be online
    await env.PRESENCE.get(env.PRESENCE.idFromName('bot')).fetch('https://presence/wake');
    throw error;
  });
  await refresh(env, settings);
  await tidy(env);
  for (const part of parts()) if (part.tick && isOn(part, settings)) await part.tick({ env, settings }).catch((error) => console.error('tick', part.id, error));
}
