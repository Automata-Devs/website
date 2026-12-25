import { appealable, maxAppeal, type Appeals, type Mine, type Status } from '../../src/lib/appeals.ts';
import type { Settings } from '../../src/lib/settings.ts';
import { born, card, because, button, cut, icon, input, label, line, linkButton, message, quote, row, text, type Component } from './ui.ts';
import { audit } from '../audit.ts';
import { discord, DiscordError, memberOf, namesOf, permission } from '../discord.ts';
import type { Env } from '../env.ts';
import { ready } from '../schema.ts';
import { readSettings } from '../settings.ts';
import { dm, edit, form, post, Problem, slow, type Part } from './kit.ts';
import { byline, record, type Case, type Kind } from './moderation.ts';

type Appeal = { id: number; case_id: number; user_id: string; text: string; status: Status; answer: string | null; decided_by: string | null; at: number; channel_id: string | null; message_id: string | null };
/** An appeal with the case it is about. */
type Full = Appeal & Pick<Case, 'kind' | 'reason' | 'moderator_id' | 'until'> & { case_at: number };
const FULL = 'SELECT a.*, c.kind, c.reason, c.moderator_id, c.until, c.at AS case_at FROM appeals a JOIN cases c ON c.id = a.case_id';
type By = { id: string; username: string };
type May = (needed: bigint) => boolean;

/** Taking something back needs the same permission as doing it. */
const needs: Partial<Record<Kind, bigint>> = { warn: permission.timeout, timeout: permission.timeout, kick: permission.kick, ban: permission.ban };
/** Nobody decides on their own appeal, whatever their permissions are. */
const mayDecide = (by: string, can: May, a: Full) => a.user_id !== by && can(needs[a.kind]!);

/** A ban that someone gave in Discord itself has no case when the bot didn't see it happen. Discord still knows the ban, and for 45 days who gave it. */
async function findBan(env: Env, user: string) {
  const last = await env.DB.prepare("SELECT id, kind FROM cases WHERE user_id = ? AND kind IN ('ban', 'unban') ORDER BY id DESC LIMIT 1").bind(user).first<{ id: number; kind: Kind }>();
  if (last?.kind === 'ban') return;
  const base = `/guilds/${env.GUILD_ID}`;
  const ban = await discord<{ reason: string | null }>(env, 'GET', `${base}/bans/${user}`).catch((error) => { if (error.status !== 404) console.error('ban', error); return null; });
  if (!ban) return;
  const log = await discord<{ audit_log_entries: { id: string; user_id: string | null; target_id: string | null }[] }>(env, 'GET', `${base}/audit-logs?action_type=22&limit=100`).catch((error) => { console.error('ban', error); return null; });
  const entry = log?.audit_log_entries.find((e) => e.target_id === user);
  // Opening the page twice at once must not save it twice
  await env.DB.prepare("INSERT INTO cases (user_id, kind, reason, moderator_id, at) SELECT ?1, 'ban', ?2, ?3, ?4 WHERE NOT EXISTS (SELECT 1 FROM cases WHERE user_id = ?1 AND kind = 'ban' AND id > ?5)")
    .bind(user, ban.reason, entry?.user_id ?? '', entry ? born(entry.id) : 0, last?.id ?? 0).run();
}

/** The moderation of one person, for that person. */
export async function mine(env: Env, me: { id: string; name: string }): Promise<Mine> {
  await ready(env);
  await findBan(env, me.id);
  const { results } = await env.DB.prepare('SELECT c.*, a.text, a.status, a.answer, a.at AS sent FROM cases c LEFT JOIN appeals a ON a.case_id = c.id WHERE c.user_id = ? ORDER BY c.id DESC LIMIT 50').bind(me.id).all<Case & { text: string | null; status: Status; answer: string | null; sent: number }>();
  const shown = results.filter((c) => appealable.includes(c.kind));
  const names = await namesOf(env, shown.map((c) => c.moderator_id));
  return { name: me.name, cases: shown.map((c) => ({
    id: c.id, kind: c.kind, reason: c.reason, by: names.get(c.moderator_id) ?? null, until: c.until, at: c.at || null,
    appeal: c.text === null ? null : { text: c.text, status: c.status, answer: c.answer, at: c.sent },
  })) };
}

/** The appeal as staff see it in Discord, with buttons until someone decides. */
function face(env: Env, a: Full): Component {
  return card('gavel', `Appeal ${a.id}`, `<@${a.user_id}> doesn’t agree with case ${a.case_id}.\n-# ${a.user_id}`, [
    line(), text(`${byline({ ...a, at: a.case_at })}${a.reason ? `\n${cut(quote(a.reason), 500)}` : ''}`),
    line(), text(`-# What they say\n${cut(quote(a.text), 2000)}`),
    ...(a.status === 'open'
      ? [row(button(`appeal:yes:${a.id}`, 'Accept', 'good', 'check'), button(`appeal:no:${a.id}`, 'Deny', 'bad', 'close'), linkButton(`${env.ORIGIN}/dashboard#appeals`, 'Dashboard', 'lock'))]
      : [line(), text(`${icon(a.status === 'accepted' ? 'check' : 'close')}**${a.status === 'accepted' ? 'Accepted' : 'Denied'}** by <@${a.decided_by}>${a.answer ? `\n${cut(quote(a.answer), 700)}` : ''}`)]),
  ]);
}

/** Saves an appeal and shows it to staff. The answer says why it can't, or nothing. */
export async function send(env: Env, user: string, sent: unknown): Promise<'answers' | 'appealed' | undefined> {
  const { id, text: typed } = Object(sent) as Record<string, unknown>;
  const words = typeof typed === 'string' ? typed.trim() : '';
  if (!Number.isSafeInteger(id) || !words || words.length > maxAppeal) return 'answers';
  const settings = await readSettings(env);
  // One statement, so only their own case counts, and only once
  const added = await env.DB.prepare(`INSERT INTO appeals (case_id, user_id, text, at) SELECT id, user_id, ?1, ?2 FROM cases WHERE id = ?3 AND user_id = ?4 AND kind IN (${appealable.map((k) => `'${k}'`)}) ON CONFLICT DO NOTHING RETURNING id`)
    .bind(words, Date.now(), id, user).first<{ id: number }>();
  if (!added) return 'appealed';
  const a = (await env.DB.prepare(`${FULL} WHERE a.id = ?`).bind(added.id).first<Full>())!;
  // Never the case channel by itself: members may be able to read that one. When this fails, the appeal is still on the dashboard
  const channel = settings.moderation.appeals || settings.applications.channel;
  await post(env, channel, message(face(env, a)))
    .then((posted) => env.DB.prepare('UPDATE appeals SET channel_id = ?, message_id = ? WHERE id = ?').bind(channel, posted.id, a.id).run())
    .catch((error) => console.error('appeal', error));
}

export async function appealsFor(env: Env, by: string, can: May, page: number, size: number): Promise<Appeals> {
  const { results } = await env.DB.prepare(`${FULL} ORDER BY a.status <> 'open', a.id DESC LIMIT ? OFFSET ?`).bind(size + 1, page * size).all<Full>();
  const shown = results.slice(0, size);
  const names = await namesOf(env, shown.flatMap((a) => [a.user_id, a.moderator_id, a.decided_by]));
  return { more: results.length > size, appeals: shown.map((a) => ({
    id: a.id, name: names.get(a.user_id)!, text: a.text, status: a.status, answer: a.answer, at: a.at, decider: names.get(a.decided_by ?? '') ?? null, can: mayDecide(by, can, a),
    case: { id: a.case_id, kind: a.kind, reason: a.reason, by: names.get(a.moderator_id) ?? null, until: a.until, at: a.case_at || null },
  })) };
}

/** The open appeal, if this person may decide on it. */
async function open(env: Env, by: string, can: May, id: number) {
  const a = await env.DB.prepare(`${FULL} WHERE a.id = ?`).bind(id).first<Full>();
  if (!a) throw new Problem('This appeal no longer exists.');
  if (a.status !== 'open') throw new Problem('Someone already decided on this appeal.');
  if (a.user_id === by) throw new Problem('This is your own appeal, so someone else has to decide.');
  if (!mayDecide(by, can, a)) throw new Problem('To decide on this you need the permission in Discord to do it yourself, such as Ban Members for a ban.');
  return a;
}

/** Ends what still goes on, and says what changed. Something newer than this case stays. */
async function lift(env: Env, settings: Settings, a: Full, by: By): Promise<string> {
  const base = `/guilds/${env.GUILD_ID}`, audit = `Appeal ${a.id} accepted by ${by.username}`;
  const done = (kind: Kind) => record(env, settings, { user_id: a.user_id, kind, reason: `Appeal ${a.id} was accepted`, moderator_id: by.id, until: null });
  if (a.kind === 'ban') {
    if (await env.DB.prepare("SELECT 1 FROM cases WHERE user_id = ? AND kind = 'ban' AND id > ?").bind(a.user_id, a.case_id).first()) return ' They also have a newer ban, which stays.';
    try { await discord(env, 'DELETE', `${base}/bans/${a.user_id}`, undefined, audit); } catch (error) {
      if (error instanceof DiscordError && error.status === 404) return ' The ban had already ended.';
      throw error;
    }
    await env.DB.prepare("DELETE FROM jobs WHERE kind = 'unban' AND user_id = ?").bind(a.user_id).run();
    await done('unban');
    return ' They’re no longer banned.';
  }
  if (a.kind === 'timeout') {
    const member = await memberOf(env, a.user_id).catch((error) => { if (error.status === 404) return null; throw error; });
    const ends = Date.parse(member?.communication_disabled_until ?? '');
    // Another end time belongs to another timeout
    if (!(ends > Date.now() && Math.abs(ends - (a.until ?? 0)) < 60e3)) return '';
    await discord(env, 'PATCH', `${base}/members/${a.user_id}`, { communication_disabled_until: null }, audit);
    await done('untimeout');
    return ' Their timeout is over.';
  }
  return a.kind === 'warn' ? ' The warning no longer counts.' : ' They can come back with an invite.';
}

/** Decides on an appeal, once, from Discord or the dashboard. The answer is what the person who did it reads. */
export async function decide(env: Env, settings: Settings, by: By, can: May, id: number, accept: boolean, typed?: string) {
  const a = await open(env, by.id, can, id);
  const answer = typed?.trim() || null, status = accept ? 'accepted' : 'denied';
  const { meta } = await env.DB.prepare("UPDATE appeals SET status = ?, answer = ?, decided_by = ? WHERE id = ? AND status = 'open'").bind(status, answer, by.id, id).run();
  if (!meta.changes) throw new Problem('Someone already decided on this appeal.');
  let more = '';
  if (accept) {
    try { more = await lift(env, settings, a, by); } catch (error) {
      // Nothing was lifted, so nothing was decided
      await env.DB.prepare("UPDATE appeals SET status = 'open', answer = NULL, decided_by = NULL WHERE id = ?").bind(id).run();
      throw error;
    }
  }
  const what = { warn: 'warning', timeout: 'timeout', kick: 'kick', ban: 'ban' }[a.kind as string];
  const told = await dm(env, a.user_id, message(accept
    ? card('check', 'Your appeal was accepted', `Staff of **Automata Devs** looked at your ${what} again and took it back.`, because(answer))
    : card('gavel', 'Your appeal was denied', `Staff of **Automata Devs** looked at your ${what} again, and it stays.`, because(answer)))).catch(() => null);
  if (a.message_id) await edit(env, a.channel_id!, a.message_id, message(face(env, { ...a, status, answer, decided_by: by.id }))).catch((error) => console.error('appeal message', error));
  return { user: a.user_id, text: `The appeal of <@${a.user_id}> is **${status}**.${more}${told ? '' : ' I couldn’t DM them, but they can read the answer on the website.'}` };
}

/** The buttons under an appeal. Also works while moderation is switched off, because someone may still be waiting. */
export const appeals: Part = {
  id: 'moderation',
  on: () => true,
  actions: {
    appeal: async (use) => {
      const [how, id] = use.args, accept = how === 'yes';
      if (use.event.type === 5) return slow(use, async () => {
        const done = await decide(use.env, use.settings, use.user, use.can, Number(id), accept, use.values.answer as string | undefined);
        await audit(use.env, use.user, 'appeals', 'Appeals', `${accept ? 'Accepted' : 'Denied'} the one of ${(await namesOf(use.env, [done.user])).get(done.user)}`);
        return card('gavel', 'Decided', done.text);
      });
      await open(use.env, use.user.id, use.can, Number(id));
      return form(`appeal:${how}:${id}`, accept ? 'Accept this appeal' : 'Deny this appeal', [label('Your answer (optional)', input('answer', { long: true, max: 1000, optional: true }), 'They read this in a DM and on the website.')]);
    },
  },
};
