import { giveRole, unsafe, type Member, type User } from '../discord.ts';
import { post, update, say, whisper, type Dispatch, type Part, type Use } from './kit.ts';
import { button, card, icon, line, message, row, text, type Component } from './ui.ts';

const MINUTE = 60e3;
/** XP needed in total for a level. Each level takes 5l² + 50l + 100 more, as in most level bots: 100, 255, 475, 770 and so on. */
export const needed = (level: number) => (5 * (level - 1) * level * (2 * level - 1)) / 6 + 25 * (level - 1) * level + 100 * level;
export function levelOf(xp: number) {
  let level = 0;
  while (needed(level + 1) <= xp) level++;
  return level;
}
/** About a quarter more or less than the setting, so 20 gives 15 to 25. */
export const gain = (xp: number) => xp - Math.round(xp / 4) + Math.floor(Math.random() * (2 * Math.round(xp / 4) + 1));

type Message = { author: User; webhook_id?: string; type: number; channel_id: string; member?: Omit<Member, 'user'> };

async function earn({ env, settings: { levels: s } }: Dispatch, m: Message) {
  // 0 is a normal message and 19 a reply
  if (m.author.bot || m.webhook_id || ![0, 19].includes(m.type) || s.ignored.includes(m.channel_id)) return;
  const now = Date.now(), got = gain(s.xp);
  const row = await env.DB.prepare('INSERT INTO levels (user_id, xp, at) VALUES (?1, ?2, ?3) ON CONFLICT (user_id) DO UPDATE SET xp = xp + ?2, at = ?3 WHERE at <= ?4 RETURNING xp').bind(m.author.id, got, now, now - MINUTE).first<{ xp: number }>();
  if (!row) return;
  const level = levelOf(row.xp);
  if (level === levelOf(row.xp - got)) return;

  // Every reward up to this level, so one that failed or was added later is made up for
  const due = s.rewards.filter((r) => r.level <= level && !m.member?.roles.includes(r.role)).map((r) => r.role);
  const refused = due.length ? await unsafe(env, due) : new Map();
  const given: string[] = [];
  for (const role of due.filter((r) => !refused.has(r))) {
    await giveRole(env, m.author.id, role, `Reached level ${level}`).then(() => given.push(role)).catch((error) => console.error('level reward', error));
  }
  const channel = { here: m.channel_id, channel: s.channel, nowhere: '' }[s.say];
  if (channel) await post(env, channel, message(card('levels', `Level ${level}`, `<@${m.author.id}> is on a roll.${given.length ? `\n${icon('roles')}New role: ${given.map((r) => `<@&${r}>`).join(' ')}` : ''}`)));
}

async function rankCard(use: Use, id: string): Promise<Component> {
  const row = await use.env.DB.prepare('SELECT xp, (SELECT COUNT(*) FROM levels b WHERE b.xp > a.xp) + 1 AS place FROM levels a WHERE user_id = ?').bind(id).first<{ xp: number; place: number }>();
  if (!row) return card('levels', 'No level yet', `<@${id}> gets XP by chatting.`);
  const level = levelOf(row.xp);
  const from = needed(level), to = needed(level + 1);
  const done = Math.floor(((row.xp - from) / (to - from)) * 12);
  const next = use.settings.levels.rewards.filter((r) => r.level > level).sort((a, b) => a.level - b.level)[0];
  return card('levels', `Level ${level}`, `<@${id}> is number **${row.place}** in the server.`, [
    line(), text(`${'▰'.repeat(done)}${'▱'.repeat(12 - done)}\n**${(row.xp - from).toLocaleString('en')}** of ${(to - from).toLocaleString('en')} XP to level ${level + 1}${next ? `\n-# ${icon('roles')}Next role at level ${next.level}: <@&${next.role}>` : ''}`),
  ]);
}

const PAGE = 10;
async function board(use: Use, page: number): Promise<Component> {
  const { results } = await use.env.DB.prepare('SELECT user_id, xp FROM levels ORDER BY xp DESC, user_id LIMIT ? OFFSET ?').bind(PAGE + 1, page * PAGE).all<{ user_id: string; xp: number }>();
  const lines = results.slice(0, PAGE).map((r, i) => `${!page && i < 3 ? icon('trophy') : ''}**${page * PAGE + i + 1}**  <@${r.user_id}>  ·  level ${levelOf(r.xp)}  ·  ${r.xp.toLocaleString('en')} XP`);
  return card('trophy', 'Leaderboard', '', [text(lines.join('\n') || 'Nobody here yet. Say something in chat!'),
    ...(page || results.length > PAGE ? [row(button(`board:${page - 1}`, 'Higher', 'plain', 'back', !page), button(`board:${page + 1}`, 'Lower', 'plain', 'arrow', results.length <= PAGE))] : [])]);
}

export const levels: Part = {
  id: 'levels',
  commands: [
    { name: 'rank', description: 'See your level', options: [{ type: 6, name: 'user', description: 'Whose level? Leave empty for yours' }], run: async (use) => say(await rankCard(use, String(use.values.user ?? use.user.id))) },
    { name: 'leaderboard', description: 'See who chats the most', run: async (use) => whisper(await board(use, 0)) },
  ],
  actions: { board: async (use) => update(await board(use, Math.max(0, Number(use.args[0]) || 0))) },
  events: { MESSAGE_CREATE: earn },
};
