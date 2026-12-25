import type { Ai, D1Database, DurableObjectNamespace, Fetcher } from '@cloudflare/workers-types';

export type Env = {
  AI: Ai;
  DB: D1Database;
  ASSETS: Fetcher;
  PRESENCE: DurableObjectNamespace;
  RELAY: Fetcher & { open(discord: string, back: { url: string; key: string }): Promise<void> };
  ORIGIN: string;
  GUILD_ID: string;
  /** The staff channel until someone picks another one in the settings. */
  CHANNEL_ID: string;
  DISCORD_CLIENT_ID: string;
  DISCORD_PUBLIC_KEY: string;
  DISCORD_BOT_TOKEN: string;
  SIGNING_SECRET: string;
  TURNSTILE_SECRET: string;
  /** Only while the dashboard reads: what Discord said for this request, so it is asked once. */
  KEEP?: Map<string, Promise<string>>;
};
