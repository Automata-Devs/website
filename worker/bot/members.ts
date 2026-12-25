import { giveRole, guildOf, unsafe, type User } from '../discord.ts';
import { post, Problem, slow, type Part } from './kit.ts';
import { card, message, plain } from './ui.ts';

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

/**
 * The button under the rules in Discord. The roles it gives open the other channels,
 * so it also works while the welcome messages are off: otherwise nobody new could get in.
 */
export const agreement: Part = {
  id: 'welcome',
  on: () => true,
  actions: {
    agree: (use) => slow(use, async () => {
      const { roles } = use.settings.welcome;
      if (!roles.length) throw new Problem('There is no role for new members yet. Please tell our staff.');
      const missing = roles.filter((r) => !use.member.roles.includes(r));
      if (!missing.length) return card('check', 'You already agreed', 'The whole server is open to you.');
      const [refused] = (await unsafe(use.env, missing)).values();
      if (refused) throw new Problem(`${refused} Please tell our staff.`);
      for (const r of missing) await giveRole(use.env, use.user.id, r, 'Agreed to the rules');
      return card('check', 'Thanks for agreeing to the rules', 'The rest of the server is open to you now. Have fun!');
    }),
  },
};
