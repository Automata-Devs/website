import type { FeatureId, Settings } from '../../src/lib/settings.ts';
import { API, discord, DiscordError, permission, type Channel, type Member, type Role, type Sent, type User } from '../discord.ts';
import type { Env } from '../env.ts';
import { card, EPHEMERAL, message, type Component, type Message } from './ui.ts';

type Option = { name: string; type: number; value?: string | number | boolean; focused?: boolean; options?: Option[] };
type Sub = { custom_id: string; value?: string | boolean | null; values?: string[] };
export type Picked = { users?: Record<string, User>; members?: Record<string, Omit<Member, 'user'>>; roles?: Record<string, Role>; messages?: Record<string, { id: string; channel_id: string; content: string; author: User; attachments?: unknown[] }>; attachments?: Record<string, { url: string; filename: string; size: number; content_type?: string }> };
/** What Discord sends when someone uses a command, button, menu or form. */
export type Event = {
  id: string; type: number; token: string; guild_id?: string; channel?: Channel; member?: Member & { permissions: string };
  /** Only in DMs, where there is no member. */
  user?: User;
  data: { name?: string; type?: number; custom_id?: string; target_id?: string; options?: Option[]; values?: string[]; components?: { component?: Sub }[]; resolved?: Picked };
  message?: { id: string; content: string; embeds: object[]; components: Component[]; channel_id: string };
};

/** One use of the bot, with everything a feature needs to answer it. */
export type Use = {
  env: Env; event: Event; settings: Settings; user: User; member: Member & { permissions: string }; channel: string;
  /** Options of a command, or the fields of a form. */
  values: Record<string, unknown>;
  sub?: string;
  /** The parts of the button's id after its name. */
  args: string[];
  picked: Picked;
  can: (needed: bigint) => boolean;
  later: (work: Promise<unknown>) => void;
};
export type Answer = { type: number; data?: Message | object };
export type Handler = (use: Use) => Answer | Promise<Answer>;
export type Dispatch = { env: Env; settings: Settings };

export type Command = { name: string; description?: string; type?: number; options?: object[]; needs?: bigint; run: Handler; complete?: (use: Use, typed: string) => { name: string; value: string }[] | Promise<{ name: string; value: string }[]> };
/** A feature of the bot. The parts of a switched-off feature don't run, and its commands are gone from Discord. */
export type Part = {
  id: FeatureId | 'info' | 'setup';
  on?: (s: Settings) => boolean;
  commands?: Command[];
  /** Buttons, menus and forms, by the first part of their id. */
  actions?: Record<string, Handler>;
  /** Events from the connection to Discord. */
  events?: Record<string, (where: Dispatch, data: never) => Promise<unknown>>;
  /** Work that was planned with plan(). */
  jobs?: Record<string, (where: Dispatch, data: never, job: Job) => Promise<unknown>>;
  /** Runs every 15 minutes. */
  tick?: (where: Dispatch) => Promise<unknown>;
};

/** A problem the person can solve. It is shown to them and nobody else. */
export class Problem extends Error {}

export const say = (components: Component | Component[], notify = {}): Answer => ({ type: 4, data: message(components, notify) });
const quiet = (body: Message): Message => ({ ...body, flags: (body.flags ?? 0) | EPHEMERAL });
export const whisper = (components: Component | Component[]): Answer => ({ type: 4, data: quiet(message(components)) });
export const problem = (why: string) => whisper(card('error', 'That didn’t work', why));
/** Changes the message the button is on. */
export const update = (components: Component | Component[]): Answer => ({ type: 7, data: message(components) });
export const form = (custom_id: string, title: string, components: Component[]): Answer => ({ type: 9, data: { custom_id, title: title.slice(0, 45), components } });

/** Why something failed, for the person who did it. */
export function sentence(error: unknown) {
  if (error instanceof Problem) return error.message;
  console.error(error);
  if (error instanceof DiscordError && error.status === 403) return 'Discord didn’t let me. Check my permissions, and that my role is high enough.';
  if (error instanceof DiscordError && error.status === 404) return 'That no longer exists in Discord.';
  return 'Something went wrong on our side. Try again in a minute.';
}

/**
 * Answers right away and fills in the result, for work that asks Discord something first.
 * "quiet" shows the result only to the person, "public" to everyone, and "update" changes the message the button is on.
 */
export function slow(use: Use, work: () => Promise<Component | Component[]>, how: 'quiet' | 'public' | 'update' = 'quiet'): Answer {
  use.later(work().catch((error) => card('error', 'That didn’t work', sentence(error))).then(async (components) => {
    const response = await fetch(`${API}/webhooks/${use.env.DISCORD_CLIENT_ID}/${use.event.token}/messages/@original`, { method: 'PATCH', headers: { 'content-type': 'application/json' }, body: JSON.stringify(message(components)) });
    if (!response.ok) console.error('answer', response.status, await response.text());
  }));
  return how === 'update' ? { type: 6 } : { type: 5, data: { flags: how === 'public' ? 0 : EPHEMERAL } };
}

export const post = (env: Env, channel: string, body: Message | FormData) => discord<Sent>(env, 'POST', `/channels/${channel}/messages`, body);
export const edit = (env: Env, channel: string, id: string, body: Message) => discord<Sent>(env, 'PATCH', `/channels/${channel}/messages/${id}`, body);

/** Sends a DM. Many people don't accept them, so a no is an answer and not an error. */
export async function dm(env: Env, user: string, body: Message | FormData): Promise<Sent | null> {
  try {
    const { id } = await discord<{ id: string }>(env, 'POST', '/users/@me/channels', { recipient_id: user });
    return await post(env, id, body);
  } catch (error) {
    if (error instanceof DiscordError && [400, 403].includes(error.status)) return null;
    throw error;
  }
}

export type Job = { id: number; kind: string; at: number; user_id: string | null; data: string; attempts: number };
/** Runs a job of a feature at a time, to the minute. */
export const plan = async (env: Env, kind: string, at: number, data: object, user: string | null = null) =>
  (await env.DB.prepare('INSERT INTO jobs (kind, at, user_id, data) VALUES (?, ?, ?, ?) RETURNING id').bind(kind, Math.round(at), user, JSON.stringify(data)).first<{ id: number }>())!.id;

/** Keeps something for an hour, until the person confirms it. */
export const draft = (env: Env, user: string, data: object) => plan(env, 'draft', Date.now() + 3600e3, data, user);
export async function takeDraft<T>(env: Env, user: string, id: string): Promise<T> {
  const found = await env.DB.prepare("DELETE FROM jobs WHERE id = ? AND user_id = ? AND kind = 'draft' RETURNING data").bind(Number(id), user).first<{ data: string }>();
  if (!found) throw new Problem('This is too old. Please start again.');
  return JSON.parse(found.data) as T;
}

export const isStaff = (use: Use) => use.can(permission.server);
