// The audit log: what staff did, on the dashboard and with the bot in Discord.
import type { AnyFeature, Audit, AuditEntry, Brief } from '../src/lib/dashboard.ts';
import type { Field, Value } from '../src/lib/settings.ts';
import { cut } from './bot/ui.ts';
import type { Member } from './discord.ts';
import type { Env } from './env.ts';
import { named } from './mentions.ts';

/** Only the start of long texts and lists, and only the length of a table. */
const brief = (field: Field, value: Value): Brief => (field.type === 'rows' ? (value as unknown[]).length : field.type === 'list' ? cut((value as string[]).join(', '), 200) : typeof value === 'string' ? cut(value, 200) : value as Brief);

/** The settings that are different, with how they were and how they are now. */
export const changes = ({ fields }: AnyFeature, before: Record<string, Value>, after: Record<string, Value>): AuditEntry['fields'] =>
  fields.filter(({ id }) => JSON.stringify(before[id]) !== JSON.stringify(after[id])).map((f) => [f.id, brief(f, before[f.id]), brief(f, after[f.id])]);

/**
 * Writes down what someone did. `feature` is the id of a setting or a title. Channels can be mentions, but people are names,
 * because Discord forgets who left. It never fails: what it is about has already happened.
 */
export const audit = async (env: Pick<Env, 'DB'>, by: { id: string; username: string }, area: string, feature: string, ...fields: AuditEntry['fields']) => {
  if (fields.length) await env.DB.prepare('INSERT INTO dashboard_log (user_id, name, area, feature, fields) VALUES (?, ?, ?, ?, ?)').bind(by.id, by.username, area, feature, JSON.stringify(fields)).run().catch((error) => console.error('audit log', error));
};

type Row = Omit<AuditEntry, 'fields'> & { fields: string };
/** The entries as this member may read them: a channel they can't see, or that is gone, has no name. */
export async function readable(env: Env, member: Member, rows: Row[]): Promise<AuditEntry[]> {
  const entries = await named(env, member, rows.map((row) => ({ ...row, fields: JSON.parse(row.fields) as AuditEntry['fields'] })));
  return JSON.parse(JSON.stringify(entries), (_, v) => (typeof v === 'string' ? v.replace(/<#\d+>/g, 'a channel') : v));
}

const PAGE = 50;
/** A page of the log, newest first. */
export async function auditLog(env: Env, member: Member, { page = 0, name = '', area = '' }): Promise<Audit> {
  const [{ results }, names, areas] = await Promise.all([
    env.DB.prepare("SELECT id, at, name, area, feature, fields FROM dashboard_log WHERE (?1 = '' OR name = ?1) AND (?2 = '' OR area = ?2) ORDER BY id DESC LIMIT ?3 OFFSET ?4").bind(name, area, PAGE + 1, page * PAGE).all<Row>(),
    env.DB.prepare('SELECT DISTINCT name FROM dashboard_log ORDER BY name COLLATE NOCASE').all<{ name: string }>(),
    env.DB.prepare('SELECT DISTINCT area FROM dashboard_log').all<{ area: Audit['areas'][number] }>(),
  ]);
  return { entries: await readable(env, member, results.slice(0, PAGE)), more: results.length > PAGE, names: names.results.map((r) => r.name), areas: areas.results.map((r) => r.area) };
}
