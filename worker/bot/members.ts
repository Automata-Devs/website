import type { Settings } from '../../src/lib/settings.ts';
import { giveRole, guildOf, unsafe, type User } from '../discord.ts';
import type { Env } from '../env.ts';
import { signPass } from '../pass.ts';
import { post, Problem, whisper, type Part } from './kit.ts';
import { card, linkButton, message, plain, row } from './ui.ts';

export type Joined = { user: User; roles: string[]; pending?: boolean };

export const welcome: Part = {
  id: 'welcome',
  events: {
    GUILD_MEMBER_ADD: async ({ env, settings: { welcome: s } }, m: Joined) => {
      if (m.user.bot || !s.channel) return;
      const guild = await guildOf(env, true);
      const fill: Record<string, string> = { '{user}': `<@${m.user.id}>`, '{name}': plain(m.user.global_name ?? m.user.username), '{server}': guild.name, '{count}': String(guild.approximate_member_count ?? '') };
      const body = s.message.replace(/\{(user|name|server|count)\}/g, (key) => fill[key]);
      const image = m.user.avatar ? `https://cdn.discordapp.com/avatars/${m.user.id}/${m.user.avatar}.webp?size=256` : undefined;
      await post(env, s.channel, message(card('welcome', `Welcome to ${guild.name}`, body, [], image), { users: [m.user.id] }));
    },
    GUILD_MEMBER_REMOVE: async ({ env, settings: { welcome: s } }, m: Joined) => {
      if (s.leave && s.channel && !m.user.bot) await post(env, s.channel, message(card('welcome', 'Goodbye', `**${plain(m.user.global_name ?? m.user.username)}** left the server.`)));
    },
  },
};

/** How long the link to the bot check works. */
export const LINK_MINUTES = 15;

/** The roles that open the server and that this member doesn’t have yet. Without any missing, they are verified. */
export const missing = ({ welcome }: Settings, roles: string[]) => welcome.roles.filter((r) => !roles.includes(r));

/** Gives a member the roles that open the server. Returns why not, when that can't be done. */
export async function admit(env: Env, settings: Settings, { user, roles }: { user: { id: string }; roles: string[] }): Promise<string | undefined> {
  if (!settings.welcome.roles.length) return 'There are no roles for new members.';
  const add = missing(settings, roles);
  if (!add.length) return;
  const [refused] = (await unsafe(env, add)).values();
  if (refused) return refused;
  for (const r of add) await giveRole(env, user.id, r, 'Agreed to the rules and passed the bot check');
}

/**
 * The button under the rules in Discord. It answers with a personal link to the bot check on the website, and that gives the roles.
 * The roles open the other channels, so it also works while the welcome messages are off: otherwise nobody new could get in.
 */
export const agreement: Part = {
  id: 'welcome',
  on: () => true,
  actions: {
    agree: async ({ env, settings, member, user }) => {
      if (!settings.welcome.roles.length) throw new Problem('There is no role for new members yet. Please tell our staff.');
      if (!missing(settings, member.roles).length) return whisper(card('check', 'You’re already verified', 'The whole server is open to you.'));
      // After the #, so the link never ends up in a log
      const link = `${env.ORIGIN}/verify#${await signPass(env, 'verify', user)}`;
      return whisper(card('shield', 'One last step', `Show us that you’re not a bot, and the rest of the server opens. The link is only for you and works for ${LINK_MINUTES} minutes.`, [row(linkButton(link, 'Verify', 'check'))]));
    },
  },
};
