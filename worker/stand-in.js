// Stand-ins for the tests, so nothing leaves this computer.
import { DatabaseSync } from 'node:sqlite';

/** A D1 database in memory, with the table that is older than worker/schema.ts, and a bot connection that listens to nobody. */
export function database() {
  const db = new DatabaseSync(':memory:');
  db.exec('CREATE TABLE applications (id TEXT PRIMARY KEY, user_id TEXT NOT NULL, decision TEXT, decided_by TEXT, created_at TEXT DEFAULT CURRENT_TIMESTAMP, submission_id TEXT, role TEXT, role_id TEXT)');
  const statement = (sql, values = []) => ({
    bind: (...bound) => statement(sql, bound),
    first: async () => db.prepare(sql).get(...values) ?? null,
    all: async () => ({ results: db.prepare(sql).all(...values) }),
    run: async () => ({ meta: { changes: Number(db.prepare(sql).run(...values).changes) } }),
  });
  return { db, DB: { prepare: (sql) => statement(sql), batch: (list) => Promise.all(list.map((s) => s.run())) }, PRESENCE: { idFromName: (name) => name, get: () => ({ fetch: async () => new Response('OK') }) } };
}
