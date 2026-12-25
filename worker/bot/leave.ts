import { access } from '../../src/lib/dashboard.ts';
import { addDays, dayName, daysProblem, isDay, kinds, lasts, maxLeave, period, reach, readLeave, today, type Leave, type LeaveList, type MyLeave } from '../../src/lib/leave.ts';
import type { Feature, Settings } from '../../src/lib/settings.ts';
import { audit } from '../audit.ts';
import { discord, guildOf, memberOf, namesOf, onTeam, permission, powers, type Guild, type Member } from '../discord.ts';
import type { Env } from '../env.ts';
import { ready } from '../schema.ts';
import { readSettings, readStored } from '../settings.ts';
import { dm, edit, form, post, Problem, slow, type Part, type Use } from './kit.ts';
import { button, card, cut, icon, input, label, line, linkButton, message, quote, row, text, type Component } from './ui.ts';

type Row = Leave & { user_id: string; decided_by: string | null; channel_id: string | null; message_id: string | null };
/** Someone in the server, with the settings that say who is staff and who decides. */
export type Who = { guild: Guild; member: Member; access: Record<string, string[]> };

export async function whoIs(env: Env, member: Member): Promise<Who> {
  const [guild, stored] = await Promise.all([guildOf(env), readStored(env, [access as unknown as Feature])]);
  return { guild, member, access: stored.access as Who['access'] };
}
const isAdmin = ({ guild, member }: Who) => !!(powers(guild, member.user.id, member.roles) & permission.admin);
export const mayAsk = (who: Who) => isAdmin(who) || onTeam(who.guild, who.access.staff, who.member);
/** Administrators, and the roles they chose under Access. Nobody decides on their own request, except the owner: nobody is above them. */
const mayDecide = (who: Who, l: Pick<Row, 'user_id'>) => (isAdmin(who) || who.member.roles.some((r) => who.access.leave.includes(r))) && (l.user_id !== who.member.user.id || who.guild.owner_id === l.user_id);

const facts = (l: Leave): Component => text([
  `${icon('event')}**${period(l)}**  ·  ${lasts(l)}`, `${icon('question')}${l.kind}`, `${icon('messages')}Can we reach them? ${l.reach}`,
  ...(l.text ? [cut(quote(l.text), 2000)] : []),
].join('\n'));

/** The request as staff see it in Discord, with buttons until someone decides. */
const face = (env: Env, l: Row): Component => card('event', `Leave request ${l.id}`, `<@${l.user_id}> asks for leave.`, [
  line(), facts(l),
  ...(l.status === 'open'
    ? [row(button(`loa:yes:${l.id}`, 'Approve', 'good', 'check'), button(`loa:no:${l.id}`, 'Deny', 'bad', 'close'), linkButton(`${env.ORIGIN}/dashboard#leave`, 'Dashboard', 'lock'))]
    : [line(), text(`${icon(l.status === 'approved' ? 'check' : 'close')}**${l.status === 'approved' ? 'Approved' : 'Denied'}** by <@${l.decided_by}>${l.answer ? `\n${cut(quote(l.answer), 700)}` : ''}`)]),
]);

/** Saves a request and shows it to whoever decides. Nothing means that they already have an open one. */
export async function request(env: Env, settings: Settings, user: string, r: NonNullable<ReturnType<typeof readLeave>>): Promise<number | undefined> {
  // The index leaves_open makes sure there is one open request each
  const l = await env.DB.prepare('INSERT INTO leaves (user_id, starts, ends, kind, reach, text, at) VALUES (?, ?, ?, ?, ?, ?, ?) ON CONFLICT DO NOTHING RETURNING *')
    .bind(user, r.starts, r.ends, r.kind, r.reach, r.text, Date.now()).first<Row>();
  if (!l) return;
  const channel = settings.leave.channel || settings.applications.channel;
  // When this fails, the request is still on the dashboard
  await post(env, channel, message(face(env, l)))
    .then((posted) => env.DB.prepare('UPDATE leaves SET channel_id = ?, message_id = ? WHERE id = ?').bind(channel, posted.id, l.id).run())
    .catch((error) => console.error('leave', error));
  return l.id;
}

/** Takes back an open request, also in Discord. */
export async function withdraw(env: Env, user: string, id: number) {
  const l = await env.DB.prepare("DELETE FROM leaves WHERE id = ? AND user_id = ? AND status = 'open' RETURNING *").bind(id, user).first<Row>();
  if (l?.message_id) await discord(env, 'DELETE', `/channels/${l.channel_id}/messages/${l.message_id}`).catch((error) => console.error('withdrawn leave', error));
  return !!l;
}

const shown = ({ id, starts, ends, kind, reach, text, status, answer, at }: Row): Leave => ({ id, starts, ends, kind, reach, text, status, answer, at });

/** The page of one person, with their own requests. */
export async function myLeave(env: Env, me: { id: string; name: string }): Promise<MyLeave> {
  await ready(env);
  const member = await memberOf(env, me.id).catch((error) => { if (error.status === 404) return null; throw error; });
  if (!member || !mayAsk(await whoIs(env, member))) return { name: me.name, staff: false, on: false, leave: [] };
  const [settings, { results }] = await Promise.all([readSettings(env), env.DB.prepare('SELECT * FROM leaves WHERE user_id = ? ORDER BY id DESC LIMIT 50').bind(me.id).all<Row>()]);
  return { name: me.name, staff: true, on: settings.leave.on, leave: results.map(shown) };
}

export async function leaveFor(env: Env, who: Who, page: number, size: number): Promise<LeaveList> {
  const { results } = await env.DB.prepare("SELECT * FROM leaves ORDER BY status <> 'open', id DESC LIMIT ? OFFSET ?").bind(size + 1, page * size).all<Row>();
  const some = results.slice(0, size);
  const names = await namesOf(env, some.flatMap((l) => [l.user_id, l.decided_by]));
  return { more: results.length > size, leave: some.map((l) => ({ ...shown(l), name: names.get(l.user_id)!, decider: names.get(l.decided_by ?? '') ?? null, can: mayDecide(who, l) })) };
}

/** The open request, if this person may decide on it. */
async function open(env: Env, who: Who, id: number) {
  const l = await env.DB.prepare('SELECT * FROM leaves WHERE id = ?').bind(id).first<Row>();
  if (!l) throw new Problem('This request no longer exists. They may have withdrawn it.');
  if (l.status !== 'open') throw new Problem('Someone already decided on this request.');
  if (!mayDecide(who, l)) throw new Problem(l.user_id === who.member.user.id ? 'This is your own request, so someone else has to decide.' : 'Only administrators, and roles they chose for this on the dashboard, can decide on leave.');
  return l;
}

/** Decides on a request, once, from Discord or the dashboard. The answer is what the person who did it reads. */
export async function decideLeave(env: Env, who: Who, id: number, approve: boolean, typed?: string) {
  const l = await open(env, who, id);
  const status = approve ? 'approved' : 'denied', answer = typed?.trim() || null, by = who.member.user.id;
  const { meta } = await env.DB.prepare("UPDATE leaves SET status = ?, answer = ?, decided_by = ? WHERE id = ? AND status = 'open'").bind(status, answer, by, id).run();
  if (!meta.changes) throw new Problem('Someone already decided on this request.');
  const told = await dm(env, l.user_id, message(card(approve ? 'check' : 'close', `Your leave was ${status}`, `**${period(l)}**  ·  ${lasts(l)}`, answer ? [text(`-# Answer\n${quote(answer)}`)] : []))).catch(() => null);
  if (l.message_id) await edit(env, l.channel_id!, l.message_id, message(face(env, { ...l, status, answer, decided_by: by }))).catch((error) => console.error('leave message', error));
  return { user: l.user_id, status, text: `The leave of <@${l.user_id}> is **${status}**.${told ? '' : ' I couldn’t DM them, but they can read the answer on the website.'}` };
}

/** Days that fit what someone typed, such as "28 dec", "2026-12-28" or "2 weeks". Without `from` it is about the first day, and with it about the last one. */
export function daysLike(typed: string, from?: string): { name: string; value: string }[] {
  const start = from ?? today(), usual = [1, 2, 3, 4, 5, 6, 7, 10, 14, 21, 28, 42, 56, 90];
  const all = Array.from({ length: 365 }, (_, i) => {
    const value = addDays(start, i);
    const name = from ? `${lasts({ starts: from, ends: value })}, until ${dayName(value)}` : `${['Today, ', 'Tomorrow, '][i] ?? ''}${dayName(value)}`;
    return { name, value };
  });
  const words = typed.toLowerCase().split(/[\s,]+/).filter(Boolean);
  if (!words.length) return from ? usual.map((n) => all[n - 1]) : all.slice(0, 25);
  const [, n, unit] = (from && typed.toLowerCase().match(/^\s*(\d+)\s*(d|w)[a-z]*\s*$/)) || [];
  const last = Number(n) * (unit === 'w' ? 7 : 1);
  if (n) return last ? all.slice(last - 1, last) : [];
  const fits = (whole: boolean) => all.filter(({ name, value }) => {
    const parts = [...name.toLowerCase().split(/[\s,]+/), value, `${Number(value.slice(8))}/${Number(value.slice(5, 7))}`];
    return words.every((word) => parts.some((part) => (whole && /^\d+$/.test(word) ? part === word : part.startsWith(word))));
  });
  // "2 jan" is the 2nd, and not also the 20th
  const whole = fits(true);
  return whole.length ? whole : fits(false);
}
/** A day from the list, or typed so that it can only be one. */
const dayOf = (typed: unknown, from?: string) => {
  if (isDay(typed)) return typed;
  const found = daysLike(String(typed ?? ''), from);
  return found.length === 1 ? found[0].value : undefined;
};

const staffOnly = async (use: Use) => { if (!mayAsk(await whoIs(use.env, use.member))) throw new Problem('Only staff can ask for leave.'); };
const page = (use: Use) => linkButton(`${use.env.ORIGIN}/leave`, 'Your leave', 'event');

export const leave: Part = {
  id: 'leave',
  commands: [{
    name: 'loa', description: 'Leave of absence for staff',
    options: [{ type: 1, name: 'request', description: 'Ask for time off from the staff team', options: [
      { type: 3, name: 'from', description: 'Your first day off. Choose one, or type a date such as 28 December', required: true, autocomplete: true },
      { type: 3, name: 'until', description: 'Your last day off. Choose one, or type a length such as 2 weeks', required: true, autocomplete: true },
    ] }],
    complete: (use, typed) => {
      const until = use.event.data.options?.[0].options?.find((o) => o.focused)?.name === 'until';
      return daysLike(typed, until ? dayOf(use.values.from) ?? today() : undefined);
    },
    run: async (use) => {
      await staffOnly(use);
      const starts = dayOf(use.values.from), ends = starts && dayOf(use.values.until, starts);
      const wrong = daysProblem({ starts, ends });
      if (wrong) throw new Problem(starts && ends ? wrong : `I don’t know which day you mean by “${cut(String(starts ? use.values.until : use.values.from), 50)}”. Choose one from the list that opens while you type.`);
      return form(`loa-send:${starts}:${ends}`, `Leave for ${lasts({ starts: starts!, ends: ends! })}`, [
        text(`${icon('event')}**${period({ starts: starts!, ends: ends! })}**`),
        label('Why do you need leave?', { type: 3, custom_id: 'kind', placeholder: 'Choose a reason', options: kinds.map((k) => ({ label: k, value: k })) }),
        label('Can we reach you?', { type: 21, custom_id: 'reach', options: reach.map((r) => ({ label: r, value: r })) }),
        label('Anything else? (optional)', input('text', { long: true, max: maxLeave, optional: true }), 'Other staff may read this, so leave out private things such as your health.'),
      ]);
    },
  }],
  actions: {
    'loa-send': (use) => slow(use, async () => {
      await staffOnly(use);
      const [starts, ends] = use.args, { kind, reach, text: typed } = use.values;
      const r = readLeave({ starts, ends, kind: [kind].flat()[0], reach, text: typed ?? '' });
      if (!r) throw new Problem('Something in the form isn’t right. Use `/loa request` again.');
      const id = await request(use.env, use.settings, use.user.id, r);
      if (!id) return card('error', 'You already have an open request', 'Wait for the answer, or withdraw it on the website and send a new one.', [row(page(use))]);
      return card('event', 'Request sent', `**${period(r)}**  ·  ${lasts(r)}\nYou get a DM when there’s an answer.`, [row(button(`loa-withdraw:${id}`, 'Withdraw', 'plain', 'trash'), page(use))]);
    }),
    'loa-withdraw': (use) => slow(use, async () => {
      if (!await withdraw(use.env, use.user.id, Number(use.args[0]))) throw new Problem('There’s already an answer to this request, or it’s gone.');
      return card('event', 'Request withdrawn', 'You can send a new one with `/loa request`.');
    }, 'update'),
    loa: async (use) => {
      const [how, id] = use.args, approve = how === 'yes', who = await whoIs(use.env, use.member);
      if (use.event.type === 5) return slow(use, async () => {
        const done = await decideLeave(use.env, who, Number(id), approve, use.values.answer as string | undefined);
        await audit(use.env, use.user, 'leave', 'Leave', `${approve ? 'Approved' : 'Denied'} the request of ${(await namesOf(use.env, [done.user])).get(done.user)}`);
        return card('event', 'Decided', done.text);
      });
      await open(use.env, who, Number(id));
      return form(`loa:${how}:${id}`, approve ? 'Approve this leave' : 'Deny this leave', [label('Your answer (optional)', input('answer', { long: true, max: 1000, optional: true }), 'They read this in a DM and on the website.')]);
    },
  },
};
