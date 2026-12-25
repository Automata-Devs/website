import type { Settings } from '../../src/lib/settings.ts';
import { audit } from '../audit.ts';
import { DiscordError, giveRole, permission, powers, rank, staff, unsafe, type Role } from '../discord.ts';
import type { Env } from '../env.ts';
import { cannotGive } from './applications.ts';
import { dm, draft, plan, Problem, sentence, slow, takeDraft, type Part, type Use } from './kit.ts';
import { whoIs } from './leave.ts';
import { missing } from './members.ts';
import { everyone } from './sync.ts';
import { button, card, message, plain, row, type Component } from './ui.ts';

/** Giving a role to everyone, or only to who isn’t verified yet. `after` is the last member who had their turn. */
type Round = { role: string; unverified: boolean; name: string; by: { id: string; username: string }; after: string; given: number };
/** How long one round may last, in ms. Cloudflare stops the work after an answer at 30 seconds, and another run takes over a job after 5 minutes. */
const FIRST = 15e3, NEXT = 60e3;

const count = (n: number) => `${n} member${n === 1 ? '' : 's'}`;

/** The role, if this person may give it to one member, or to everyone. */
async function givable(use: Use, id: string, all: boolean): Promise<Role> {
  const { env, member, user, settings } = use;
  const { guild, access } = await whoIs(env, member);
  const role = guild.roles.find((r) => r.id === id);
  if (!role) throw new Problem('That role no longer exists.');
  const isOwner = guild.owner_id === user.id;
  const mine = powers(guild, user.id, member.roles), theirs = BigInt(role.permissions);
  if (!(mine & permission.admin)) {
    // Not use.can(): in one channel, the same permission only means changing who sees that channel
    if (!(mine & permission.roles)) throw new Problem('You need the Manage Roles permission in the whole server.');
    if (theirs & (staff | permission.admin) & ~mine) throw new Problem(`**${plain(role.name)}** has staff permissions that you don’t have yourself.`);
  }
  if (!isOwner && role.position >= rank(guild, member.roles)) throw new Problem('You can only give roles below your own highest role.');
  if (!all) {
    const why = await cannotGive(env, role);
    if (why) throw new Problem(`I can’t give **${plain(role.name)}**, because ${why}.`);
    return role;
  }
  const [refused] = (await unsafe(env, [id])).values();
  if (refused) throw new Problem(refused);
  if (settings.welcome.roles.includes(id)) throw new Problem(`**${plain(role.name)}** is for people who passed the bot check, so I don’t give it to everyone. You can still give it to one member.`);
  if ([...Object.values(access).flat(), ...settings.tickets.roles].includes(id)) throw new Problem(`**${plain(role.name)}** is a staff role on the dashboard, so I don’t give it to everyone.`);
  return role;
}

const without = async (env: Env, s: Settings, role: string, unverified: boolean) => (await everyone(env)).filter((m) => !m.user.bot && !m.roles.includes(role) && (!unverified || missing(s, m.roles).length));

/** Gives the role to members until the time is up, and plans the rest. */
async function round(env: Env, s: Settings, r: Round, time: number): Promise<{ given: number; left: number }> {
  const stop = Date.now() + time;
  const people = (await without(env, s, r.role, r.unverified)).map((m) => m.user.id).filter((id) => BigInt(id) > BigInt(r.after)).sort((a, b) => (BigInt(a) < BigInt(b) ? -1 : 1));
  let { after, given } = r, done = 0;
  for (const id of people) {
    if (Date.now() >= stop) break;
    try {
      await giveRole(env, id, r.role, `/role add ${r.unverified ? 'unverified' : 'all'} by ${r.by.username}`);
      given++;
    } catch (error) {
      // Discord wants a longer break, so the rest comes later
      if (error instanceof DiscordError && error.status === 429) break;
      // 10007: they left in the meantime
      if (!(error instanceof DiscordError && error.code === 10007)) throw error;
    }
    after = id;
    done++;
  }
  const left = people.length - done;
  if (left) await plan(env, 'role-all', Date.now(), { ...r, after, given } satisfies Round, r.by.id);
  return { given, left };
}

const finished = (role: string, given: number) => card('check', 'Role added', `I gave ${role} to ${count(given)}.`);

async function addOne(use: Use): Promise<Component> {
  const { env, picked, values } = use, target = String(values.user);
  const member = picked.members?.[target];
  if (!member) throw new Problem('They aren’t in this server.');
  const role = await givable(use, String(values.role), false);
  if (member.roles.includes(role.id)) throw new Problem(`<@${target}> already has <@&${role.id}>.`);
  await giveRole(env, target, role.id, `/role add by ${use.user.username}`);
  await audit(env, use.user, 'members', 'Members', `Gave ${role.name}, ${picked.users?.[target]?.username ?? `User ${target}`}`);
  return card('check', 'Role added', `<@${target}> now has <@&${role.id}>.`);
}

async function askAll(use: Use, unverified: boolean): Promise<Component> {
  if (unverified && !use.settings.welcome.roles.length) throw new Problem('I can’t tell who is verified, because there are no “Roles for new members” in the Welcome settings.');
  const role = await givable(use, String(use.values.role), true);
  const n = (await without(use.env, use.settings, role.id, unverified)).length;
  if (!n) throw new Problem(unverified ? `There’s nobody who isn’t verified and doesn’t have <@&${role.id}>.` : `Everyone already has <@&${role.id}>.`);
  const id = await draft(use.env, use.user.id, { role: role.id, unverified });
  return card('roles', `Give it to ${count(n)}?`, `${unverified ? 'Everyone who isn’t verified and doesn’t have' : 'Everyone without'} <@&${role.id}> gets it, except bots. I can’t take it back from everyone at once.`, [row(button(`role-all:${id}`, `Give it to ${count(n)}`, 'main', 'check'))]);
}

/** /role add: gives a role to one member, to everyone, or to everyone who isn’t verified. Part of moderation, so it goes on and off with it. */
export const roles: Part = {
  id: 'moderation',
  commands: [{
    name: 'role', description: 'Give a role to one member or to everyone', needs: permission.roles,
    options: [{ type: 2, name: 'add', description: 'Give a role', options: [
      { type: 1, name: 'all', description: 'Give a role to everyone in the server', options: [{ type: 8, name: 'role', description: 'Which role?', required: true }] },
      { type: 1, name: 'unverified', description: 'Give a role to everyone who joined but isn’t verified yet', options: [{ type: 8, name: 'role', description: 'Which role?', required: true }] },
      { type: 1, name: 'user', description: 'Give a role to one member', options: [{ type: 6, name: 'user', description: 'Who?', required: true }, { type: 8, name: 'role', description: 'Which role?', required: true }] },
    ] }],
    run: (use) => slow(use, () => (use.sub === 'user' ? addOne(use) : askAll(use, use.sub === 'unverified'))),
  }],
  actions: {
    'role-all': (use) => slow(use, async () => {
      const { env, user, settings } = use;
      // Taken once, so a second click does nothing
      const { role: id, unverified } = await takeDraft<{ role: string; unverified: boolean }>(env, user.id, use.args[0]);
      const role = await givable(use, id, true);
      await audit(env, user, 'members', 'Members', `Gave ${role.name} to everyone${unverified ? ' who isn’t verified' : ''}`);
      const { given, left } = await round(env, settings, { role: id, unverified, name: role.name, by: { id: user.id, username: user.username }, after: '0', given: 0 }, FIRST);
      return left ? card('clock', 'I’m on it', `${count(given)} got <@&${id}>, and ${left} more will get it in the next minutes. I’ll send you a DM when it’s done.`) : finished(`<@&${id}>`, given);
    }, 'update'),
  },
  jobs: {
    'role-all': async ({ env, settings }, r: Round) => {
      let answer: Component;
      try {
        // Someone may have given the role staff permissions since
        const [refused] = (await unsafe(env, [r.role])).values();
        if (refused) throw new Problem(refused);
        const { given, left } = await round(env, settings, r, NEXT);
        if (left) return;
        answer = finished(`**${plain(r.name)}**`, given);
      } catch (error) {
        answer = card('error', `Not everyone got ${plain(r.name)}`, `${sentence(error)} Use \`/role add ${r.unverified ? 'unverified' : 'all'}\` again for the rest.`);
      }
      await dm(env, r.by.id, message(answer));
    },
  },
};
