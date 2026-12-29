import { access } from '../../src/lib/dashboard.ts';
import type { IconName } from '../../src/lib/icons.ts';
import { guide, parts } from '../../src/lib/roles.ts';
import { audit } from '../audit.ts';
import { API, discord, DiscordError, giveRole, guildOf, memberOf, namesOf, permission, rank, takeRole, type Guild, type Member, type Role } from '../discord.ts';
import type { Env } from '../env.ts';
import type { Feature } from '../../src/lib/settings.ts';
import { readSettings, readStored } from '../settings.ts';
import { dm, form, post, Problem, sentence, slow, whisper as show, type Answer, type Event, type Part, type Use } from './kit.ts';
import { closeReview } from './review.ts';
import { everyone, loadEmojis } from './sync.ts';
import { because, born, button, card, collapsible, emoji, EPHEMERAL, icon, input, label, line, linkButton, message, plain, quote, row, text, type Component } from './ui.ts';

// Where the staff application starts on the website.
const START = '/staff';
const words = (content: string, components: Component[] = [], extra = {}) => ({ content, components, allowed_mentions: { parse: [] }, ...extra });
const TEAM = 'the **Automata Devs** staff team', MISTAKE = 'If you think this is a mistake, contact a moderator in the server.';
export const applyButton = (env: Env, title = 'Apply again') => row(linkButton(`${env.ORIGIN}${START}`, title, 'apply'));

/** The role of an applicant, with what it does to open and close. */
function aboutRole(env: Env, before: string, name: string): Component[] {
  const r = guide(name);
  return [
    line(),
    text(`-# ${before}\n${icon(r?.icon ?? 'roles')}**${plain(name)}**${r ? `\n${r.about}` : ''}`),
    ...(r ? [collapsible(parts.map(([key, title]) => [title, r[key]!.map((l) => `- ${l}`).join('\n')]))] : []),
    row(linkButton(`${env.ORIGIN}/roles`, 'See all roles', 'roles')),
  ];
}
const no = (why: string) => show(card('error', 'That didn’t work', why));
const unblockRow = (id: string) => [{ type: 1, components: [{ type: 2, style: 2, label: 'Remove from blacklist', custom_id: `unblock:${id}`, ...emoji('check') }] }];

/** Posts a new application in the staff channel. The answers and files are only there, never in the database, so deleting the message deletes them. */
export async function postApplication(env: Env, channel: string, id: string, user: { id: string; username: string }, role: string, fields: object[], files: File[] = []) {
  // Without icons it still has to arrive
  await loadEmojis(env).catch((error) => console.error('icons', error));
  const body = words(`${icon('apply')}New staff application from <@${user.id}>`, [{ type: 1, components: [
    { type: 2, style: 3, label: 'Approve', custom_id: `approve:${id}`, ...emoji('check') },
    { type: 2, style: 4, label: 'Deny', custom_id: `deny:${id}`, ...emoji('close') },
  ] }], { embeds: [{ title: user.username, description: `User ID: ${user.id}`, color: 0xfdf8ed, fields }] });
  const data = new FormData();
  data.append('payload_json', JSON.stringify({ ...body, attachments: files.map(({ name }, id) => ({ id, filename: name })) }));
  files.forEach((file, i) => data.append(`files[${i}]`, file));
  await discord(env, 'POST', `/channels/${channel}/messages`, files.length ? data : body);
  return () => dm(env, user.id, message(card('apply', 'We’ve received your application', `Thanks for applying to ${TEAM}! I’ll message you here when there’s a decision.`, aboutRole(env, 'You applied for', guide(role)!.name))));
}

/** The people who review applications: the server owner, administrators, and roles with access to Applications. */
export async function reviewerIds(env: Env, guild: Guild): Promise<string[]> {
  const [stored, members] = await Promise.all([
    readStored(env, [access] as unknown as Feature[]).catch(() => ({}) as Record<string, unknown>),
    everyone(env).catch(() => [] as Member[]),
  ]);
  const found = (stored as { access?: { applications?: unknown } }).access?.applications;
  const allowed = (Array.isArray(found) ? found : []).filter((item): item is string => typeof item === 'string');
  const admins = guild.roles.filter((role) => BigInt(role.permissions) & permission.admin).map((role) => role.id);
  const ids = (Array.isArray(members) ? members : []).filter((m): m is Member => !!m && !m.user?.bot && (guild.owner_id === m.user?.id || m.roles.some((role) => allowed.includes(role) || admins.includes(role)))).map((m) => m.user.id);
  if (guild.owner_id && !ids.includes(guild.owner_id)) ids.push(guild.owner_id);
  return ids;
}

type StoredPost = { id: string; author: { id: string }; embeds?: { title?: string; description?: string; color?: number; footer?: object; fields?: { name: string; value: string }[] }[] };
/** The message in the staff channel with the answers of an application. */
export async function applicationPost(env: Env, id: string) {
  const row = await env.DB.prepare('SELECT user_id, created_at FROM applications WHERE id = ?').bind(id).first<{ user_id: string; created_at: string }>();
  if (!row) return null;
  const { applications: { channel } } = await readSettings(env);
  const at = Date.parse(`${row.created_at.replace(' ', 'T')}Z`);
  const near = BigInt(at - 1420070400000) << 22n;
  const found = await discord<StoredPost[]>(env, 'GET', `/channels/${channel}/messages?after=${near - (5000n << 22n)}&limit=25`).catch((error) => {
    if (error instanceof DiscordError && error.status < 500) return [];
    throw error;
  });
  const post = found.reverse().find((m) => born(m.id) < at + 60e3 && m.author.id === env.DISCORD_CLIENT_ID && m.embeds?.some((e) => e.description === `User ID: ${row.user_id}`));
  return post && { channel, id: post.id, embeds: post.embeds ?? [] };
}

/** Tells every application reviewer about a request to edit an application, with buttons to answer it. */
export async function askedEdit(env: Env, application: { id: string; user: string; role: string; reason: string }) {
  const guild = await guildOf(env).catch(() => null);
  if (!guild?.owner_id || !Array.isArray(guild.roles)) return 0;
  await loadEmojis(env).catch((error) => console.error('icons', error));
  const ids = await reviewerIds(env, guild).catch((error) => { console.error('edit reviewers', error); return []; });
  let sent = 0;
  for (const id of ids) {
    const body = message(card('apply', 'An applicant wants to edit their application',
      `<@${application.user}> wants to change their application for **${plain(application.role)}**.\n**Why:** ${quote(application.reason)}`, [
        row(button(`edit-allow:${application.id}`, 'Allow one edit', 'good', 'check'), button(`edit-deny:${application.id}`, 'Decline', 'bad', 'close')),
      ]));
    if (await dm(env, id, body).catch(() => null)) sent++;
  }
  return sent;
}

/** Answers a request to edit an application: allows one edit or declines it, and tells the applicant in a DM. */
async function decideEditRow(env: Env, id: string, allow: boolean) {
  const row = await env.DB.prepare('SELECT user_id, decision, edit_asked_at FROM applications WHERE id = ?').bind(id).first<{ user_id: string; decision: string | null; edit_asked_at: number | null }>();
  if (!row) throw new Problem('This application no longer exists.');
  if (row.decision) throw new Problem('Someone already decided on this application.');
  if (!row.edit_asked_at) throw new Problem('They didn’t ask to edit it, or someone already answered.');
  const changed = await env.DB.prepare('UPDATE applications SET edit_allowed = ?, edit_asked_at = NULL, edit_reason = NULL WHERE id = ? AND decision IS NULL AND edit_asked_at IS NOT NULL').bind(allow ? 1 : 0, id).run();
  if (!changed.meta.changes) throw new Problem('Someone already answered this request.');
  return row;
}

const editNote = (env: Env, allow: boolean, user: string) => dm(env, user, allow
  ? message(card('apply', 'You can edit your application', 'Your request was allowed. Open the form below to change your answers once. You can send the edit from there.', [row(linkButton(`${env.ORIGIN}/edit`, 'Edit your application', 'apply'))]))
  : message(card('apply', 'Your edit request', 'A reviewer declined your request to edit your application for now. You can still write to the team in your application chat.'))).catch(() => null);

/** For the dashboard. Answers the request and says how it went. */
export async function settleEdit(env: Env, id: string, allow: boolean) {
  const row = await decideEditRow(env, id, allow);
  const told = await editNote(env, allow, row.user_id);
  return { user: row.user_id, told: !!told };
}

/** For the buttons in the DMs of reviewers. Only the owner, administrators and application reviewers can use them. */
export async function decideEdit(env: Env, event: Event, later: (work: Promise<unknown>) => void): Promise<Answer> {
  const [action, id] = (event.data.custom_id ?? '').split(':');
  const who = event.user;
  const guild = await guildOf(env).catch(() => null);
  if (!who || !id || !guild?.owner_id || !Array.isArray(guild.roles)) return no('Only the owner of the server and application reviewers can answer this.');
  const ids = await reviewerIds(env, guild).catch((): string[] => []);
  if (!ids.includes(who.id)) return no('Only the owner of the server and application reviewers can answer this.');
  const allow = action === 'edit-allow';
  try {
    const row = await decideEditRow(env, id, allow);
    later(editNote(env, allow, row.user_id));
    later(namesOf(env, [row.user_id, who.id]).then((names) => audit(env, who, 'applications', 'Applications', `${allow ? 'Allowed' : 'Declined'} an edit of ${names.get(row.user_id) ?? 'an application'}`)).catch((error) => console.error('edit audit', error)));
    return { type: 7, data: message(card('apply', allow ? 'Edit request allowed' : 'Edit request declined', `${allow ? 'Allowed' : 'Declined'} by <@${who.id}>.`)) };
  } catch (error) {
    return no(sentence(error));
  }
}

/** The buttons under the summary of a closed chat, for the applicant to rate it. */
export const rateRow = (application: string): Component => row(...[1, 2, 3, 4, 5].map((n) => ({ type: 2, style: 2, label: `${n}`, custom_id: `chatrate:${application}:${n}`, ...emoji('star') })));

/** An applicant rates the chat with staff, once. The stars take the place of the buttons. */
export async function rateChat(env: Env, event: Event): Promise<Answer> {
  const [, application, n] = event.data.custom_id!.split(':');
  const rating = Number(n), note = event.message!;
  const rated = Number.isInteger(rating) && rating >= 1 && rating <= 5 && await env.DB.prepare('UPDATE chat_closes SET rating = ? WHERE message_id = ? AND rating IS NULL AND application_id = (SELECT id FROM applications WHERE id = ? AND user_id = ?) RETURNING 1')
    .bind(rating, note.id, application, event.user!.id).first();
  if (!rated) return show(card('error', 'That didn’t work', 'This chat was already rated, or the application is gone.'));
  const summary = note.embeds[0] as { footer?: object } | undefined;
  return { type: 7, data: { content: note.content, components: [], allowed_mentions: { parse: [] }, embeds: summary ? [{ ...summary, footer: { text: `You rated this chat ${'★'.repeat(rating)}${'☆'.repeat(5 - rating)}. Thank you!` } }] : [] } };
}

/** Why the bot can't give or take the role, or undefined when it can. */
const locked = (env: Env, role?: Role) => {
  if (role?.managed || role?.id === env.GUILD_ID) return 'Discord doesn’t let anyone give or take it';
  if (BigInt(role?.permissions ?? -1) & permission.admin) return 'it has Administrator';
};

/** Every approved applicant also gets this role, found by its name. */
export const STAFF_ROLE = 'Automata Staff';
const staffRole = async (env: Env) => (await guildOf(env)).roles.find((r) => r.name.trim().toLowerCase() === STAFF_ROLE.toLowerCase());

/** Whether the role is above the bot's own highest role. */
async function above(env: Env, role: Role) {
  try {
    const check = Promise.all([memberOf(env, env.DISCORD_CLIENT_ID), guildOf(env)]);
    // A form has to be answered within 3 seconds
    const [me, guild] = await Promise.race([check, new Promise<never>((_, fail) => setTimeout(() => fail(new Error('role check is slow')), 1500))]);
    return role.position >= rank(guild, me.roles);
  } catch (error) {
    // Discord refuses such a role itself, and then the staff member gets a note
    console.warn(String(error));
    return false;
  }
}

/** Runs /fire and returns the private answer for the person who used it. */
export async function fire(use: Use): Promise<Component> {
  const { env, values, picked: { users = {}, members = {}, roles = {} } } = use;
  const id = String(values.user), given = values.role as string | undefined, target = `<@${id}>`;
  if (id === use.user.id) throw new Problem('You can’t fire yourself.');
  if (users[id]?.bot) throw new Problem('That’s a bot.');
  if (BigInt(members[id]?.permissions ?? 0) & permission.admin) throw new Problem(`${target} has Administrator, so I won’t touch their roles. Remove them by hand.`);
  const why = given && locked(env, roles[given]);
  if (why) throw new Problem(`I can’t take <@&${given}>, because ${why}.`);

  const current = await env.DB.prepare("SELECT id, decision, role_id FROM applications WHERE user_id = ? AND (decision IS NULL OR (decision <> 'denied' AND decision <> 'fired'))").bind(id).first<{ id: string; decision: string | null; role_id: string | null }>();
  if (current && !current.decision) throw new Problem(`${target} has an open application. Decide on that one first.`);
  const roleId = given ?? (current?.decision === 'approved' ? current.role_id : null);
  // Approved before roles were saved: take them off the team, and leave their roles to the staff
  if (!roleId && current?.decision !== 'approved') throw new Problem(`${target} isn’t on the team as far as I know. To remove them anyway, run the command again and fill in \`role\`.`);

  const reason = (values.reason as string | undefined)?.trim();
  if (roleId) {
    await takeRole(env, id, roleId, `Removed from staff by ${use.user.username}`).catch((error) => {
      // 404: they already left the server
      if (error instanceof DiscordError && error.status === 404) return;
      throw new Problem(`I couldn’t take <@&${roleId}> from ${target}, so I changed nothing. I need the Manage Roles permission, and my own role must be above that role.`);
    });
  }

  // Approving also gave the staff role, so firing takes it too
  const staff = await staffRole(env).catch(() => undefined);
  if (staff && staff.id !== roleId && members[id]?.roles?.includes(staff.id)) await takeRole(env, id, staff.id, `Removed from staff by ${use.user.username}`).catch(console.error);

  const again = values.can_apply_again !== false;
  const status = again ? 'fired' : 'fired_blocked';
  const key = current?.id ?? `fire-${use.event.id}`;
  await (current
    ? env.DB.prepare('UPDATE applications SET decision = ?, decided_by = ? WHERE id = ?').bind(status, use.user.id, key)
    : env.DB.prepare('INSERT INTO applications (decision, decided_by, id, user_id) VALUES (?, ?, ?, ?)').bind(status, use.user.id, key, id)).run();

  const logged = await post(env, use.settings.applications.channel, words(
    `${icon('logout')}${target} was **removed from the team** by <@${use.user.id}>\nRole taken: ${roleId ? `<@&${roleId}>` : 'none'}\nCan apply again: ${again ? 'yes' : 'no'}${reason ? `\n**Reason:** ${reason}` : ''}`,
    again ? [] : unblockRow(key),
  )).catch((error) => { console.error(error); return null; });
  const told = await dm(env, id, message(card('logout', 'You’re no longer on the staff team', `You were removed from ${TEAM}. ${again ? 'You’re welcome to apply again.' : `You can’t apply again. ${MISTAKE}`}`, [
    ...because(reason), ...(again ? [applyButton(env)] : []),
  ]))).catch(() => null);
  const kept = (members[id]?.roles ?? []).map((r) => `<@&${r}>`).join(' ');
  return card('check', 'Off the team', `${target} is off the team.${!roleId && kept ? ` I didn’t take a role, because I don’t know which one was for staff. They still have: ${kept}. Remove the staff role by hand.` : ''}${told ? '' : ' I couldn’t DM them, so please tell them yourself.'}${logged ? '' : ' I couldn’t post this in the staff channel.'}`);
}

/** The name on the application that the button is under. */
const title = (use: Use) => (use.event.message!.embeds[0] as { title?: string } | undefined)?.title ?? 'someone';

/** Approve and deny are a button first and a form after that, with the same id. */
async function decide(use: Use, action: 'approve' | 'deny'): Promise<Answer> {
  const { env, event } = use;
  const id = use.args.join(':');
  if (!use.can(permission.server)) return no('You need the Manage Server permission to decide on applications.');
  // Approving gives a role, so it also takes Administrator or Manage Roles
  if (action === 'approve' && !use.can(permission.roles)) return no('You need the Manage Roles permission to approve, because approving gives a role.');

  if (event.type === 3) {
    return form(`${action}:${id}`, action === 'approve' ? 'Approve application' : 'Deny application', [
      action === 'approve'
        ? label('Role', { type: 6, custom_id: 'role', placeholder: 'Choose a role' }, 'They get this role right away.')
        : label('Can they apply again?', { type: 21, custom_id: 'again', options: [
          { label: 'Yes, they can apply again', value: 'yes', default: true },
          { label: 'No, blacklist them', value: 'no', description: 'They can’t send another application.' },
        ] }),
      label('Reason (optional)', input('reason', { long: true, max: 1000, optional: true }), 'The applicant sees this in their DM.'),
    ]);
  }

  const reason = (use.values.reason as string | undefined)?.trim();
  const roleId = (use.values.role as string[] | undefined)?.[0];
  const role = roleId ? use.picked.roles?.[roleId] : undefined;
  if (action === 'approve') {
    if (!role) return no('Choose a role first.');
    const why = await cannotGive(env, role);
    if (why) return no(`I can’t give **${role.name}**, because ${why}.`);
  }
  // [value]: forms that were opened before the last update still answer with a list
  const status = action === 'approve' ? 'approved' : [use.values.again].flat()[0] === 'no' ? 'blacklisted' : 'denied';
  const done = await settle(env, id, { status, role, reason, by: use.user });
  if (!done) return no('Someone already decided on this application.');
  use.later(audit(env, use.user, 'applications', 'Applications', `${action === 'approve' ? 'Approved' : 'Denied'} ${title(use)}`));
  use.later(closeReview(env, id, `${action === 'approve' ? 'Approved' : 'Denied'} by <@${use.user.id}>.`));
  const note = (content: string) => fetch(`${API}/webhooks/${env.DISCORD_CLIENT_ID}/${event.token}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(words(content, [], { flags: EPHEMERAL })) });
  use.later(done.finish().then((problems) => Promise.all(problems.map(note))));
  return { type: 7, data: { ...done.message, embeds: event.message!.embeds } };
}

export type Decision = { status: 'approved' | 'denied' | 'blacklisted'; role?: Role; reason?: string; by: { id: string; username: string } };

/** Why the bot can't give this role to someone who is approved. */
export const cannotGive = async (env: Env, role: Role) =>
  locked(env, role) ?? ((await above(env, role)) ? 'it’s above my own role. Move my role above it in Server Settings > Roles, or choose another role' : undefined);

/** Decides on an application, once. finish() gives the role, tells the applicant and answers with what went wrong. */
export async function settle(env: Env, id: string, { status, role, reason, by }: Decision) {
  const row = await env.DB.prepare('UPDATE applications SET decision = ?, decided_by = ?, role = ?, role_id = ? WHERE id = ? AND decision IS NULL RETURNING user_id').bind(status, by.id, role?.name ?? null, role?.id ?? null, id).first<{ user_id: string }>();
  if (!row) return null;
  const news = {
    approved: () => card('success', 'You’re on the team!', `Good news! Your application to ${TEAM} was **approved**. The team will contact you with the next steps.`, [...because(reason), ...aboutRole(env, 'Your role', role!.name)]),
    denied: () => card('apply', 'Not this time', `Your application to ${TEAM} wasn’t accepted. It’s not the end of the world! You can improve your answers and apply again.`, [...because(reason), applyButton(env)]),
    blacklisted: () => card('blocked', 'Your application was denied', `You can’t apply to ${TEAM} again. ${MISTAKE}`, because(reason)),
  }[status]();
  const finish = async () => {
    const problems: string[] = [];
    if (role) {
      await giveRole(env, row.user_id, role.id, `Staff application approved by ${by.username}`).catch((error) => {
        console.error(error);
        problems.push(`I couldn’t give <@${row.user_id}> the role <@&${role.id}>. Please give it by hand. I need the Manage Roles permission, and my own role must be above that role in the server settings.`);
      });
    }
    if (status === 'approved') {
      const staff = await staffRole(env).catch((error) => { console.error(error); return undefined; });
      if (!staff) problems.push(`I couldn’t find the **${STAFF_ROLE}** role, so <@${row.user_id}> didn’t get it. Please give it by hand.`);
      else if (staff.id !== role?.id) {
        await giveRole(env, row.user_id, staff.id, `Staff application approved by ${by.username}`).catch((error) => {
          console.error(error);
          problems.push(`I couldn’t give <@${row.user_id}> the role <@&${staff.id}>. Please give it by hand. My own role must be above it in the server settings.`);
        });
      }
    }
    if (!(await dm(env, row.user_id, message(news)).catch(() => null))) problems.push(`I couldn’t DM <@${row.user_id}>. They may have DMs turned off, so please tell them yourself.`);
    return problems;
  };
  const outcome = { approved: `**approved** as <@&${role?.id}>`, denied: '**denied**', blacklisted: '**denied and blacklisted**' }[status];
  return { finish, message: words(`${icon({ approved: 'check', denied: 'close', blacklisted: 'blocked' }[status] as IconName)}Application from <@${row.user_id}> ${outcome} by <@${by.id}>${reason ? `\n**Reason:** ${reason}` : ''}`, status === 'blacklisted' ? unblockRow(id) : []) };
}

export const applications: Part = {
  id: 'applications',
  // Closing the form must not stop staff from deciding on what is already there
  on: () => true,
  commands: [{
    name: 'fire', description: 'Remove someone from the staff team', needs: permission.server | permission.roles,
    options: [
      { type: 6, name: 'user', description: 'Who to remove', required: true },
      { type: 5, name: 'can_apply_again', description: 'Can they apply again? Default: yes' },
      { type: 3, name: 'reason', description: 'They see this in their DM', max_length: 1000 },
      { type: 8, name: 'role', description: 'Role to take away. Only needed if this bot didn’t give it' },
    ],
    run: (use) => slow(use, async () => {
      const answer = await fire(use), id = String(use.values.user);
      await audit(use.env, use.user, 'members', 'Members', `Removed from staff: ${use.picked.users?.[id]?.username ?? `User ${id}`}`);
      return answer;
    }),
  }],
  actions: {
    approve: (use) => decide(use, 'approve'),
    deny: (use) => decide(use, 'deny'),
    unblock: async (use) => {
      if (!use.can(permission.server)) return no('You need the Manage Server permission to decide on applications.');
      const freed = await use.env.DB.prepare("UPDATE applications SET decision = CASE decision WHEN 'fired_blocked' THEN 'fired' ELSE 'denied' END WHERE id = ? AND decision IN ('blacklisted', 'fired_blocked') RETURNING user_id").bind(use.args.join(':')).first<{ user_id: string }>();
      if (freed) use.later(dm(use.env, freed.user_id, message(card('check', 'You can apply again', `You can send a new application to ${TEAM}.`, [applyButton(use.env, 'Apply')]))).catch((error) => console.error(error)));
      if (freed) use.later(namesOf(use.env, [freed.user_id]).then((names) => audit(use.env, use.user, 'applications', 'Applications', `Lets ${names.get(freed.user_id)} apply again`)));
      return freed ? { type: 7, data: words(`${use.event.message!.content}\n${icon('check')}**Removed from the blacklist** by <@${use.user.id}>`, [], { embeds: use.event.message!.embeds }) } : no('This person isn’t on the blacklist anymore.');
    },
  },
};
