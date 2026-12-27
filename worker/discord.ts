import type { Env } from './env.ts';

export const API = 'https://discord.com/api/v10';

export class DiscordError extends Error {
  status: number;
  code?: number;
  constructor(what: string, status: number, body: string) {
    super(`${what}: ${status} ${body.slice(0, 500)}`);
    this.status = status;
    try { this.code = JSON.parse(body).code; } catch { /* Not every error is JSON */ }
  }
}

// What Discord told this copy of the Worker for the dashboard. A page there names up to 50 people, and the bot shares Discord's limits with it.
const kept = new Map<string, { at: number; text: string }>();
const FRESH = 10 * 60e3;

/** Calls Discord as the bot. Waits once when Discord asks for a short break, and throws a DiscordError when it refuses. */
export async function discord<T = unknown>(env: Env, method: string, path: string, body?: unknown, reason?: string): Promise<T> {
  if (env.KEEP && method === 'GET') {
    let text = env.KEEP.get(path);
    if (!text) env.KEEP.set(path, (text = look(env, path)));
    // As text, so nobody changes what the next one gets
    return JSON.parse(await text) as T;
  }
  const response = await send(env, method, path, body, reason);
  return (response.status === 204 ? null : await response.json()) as T;
}

/** For the dashboard: names may be some minutes old, and so may the list of channels, but only when Discord asks for a break. */
async function look(env: Env, path: string) {
  const people = path.startsWith('/users/'), channels = path === `/guilds/${env.GUILD_ID}/channels`;
  const found = kept.get(path), known = found && Date.now() - found.at < FRESH ? found.text : undefined;
  if (people && known) return known;
  try {
    const text = await (await send(env, 'GET', path)).text();
    if (kept.size >= 1000) kept.clear();
    if (people || channels) kept.set(path, { at: Date.now(), text });
    return text;
  } catch (error) {
    if (channels && known && (error as DiscordError).status === 429) return known;
    throw error;
  }
}

async function send(env: Env, method: string, path: string, body?: unknown, reason?: string) {
  const init: RequestInit = {
    method,
    headers: {
      authorization: `Bot ${env.DISCORD_BOT_TOKEN}`,
      ...(body !== undefined && !(body instanceof FormData) && { 'content-type': 'application/json' }),
      ...(reason && { 'x-audit-log-reason': encodeURIComponent(reason.slice(0, 120)) }),
    },
    ...(body !== undefined && { body: body instanceof FormData ? body : JSON.stringify(body) }),
  };
  let response = await fetch(API + path, init);
  if (response.status === 429) {
    const wait = Number(response.headers.get('retry-after') ?? 60);
    if (wait <= 5) {
      await new Promise((resolve) => setTimeout(resolve, wait * 1000));
      response = await fetch(API + path, init);
    }
  }
  if (!response.ok) throw new DiscordError(`${method} ${path}`, response.status, await response.text());
  return response;
}

export type Role = { id: string; name: string; position: number; permissions: string; managed: boolean };
export type Guild = { id: string; name: string; owner_id: string; description: string | null; icon: string | null; roles: Role[]; features: string[]; approximate_member_count?: number; approximate_presence_count?: number;
  mfa_level: number; verification_level: number; explicit_content_filter: number; default_message_notifications: number; system_channel_id: string | null; afk_channel_id: string | null; premium_subscription_count?: number };
export type User = { id: string; username: string; global_name?: string | null; avatar?: string | null; bot?: boolean };
export type Member = { user: User; roles: string[]; permissions?: string; joined_at: string; pending?: boolean; communication_disabled_until?: string | null };
export type Channel = { id: string; type: number; parent_id?: string | null; name?: string; topic?: string | null; permission_overwrites?: { id: string; /** 0 for a role, 1 for a member. */ type?: number; allow: string; deny: string }[] };
export type Listed = Channel & { name: string; position: number };
export type Sent = { id: string; channel_id: string };

export const guildOf = (env: Env, counts = false) => discord<Guild>(env, 'GET', `/guilds/${env.GUILD_ID}${counts ? '?with_counts=true' : ''}`);
const CATEGORY = 4, voices = [2, 13];
/** The channels of the server in the order of Discord's own list: by category, and voice channels last in each. */
export async function channelsOf(env: Env) {
  const all = await discord<Listed[]>(env, 'GET', `/guilds/${env.GUILD_ID}/channels`);
  const above = new Map(all.filter((c) => c.type === CATEGORY).map((c) => [c.id, c]));
  // Channels without a category are at the top
  const place = (c: Listed) => { const group = above.get(c.parent_id ?? ''); return [group?.position ?? -1, Number(group?.id ?? 0), voices.includes(c.type) ? 1 : 0, c.position, Number(c.id)]; };
  return all.filter((c) => c.type !== CATEGORY)
    .map((c) => ({ ...c, group: above.get(c.parent_id ?? '')?.name, place: place(c) }))
    .sort((a, b) => { const i = a.place.findIndex((n, at) => n !== b.place[at]); return i < 0 ? 0 : a.place[i] - b.place[i]; });
}
/** Everyone in the server. Discord only allows this with the Server Members Intent. */
export async function membersOf(env: Env): Promise<Member[]> {
  const all: Member[] = [];
  // shortcut: at most 10,000 members, search through Discord instead when the server gets near that
  for (let page = 0; page < 10; page++) {
    const next = await discord<Member[]>(env, 'GET', `/guilds/${env.GUILD_ID}/members?limit=1000&after=${all.at(-1)?.user.id ?? 0}`);
    all.push(...next);
    if (next.length < 1000) break;
  }
  return all;
}
export const memberOf = (env: Env, id: string) => discord<Member>(env, 'GET', `/guilds/${env.GUILD_ID}/members/${id}`);

/** The usernames of these people. The database only has their ids. */
export const namesOf = async (env: Env, ids: (string | null)[]) => new Map(await Promise.all([...new Set(ids)].filter((id): id is string => !!id).map(async (id) =>
  [id, id === env.DISCORD_CLIENT_ID ? 'our bot' : (await discord<User>(env, 'GET', `/users/${id}`).catch(() => null))?.username ?? `User ${id}`] as const)));

/** What someone may do in the whole server. The owner may do everything. */
export const powers = (guild: Guild, user: string, roles: string[]) =>
  (guild.owner_id === user ? 1n << 3n : guild.roles.filter((r) => r.id === guild.id || roles.includes(r.id)).reduce((sum, r) => sum | BigInt(r.permissions), 0n));

/** The place of someone's highest role. */
export const rank = (guild: Guild, roles: string[]) => Math.max(0, ...guild.roles.filter((r) => roles.includes(r.id)).map((r) => r.position));

export const permission = {
  kick: 1n << 1n, ban: 1n << 2n, admin: 1n << 3n, channels: 1n << 4n, server: 1n << 5n, view: 1n << 10n, messages: 1n << 13n,
  roles: 1n << 28n, events: 1n << 33n, threads: 1n << 34n, timeout: 1n << 40n,
};

// Kick, ban, administrator, channels, server, audit log, messages, everyone, voice moderation, nicknames, roles, webhooks, emojis, events, threads, timeout.
export const staff = [1, 2, 3, 4, 5, 7, 13, 17, 22, 23, 24, 27, 28, 29, 30, 33, 34, 40].reduce((all, bit) => all | (1n << BigInt(bit)), 0n);

/** Whether someone counts as staff: by the roles chosen under Access on the dashboard, or by what their roles can do. */
export const onTeam = (guild: Guild, staffRoles: string[], { user, roles }: Member) => !user.bot && (staffRoles.length ? roles.some((r) => staffRoles.includes(r)) : !!(powers(guild, user.id, roles) & staff));

/** Why the bot must not hand out a role by itself, or undefined when it can. */
export async function unsafe(env: Env, roles: string[]) {
  const [guild, me] = await Promise.all([guildOf(env), memberOf(env, env.DISCORD_CLIENT_ID)]);
  const top = rank(guild, me.roles);
  return new Map(roles.flatMap((id) => {
    const role = guild.roles.find((r) => r.id === id);
    const why = !role ? 'it no longer exists' : role.managed || id === env.GUILD_ID ? 'Discord manages it'
      : BigInt(role.permissions) & staff ? 'it has staff permissions' : role.position >= top ? 'it’s above my own role' : undefined;
    return why ? [[id, `I can’t give **${role?.name ?? id}**, because ${why}.`] as const] : [];
  }));
}

export const giveRole = (env: Env, user: string, role: string, reason: string) => discord(env, 'PUT', `/guilds/${env.GUILD_ID}/members/${user}/roles/${role}`, undefined, reason);
export const takeRole = (env: Env, user: string, role: string, reason: string) => discord(env, 'DELETE', `/guilds/${env.GUILD_ID}/members/${user}/roles/${role}`, undefined, reason);
