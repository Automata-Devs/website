import { DiscordError } from '../discord.ts';
import type { Env } from '../env.ts';
import { readSettings, type Result } from '../settings.ts';
import { post } from './kit.ts';
import { rolePanel } from './rolemenu.ts';
import { ticketPanel } from './tickets.ts';
import { loadEmojis } from './sync.ts';
import { message } from './ui.ts';

export type Panel = 'tickets' | 'rolemenu';

/** Posts the message with the ticket button or the role menu. The error is a sentence for the person. */
export async function postPanel(env: Env, panel: Panel, channel: string): Promise<Result> {
  const [settings] = await Promise.all([readSettings(env), loadEmojis(env)]);
  const s = settings[panel];
  if (!s?.on) return { error: 'Switch this feature on first.' };
  if (!s.roles.length) return { error: panel === 'tickets' ? 'Choose the roles that answer tickets first.' : 'Add roles to the menu first.' };
  try {
    await post(env, channel, message(panel === 'tickets' ? ticketPanel(s.title, s.text) : rolePanel(s.title, s.text)));
    return { ok: true };
  } catch (error) {
    console.error('panel', error);
    return { error: error instanceof DiscordError && error.status < 500 ? 'I can’t write in that channel. Give me permission to see it and send messages there.' : 'Discord didn’t answer. Try again in a minute.' };
  }
}
