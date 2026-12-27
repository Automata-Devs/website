import type { DurableObjectState, WebSocket as Socket } from '@cloudflare/workers-types';
import type { Settings } from '../../src/lib/settings.ts';
import { guildOf } from '../discord.ts';
import type { Env } from '../env.ts';
import { typingTag, watch, type News } from '../live.ts';
import { readSettings } from '../settings.ts';
import { isOn, parts } from './parts.ts';
import { loadEmojis, type Connection } from './sync.ts';

type Session = { id: string; url: string; seq: number; intents?: number };
type State = { key?: string; interval: number; acked: boolean; failures: number; session?: Session; wanted?: Connection; since?: number; closed?: number };
/** A reconnect shorter than this doesn't count as being offline on the status page. */
const BLIP = 120e3;
const plain: Connection = { intents: 0, presence: { since: null, activities: [], status: 'online', afk: false } };
/** How long the settings are remembered between events. A change on the dashboard makes it forget them at once. */
const REMEMBER = 60e3;

/** What staff change in Discord itself and the dashboard shows. */
const seen = /^(GUILD_(MEMBER|BAN|ROLE|UPDATE)|CHANNEL_(CREATE|UPDATE|DELETE)|AUTO_MODERATION_RULE)/;
/** One person's open pages. More than this only happens by mistake. */
const PAGES = 10;

/**
 * The bot's connection to Discord: shows it as online and hears what happens in the server.
 * Refract's relay holds the connection, so this object can sleep between events and heartbeats.
 * Open dashboards are connected too, and hear that something changed.
 */
export class Presence {
  ctx: DurableObjectState;
  env: Env;
  known?: { settings: Settings; at: number };

  constructor(ctx: DurableObjectState, env: Env) {
    this.ctx = ctx;
    this.env = env;
  }

  get state(): State {
    return this.ctx.storage.kv.get<State>('state') ?? { interval: 41250, acked: false, failures: 0 };
  }

  save(change: Partial<State>) {
    this.ctx.storage.kv.put('state', { ...this.state, ...change });
  }

  later(ms: number) {
    return this.ctx.storage.setAlarm(Date.now() + ms);
  }

  async fetch(request: Request) {
    const { pathname, searchParams } = new URL(request.url);
    if (pathname === '/live') return this.accept(['viewer', searchParams.get('user')!]);
    if (pathname === '/news') {
      for (const news of (await request.text()).split(',')) this.tell(news as News);
      return new Response('OK');
    }
    if (pathname === '/status') return Response.json(this.status());
    if (pathname === '/gateway') {
      const { key } = this.state;
      if (!key || request.headers.get('x-relay-key') !== key) return new Response(null, { status: 403 });
      return this.accept([key]);
    }
    if (request.method === 'POST') await this.want((await request.json()) as Connection);
    if ((await this.ctx.storage.getAlarm()) === null) await this.later(0);
    return new Response('OK');
  }

  /** For the public status page: online while a logged-in connection to Discord is open. */
  status() {
    const { key, session, since, closed } = this.state;
    const online = Boolean(key && session && this.ctx.getWebSockets(key).length);
    return { online, since: online ? since ?? null : null, closed: online ? null : closed ?? null };
  }

  /** Remembers when the bot came online, unless it was only away for a moment. */
  online() {
    const { since, closed = 0 } = this.state;
    if (!since || Date.now() - closed > BLIP) this.save({ since: Date.now() });
  }

  accept(tags: string[]) {
    const { WebSocketPair, WebSocketRequestResponsePair } = globalThis as unknown as { WebSocketPair: new () => { 0: Socket; 1: Socket }; WebSocketRequestResponsePair: new (ask: string, answer: string) => never };
    const { 0: client, 1: server } = new WebSocketPair();
    if (tags[0] === 'viewer') {
      // Pages check that they are still connected, without waking this object
      this.ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong'));
      const open = this.ctx.getWebSockets(tags[1]);
      if (open.length >= PAGES) this.close(open[0]);
    }
    this.ctx.acceptWebSocket(server, tags);
    return new Response(null, { status: 101, webSocket: client } as ResponseInit);
  }

  tell(news: News) {
    for (const page of this.ctx.getWebSockets('viewer')) {
      try {
        page.send(news);
      } catch {
        // Just closed
      }
    }
  }

  /** Discord doesn't say when someone comes online, so this looks with every heartbeat, and only while someone looks at a dashboard. */
  async count() {
    if (!this.ctx.getWebSockets('viewer').length) return;
    const { approximate_member_count: members, approximate_presence_count: online } = await guildOf(this.env, true);
    const now = `${members} ${online}`;
    if (this.ctx.storage.kv.get('counts') === now) return;
    this.ctx.storage.kv.put('counts', now);
    this.tell('counts');
  }

  /** Follows the settings. Other events need a new login, another status only a message. */
  async want(wanted: Connection) {
    this.known = undefined;
    const { key, session, wanted: old = plain } = this.state;
    this.save({ wanted });
    const open = key && this.ctx.getWebSockets(key)[0];
    if (session && (session.intents ?? 0) !== wanted.intents) {
      this.save({ key: undefined, session: undefined });
      if (open) this.close(open);
      await this.later(1000);
    } else if (open && session && JSON.stringify(old.presence) !== JSON.stringify(wanted.presence)) {
      open.send(JSON.stringify({ op: 3, d: wanted.presence }));
    }
  }

  // Sends a heartbeat, or connects when there is no working connection.
  async alarm() {
    const { key: old, acked, interval, session } = this.state;
    const open = old && this.ctx.getWebSockets(old)[0];
    if (open && acked) {
      this.beat(open);
      await this.later(interval);
      return this.count().catch((error) => console.error('counts', error));
    }
    if (open) this.close(open);
    const key = crypto.randomUUID();
    this.save({ key, acked: false });
    await this.later(interval);
    try {
      await this.env.RELAY.open(`${session?.url ?? 'wss://gateway.discord.gg'}/?v=10&encoding=json`, { url: `${this.env.ORIGIN}/gateway`, key });
    } catch (error) {
      console.warn('gateway: could not connect', String(error));
      await this.retry();
    }
  }

  current(ws: Socket) {
    const { key } = this.state;
    return key !== undefined && this.ctx.getTags(ws).includes(key);
  }

  async webSocketMessage(ws: Socket, data: string) {
    if (!this.current(ws)) return;
    const { op, d, s, t } = JSON.parse(data);
    const { session, wanted = plain } = this.state;
    if (s && session) this.save({ session: { ...session, seq: s } });
    if (op === 10) {
      this.save({ interval: d.heartbeat_interval, acked: true });
      await this.later(d.heartbeat_interval * Math.random());
      const token = this.env.DISCORD_BOT_TOKEN;
      ws.send(JSON.stringify(session
        ? { op: 6, d: { token, session_id: session.id, seq: session.seq } }
        : { op: 2, d: { token, intents: wanted.intents, properties: { os: 'linux', browser: 'cloudflare', device: 'cloudflare' }, presence: wanted.presence } }));
      // Remembers what this login asked for, in case the settings change before Discord answers
      if (!session) this.ctx.storage.kv.put('asked', wanted.intents);
    } else if (op === 1) this.beat(ws);
    else if (op === 11) this.save({ acked: true });
    else if (op === 7 || op === 9) {
      // 7: Discord asks for a new connection. 9: the session is gone, unless d is true.
      this.save({ key: undefined, session: op === 7 || d ? session : undefined });
      this.close(ws);
      await this.later(op === 7 ? 0 : 1000 + Math.random() * 4000);
    } else if (t === 'READY') {
      this.save({ failures: 0, session: { id: d.session_id, url: d.resume_gateway_url, seq: s, intents: this.ctx.storage.kv.get<number>('asked') ?? 0 } });
      this.online();
      console.log('gateway: online');
    } else if (t === 'RESUMED') {
      this.save({ failures: 0 });
      this.online();
      ws.send(JSON.stringify({ op: 3, d: wanted.presence }));
    } else if (t) {
      if (seen.test(t) && (d?.guild_id ?? d?.id) === this.env.GUILD_ID) this.tell('change');
      // An applicant who answers a question from the dashboard
      if (t.startsWith('MESSAGE_') && !d?.guild_id) this.tell('dm');
      if (t === 'TYPING_START' && !d?.guild_id && d?.user_id) this.tell(`typing:${await typingTag(this.env, d.user_id)}`);
      if (d?.guild_id === this.env.GUILD_ID) await this.hear(t, d);
    }
  }

  /** Passes an event to the features that listen to it. One that fails never stops the others or the connection. */
  async hear(name: string, data: unknown) {
    const listening = parts().filter((p) => p.events?.[name]);
    if (!listening.length) return;
    try {
      if (!this.known || Date.now() - this.known.at > REMEMBER) {
        const [settings] = await Promise.all([readSettings(this.env), loadEmojis(this.env)]);
        this.known = { settings, at: Date.now() };
      }
      const { settings } = this.known;
      const { env, news } = watch(this.env);
      const results = await Promise.allSettled(listening.filter((p) => isOn(p, settings)).map((p) => p.events![name]({ env, settings }, data as never)));
      for (const result of results) if (result.status === 'rejected') console.error(name, result.reason);
      for (const one of news) this.tell(one);
    } catch (error) {
      console.error(name, error);
    }
  }

  async webSocketClose(ws: Socket, code: number) {
    // Answers the goodbye of a page that nobody looks at anymore
    if (!this.current(ws)) return this.close(ws);
    console.log('gateway: closed', code);
    this.save({ closed: Date.now() });
    // Discord doesn't allow these events (anymore): come back without them, and check again within 15 minutes
    if (code === 4013 || code === 4014) this.save({ wanted: { ...(this.state.wanted ?? plain), intents: 0 } });
    // Discord refuses the login, for example until a new token is saved here. Every 5 minutes stays far below the 1000 logins a day Discord allows
    const refused = [4004, 4010, 4011, 4012].includes(code);
    this.save({ key: undefined, ...((refused || [4003, 4007, 4009, 4013, 4014].includes(code)) && { session: undefined }) });
    return refused ? this.later(5 * 60e3) : this.retry();
  }

  webSocketError(ws: Socket) {
    return this.webSocketClose(ws, 1006);
  }

  beat(ws: Socket) {
    this.save({ acked: false });
    ws.send(JSON.stringify({ op: 1, d: this.state.session?.seq ?? null }));
  }

  // 4900 keeps the session, so the bot can resume it.
  close(ws: Socket) {
    try {
      ws.close(4900);
    } catch {
      // Already closed
    }
  }

  retry() {
    const { failures } = this.state;
    this.save({ failures: failures + 1 });
    return this.later(Math.min(300e3, 1000 * 2 ** failures) * (1 + Math.random()));
  }
}
