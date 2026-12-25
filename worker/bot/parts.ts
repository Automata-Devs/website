import type { Settings } from '../../src/lib/settings.ts';
import { afk } from './afk.ts';
import { announcements } from './announcements.ts';
import { appeals } from './appeals.ts';
import { applications } from './applications.ts';
import { giveaways } from './giveaways.ts';
import { faq, info } from './info.ts';
import type { Command, Part } from './kit.ts';
import { leave } from './leave.ts';
import { levels } from './levels.ts';
import { log } from './log.ts';
import { agreement, welcome } from './members.ts';
import { moderation } from './moderation.ts';
import { releases } from './releases.ts';
import { reports } from './reports.ts';
import { rolemenu } from './rolemenu.ts';
import { roles } from './roles.ts';
import { security } from './security.ts';
import { setup } from './setup.ts';
import { starboard } from './starboard.ts';
import { suggestions } from './suggestions.ts';
import { tickets } from './tickets.ts';
import { polls, reminders } from './tools.ts';

/** Every feature of the bot. To add one, make a file with a Part and put it here. */
export const parts = (): Part[] => [info, faq, applications, moderation, security, roles, appeals, reports, tickets, leave, suggestions, levels, rolemenu, giveaways, announcements, releases, starboard, welcome, agreement, log, reminders, polls, afk, setup];

export function isOn(part: Part, s: Settings) {
  if (part.on) return part.on(s);
  const feature = s[part.id as keyof Settings] as { on?: boolean } | undefined;
  return feature?.on ?? true;
}

const json = ({ name, description, type = 1, options, needs }: Command) =>
  ({ name, type, contexts: [0], ...(type === 1 && { description, options: options ?? [] }), default_member_permissions: needs ? String(needs) : null });

/** The commands of the features that are switched on, the way Discord wants them. */
export const commandsFor = (s: Settings) => parts().filter((p) => isOn(p, s)).flatMap((p) => p.commands ?? []).map(json);
