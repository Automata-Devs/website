import type { Env } from './env.ts';

// Every table except `applications`, which is older. Only ever add to this list: it runs against the live database.
const tables = [
  'CREATE TABLE IF NOT EXISTS settings (id TEXT PRIMARY KEY, value TEXT NOT NULL, updated_by TEXT, updated_at INTEGER)',
  // The audit log (worker/audit.ts): what staff did on the dashboard and with the bot.
  'CREATE TABLE IF NOT EXISTS dashboard_log (id INTEGER PRIMARY KEY, at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, user_id TEXT NOT NULL, name TEXT NOT NULL, area TEXT NOT NULL, feature TEXT NOT NULL, fields TEXT NOT NULL)',
  // One row per day (UTC), without anything about who. For the analytics on the dashboard.
  'CREATE TABLE IF NOT EXISTS stats (day TEXT PRIMARY KEY, members INTEGER, online INTEGER, visits INTEGER NOT NULL DEFAULT 0)',
  // What the bot remembers for itself, such as the ids of its emojis.
  'CREATE TABLE IF NOT EXISTS bot_state (key TEXT PRIMARY KEY, value TEXT NOT NULL)',
  // Things to do later: reminders, the end of a giveaway or ban, and drafts that expire.
  'CREATE TABLE IF NOT EXISTS jobs (id INTEGER PRIMARY KEY AUTOINCREMENT, kind TEXT NOT NULL, at INTEGER NOT NULL, user_id TEXT, data TEXT NOT NULL, attempts INTEGER NOT NULL DEFAULT 0)',
  'CREATE INDEX IF NOT EXISTS jobs_at ON jobs (at)',
  'CREATE TABLE IF NOT EXISTS cases (id INTEGER PRIMARY KEY AUTOINCREMENT, user_id TEXT NOT NULL, kind TEXT NOT NULL, reason TEXT, moderator_id TEXT NOT NULL, until INTEGER, at INTEGER NOT NULL)',
  'CREATE INDEX IF NOT EXISTS cases_user ON cases (user_id, at)',
  // One per case, with the words of the person. channel_id and message_id: where staff got it in Discord.
  "CREATE TABLE IF NOT EXISTS appeals (id INTEGER PRIMARY KEY AUTOINCREMENT, case_id INTEGER NOT NULL UNIQUE, user_id TEXT NOT NULL, text TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'open', answer TEXT, decided_by TEXT, at INTEGER NOT NULL, channel_id TEXT, message_id TEXT)",
  // Leave of staff. starts and ends are days such as 2026-12-28, and each person has at most one open request.
  "CREATE TABLE IF NOT EXISTS leaves (id INTEGER PRIMARY KEY AUTOINCREMENT, user_id TEXT NOT NULL, starts TEXT NOT NULL, ends TEXT NOT NULL, kind TEXT NOT NULL, reach TEXT NOT NULL, text TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'open', answer TEXT, decided_by TEXT, at INTEGER NOT NULL, channel_id TEXT, message_id TEXT)",
  "CREATE UNIQUE INDEX IF NOT EXISTS leaves_open ON leaves (user_id) WHERE status = 'open'",
  'CREATE TABLE IF NOT EXISTS levels (user_id TEXT PRIMARY KEY, xp INTEGER NOT NULL, at INTEGER NOT NULL)',
  'CREATE INDEX IF NOT EXISTS levels_xp ON levels (xp)',
  "CREATE TABLE IF NOT EXISTS tickets (id INTEGER PRIMARY KEY AUTOINCREMENT, user_id TEXT NOT NULL, topic TEXT NOT NULL, thread_id TEXT, claimed_by TEXT, rating INTEGER, status TEXT NOT NULL DEFAULT 'open', at INTEGER NOT NULL)",
  "CREATE UNIQUE INDEX IF NOT EXISTS tickets_open ON tickets (user_id) WHERE status = 'open'",
  // Each answer of the AI, and that staff were called. Without what was said: that is only in Discord.
  'CREATE TABLE IF NOT EXISTS ticket_steps (id INTEGER PRIMARY KEY AUTOINCREMENT, ticket_id INTEGER NOT NULL, kind TEXT NOT NULL, at INTEGER NOT NULL)',
  'CREATE INDEX IF NOT EXISTS ticket_steps_at ON ticket_steps (at)',
  "CREATE UNIQUE INDEX IF NOT EXISTS ticket_steps_staff ON ticket_steps (ticket_id) WHERE kind = 'staff'",
  "CREATE TABLE IF NOT EXISTS suggestions (id INTEGER PRIMARY KEY AUTOINCREMENT, user_id TEXT NOT NULL, title TEXT NOT NULL, text TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'open', reason TEXT, decided_by TEXT, at INTEGER NOT NULL)",
  'CREATE TABLE IF NOT EXISTS votes (suggestion_id INTEGER NOT NULL, user_id TEXT NOT NULL, vote INTEGER NOT NULL, PRIMARY KEY (suggestion_id, user_id))',
  "CREATE TABLE IF NOT EXISTS giveaways (id INTEGER PRIMARY KEY AUTOINCREMENT, prize TEXT NOT NULL, winners INTEGER NOT NULL, ends_at INTEGER NOT NULL, host_id TEXT NOT NULL, channel_id TEXT NOT NULL, message_id TEXT, status TEXT NOT NULL DEFAULT 'open', won_by TEXT NOT NULL DEFAULT '[]')",
  'CREATE TABLE IF NOT EXISTS giveaway_entries (giveaway_id INTEGER NOT NULL, user_id TEXT NOT NULL, PRIMARY KEY (giveaway_id, user_id))',
  // Who is away (/afk). told_in and told_at: where and when the bot last said so.
  'CREATE TABLE IF NOT EXISTS afk (user_id TEXT PRIMARY KEY, reason TEXT, at INTEGER NOT NULL, told_in TEXT, told_at INTEGER)',
  'CREATE TABLE IF NOT EXISTS starred (message_id TEXT PRIMARY KEY)',
  // Who of the staff sent which question in the chat with an applicant. The words are only in Discord.
  'CREATE TABLE IF NOT EXISTS chat_questions (message_id TEXT PRIMARY KEY, application_id TEXT NOT NULL, user_id TEXT NOT NULL, at INTEGER NOT NULL)',
  // Each time staff closed that chat: who, and the applicant's rating of 1 to 5. message_id: the bot's note in their DMs.
  'CREATE TABLE IF NOT EXISTS chat_closes (message_id TEXT PRIMARY KEY, application_id TEXT NOT NULL, closed_by TEXT NOT NULL, rating INTEGER, at INTEGER NOT NULL)',
  // Announcements that are also on the news page of the website (worker/news.ts). url: the post in Discord.
  'CREATE TABLE IF NOT EXISTS news (id INTEGER PRIMARY KEY AUTOINCREMENT, title TEXT NOT NULL, text TEXT NOT NULL, link TEXT, url TEXT NOT NULL, at INTEGER NOT NULL)',
  // What a person saves on /settings. Gone when they put everything back, or when they ask us to delete their data.
  "CREATE TABLE IF NOT EXISTS user_settings (user_id TEXT PRIMARY KEY, display TEXT NOT NULL DEFAULT '', pronouns TEXT NOT NULL DEFAULT '', look TEXT NOT NULL DEFAULT 'cream', motion TEXT NOT NULL DEFAULT 'device', size TEXT NOT NULL DEFAULT 'normal', space TEXT NOT NULL DEFAULT 'normal', links TEXT NOT NULL DEFAULT 'always', named INTEGER NOT NULL DEFAULT 0, clock TEXT NOT NULL DEFAULT '24', contrast TEXT NOT NULL DEFAULT 'normal', width TEXT NOT NULL DEFAULT 'normal', start TEXT NOT NULL DEFAULT 'overview', confirm INTEGER NOT NULL DEFAULT 1, listed INTEGER NOT NULL DEFAULT 1, messages INTEGER NOT NULL DEFAULT 0, updated_at INTEGER NOT NULL)",
  // A private chat on the website, between two signed-in people. low and high are their user ids, smaller one first.
  'CREATE TABLE IF NOT EXISTS talks (id INTEGER PRIMARY KEY AUTOINCREMENT, low TEXT NOT NULL, high TEXT NOT NULL, created_at INTEGER NOT NULL)',
  'CREATE UNIQUE INDEX IF NOT EXISTS talks_pair ON talks (low, high)',
  'CREATE TABLE IF NOT EXISTS talk_lines (id INTEGER PRIMARY KEY AUTOINCREMENT, talk_id INTEGER NOT NULL, user_id TEXT NOT NULL, text TEXT NOT NULL, at INTEGER NOT NULL)',
  'CREATE INDEX IF NOT EXISTS talk_lines_talk ON talk_lines (talk_id, id)',
  // A support chat on the website. The words are in support_lines, because they are not in Discord.
  "CREATE TABLE IF NOT EXISTS support_chats (id INTEGER PRIMARY KEY AUTOINCREMENT, user_id TEXT NOT NULL, name TEXT NOT NULL, claimed_by TEXT, status TEXT NOT NULL DEFAULT 'open', at INTEGER NOT NULL)",
  "CREATE UNIQUE INDEX IF NOT EXISTS support_chats_open ON support_chats (user_id) WHERE status = 'open'",
  'CREATE TABLE IF NOT EXISTS support_lines (id INTEGER PRIMARY KEY AUTOINCREMENT, chat_id INTEGER NOT NULL, user_id TEXT NOT NULL, kind TEXT NOT NULL, text TEXT NOT NULL, at INTEGER NOT NULL)',
  'CREATE INDEX IF NOT EXISTS support_lines_chat ON support_lines (chat_id, id)',
  // Each answer of the AI, and that staff were called. The words stay in support_lines.
  'CREATE TABLE IF NOT EXISTS support_steps (id INTEGER PRIMARY KEY AUTOINCREMENT, chat_id INTEGER NOT NULL, kind TEXT NOT NULL, at INTEGER NOT NULL)',
  'CREATE INDEX IF NOT EXISTS support_steps_at ON support_steps (at)',
  "CREATE UNIQUE INDEX IF NOT EXISTS support_steps_staff ON support_steps (chat_id) WHERE kind = 'staff'",
];

// Only that it worked is kept, never the promise: a promise of one request can't be awaited in another. When the request that made it was
// cancelled, the promise stayed rejected and every later request failed at once, until Cloudflare started a new copy of the Worker.
const made = new WeakSet<object>();

/** Creates the tables that are missing, once per running copy of the Worker. Await it before the first query. */
export async function ready(env: Pick<Env, 'DB'>) {
  // worker/live.ts gives each request a database of its own around the real one
  const db = (env.DB as { raw?: object }).raw ?? env.DB;
  if (made.has(db)) return;
  // Two requests at once may both run it, which does no harm
  await env.DB.batch(tables.map((sql) => env.DB.prepare(sql)));
  // The table may already exist from before messages were added. A second run says the column is there.
  await env.DB.prepare('ALTER TABLE user_settings ADD COLUMN messages INTEGER NOT NULL DEFAULT 0').run().catch((error: unknown) => {
    if (!/duplicate column/i.test(String(error))) throw error;
  });
  // Added after the first settings. A second run says the column is there.
  for (const sql of [
    "ALTER TABLE user_settings ADD COLUMN size TEXT NOT NULL DEFAULT 'normal'",
    "ALTER TABLE user_settings ADD COLUMN space TEXT NOT NULL DEFAULT 'normal'",
    "ALTER TABLE user_settings ADD COLUMN links TEXT NOT NULL DEFAULT 'always'",
    'ALTER TABLE user_settings ADD COLUMN named INTEGER NOT NULL DEFAULT 0',
    "ALTER TABLE user_settings ADD COLUMN clock TEXT NOT NULL DEFAULT '24'",
    "ALTER TABLE user_settings ADD COLUMN contrast TEXT NOT NULL DEFAULT 'normal'",
    "ALTER TABLE user_settings ADD COLUMN width TEXT NOT NULL DEFAULT 'normal'",
    "ALTER TABLE user_settings ADD COLUMN start TEXT NOT NULL DEFAULT 'overview'",
    'ALTER TABLE user_settings ADD COLUMN confirm INTEGER NOT NULL DEFAULT 1',
    'ALTER TABLE tickets ADD COLUMN rating INTEGER',
    'ALTER TABLE applications ADD COLUMN edits INTEGER NOT NULL DEFAULT 0',
    'ALTER TABLE applications ADD COLUMN edit_allowed INTEGER NOT NULL DEFAULT 0',
    'ALTER TABLE applications ADD COLUMN edit_reason TEXT',
    'ALTER TABLE applications ADD COLUMN edit_asked_at INTEGER',
  ]) await env.DB.prepare(sql).run().catch((error: unknown) => {
    if (!/duplicate column/i.test(String(error))) throw error;
  });
  made.add(db);
}
