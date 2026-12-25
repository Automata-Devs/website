import { audit } from '../audit.ts';
import { permission } from '../discord.ts';
import type { Env } from '../env.ts';
import { edit, plan, post, Problem, slow, update, whisper, type Part, type Use } from './kit.ts';
import { button, card, duration, DURATION, icon, line, message, plain, row, text, when, type Component } from './ui.ts';

type Giveaway = { id: number; prize: string; winners: number; ends_at: number; host_id: string; channel_id: string; message_id: string | null; status: string; won_by: string };

const entries = async (env: Env, id: number) => (await env.DB.prepare('SELECT COUNT(*) AS n FROM giveaway_entries WHERE giveaway_id = ?').bind(id).first<{ n: number }>())!.n;
const names = (ids: string[]) => ids.map((id) => `<@${id}>`).join(' ');

async function face(env: Env, g: Giveaway): Promise<Component> {
  const n = await entries(env, g.id);
  const won = JSON.parse(g.won_by) as string[];
  const ended = g.status !== 'open';
  return card('gift', plain(g.prize), ended ? `${icon('clock')}Ended ${when(g.ends_at)}` : `${icon('clock')}Ends ${when(g.ends_at)}, on ${when(g.ends_at, 'f')}`, [
    line(),
    text(`${ended ? `${icon('trophy')}**Won by** ${names(won) || 'nobody, because nobody joined'}` : `${icon('trophy')}**Winners** ${g.winners}`}\n${icon('crown')}**Host** <@${g.host_id}>`),
    row(button(`join:${g.id}`, ended ? `${n} joined` : `Join, ${n} so far`, 'main', 'gift', ended)),
  ]);
}

/** Random members from the entries, each at most once. */
function draw(pool: string[], count: number) {
  const left = [...pool];
  const out: string[] = [];
  while (left.length && out.length < count) {
    // Numbers above the last full round are thrown away, so everyone has the same chance
    const limit = Math.floor(2 ** 32 / left.length) * left.length;
    const [n] = crypto.getRandomValues(new Uint32Array(1));
    if (n < limit) out.push(...left.splice(n % left.length, 1));
  }
  return out;
}

const poolOf = async (env: Env, id: number) => (await env.DB.prepare('SELECT user_id FROM giveaway_entries WHERE giveaway_id = ?').bind(id).all<{ user_id: string }>()).results.map((r) => r.user_id);
const address = (env: Env, g: Giveaway) => `https://discord.com/channels/${env.GUILD_ID}/${g.channel_id}/${g.message_id}`;

/** Ends a giveaway once, also when its time and a staff member come together. */
async function end(env: Env, id: number) {
  const won = draw(await poolOf(env, id), (await env.DB.prepare('SELECT winners FROM giveaways WHERE id = ?').bind(id).first<{ winners: number }>())?.winners ?? 0);
  const g = await env.DB.prepare("UPDATE giveaways SET status = 'ended', won_by = ?, ends_at = MIN(ends_at, ?) WHERE id = ? AND status = 'open' RETURNING *").bind(JSON.stringify(won), Date.now(), id).first<Giveaway>();
  if (!g) return null;
  await env.DB.prepare("DELETE FROM jobs WHERE kind = 'giveaway' AND json_extract(data, '$.id') = ?").bind(id).run();
  if (g.message_id) await edit(env, g.channel_id, g.message_id, message(await face(env, g))).catch((error) => console.error('giveaway card', error));
  await post(env, g.channel_id, message(card(won.length ? 'trophy' : 'gift', won.length ? 'We have a winner' : 'Giveaway over', won.length ? `Congratulations ${names(won)}! You won **${plain(g.prize)}**.\n${address(env, g)}` : `Nobody joined the giveaway for **${plain(g.prize)}**.`), { users: won }));
  return g;
}

const option = (what: string) => ({ type: 3, name: 'giveaway', description: what, required: true, autocomplete: true });

export const giveaways: Part = {
  id: 'giveaways',
  commands: [{
    name: 'giveaway', description: 'Start or end a giveaway', needs: permission.events,
    options: [
      { type: 1, name: 'start', description: 'Start a giveaway in this channel', options: [
        { type: 3, name: 'prize', description: 'What can they win?', required: true, max_length: 100 },
        { type: 3, name: 'length', description: 'Such as 1h, 3d or 1w', required: true },
        { type: 4, name: 'winners', description: 'How many winners? Default: 1', min_value: 1, max_value: 20 },
      ] },
      { type: 1, name: 'end', description: 'End a giveaway now', options: [option('Which one?')] },
      { type: 1, name: 'reroll', description: 'Pick another winner', options: [option('Which one?')] },
    ],
    complete: async (use, typed) => {
      const { results } = await use.env.DB.prepare('SELECT id, prize FROM giveaways WHERE status = ? ORDER BY id DESC LIMIT 100').bind(use.sub === 'end' ? 'open' : 'ended').all<{ id: number; prize: string }>();
      return results.filter((g) => g.prize.toLowerCase().includes(typed.toLowerCase())).map((g) => ({ name: `${g.prize} (${g.id})`.slice(0, 100), value: String(g.id) }));
    },
    run: (use) => slow(use, async () => {
      const { env } = use;
      if (use.sub === 'start') {
        const length = duration(String(use.values.length), 60 * 86400e3);
        if (!length) throw new Problem(`${DURATION} A giveaway can last 60 days.`);
        const ends = Date.now() + length;
        const g = (await env.DB.prepare('INSERT INTO giveaways (prize, winners, ends_at, host_id, channel_id) VALUES (?, ?, ?, ?, ?) RETURNING *').bind(String(use.values.prize), Number(use.values.winners ?? 1), ends, use.user.id, use.channel).first<Giveaway>())!;
        const { role } = use.settings.giveaways;
        try {
          const sent = await post(env, use.channel, message([await face(env, g), ...(role ? [text(`-# <@&${role}>`)] : [])], role ? { roles: [role] } : {}));
          await env.DB.prepare('UPDATE giveaways SET message_id = ? WHERE id = ?').bind(sent.id, g.id).run();
        } catch (error) {
          await env.DB.prepare('DELETE FROM giveaways WHERE id = ?').bind(g.id).run();
          throw error;
        }
        await plan(env, 'giveaway', ends, { id: g.id });
        await audit(env, use.user, 'bot', 'giveaways', `Started “${g.prize}” in <#${use.channel}>`);
        return card('check', 'The giveaway has started', `I’ll pick the winner${g.winners > 1 ? 's' : ''} ${when(ends)}.`);
      }
      const id = Number(use.values.giveaway);
      if (use.sub === 'end') {
        const ended = await end(env, id);
        if (!ended) throw new Problem('That giveaway doesn’t exist or already ended.');
        await audit(env, use.user, 'bot', 'giveaways', `Ended “${ended.prize}”`);
        return card('check', 'The giveaway has ended');
      }
      const g = await env.DB.prepare("SELECT * FROM giveaways WHERE id = ? AND status = 'ended'").bind(id).first<Giveaway>();
      if (!g) throw new Problem('Pick a giveaway from the list that has ended.');
      const before = JSON.parse(g.won_by) as string[];
      const won = draw((await poolOf(env, id)).filter((user) => !before.includes(user)), 1);
      if (!won.length) throw new Problem('Everyone who joined has already won.');
      const now = (await env.DB.prepare('UPDATE giveaways SET won_by = ? WHERE id = ? RETURNING *').bind(JSON.stringify([...before, ...won]), id).first<Giveaway>())!;
      if (g.message_id) await edit(env, g.channel_id, g.message_id, message(await face(env, now))).catch((error) => console.error('giveaway card', error));
      await post(env, g.channel_id, message(card('trophy', 'One more winner', `Congratulations ${names(won)}! You won **${plain(g.prize)}**.\n${address(env, g)}`), { users: won }));
      await audit(env, use.user, 'bot', 'giveaways', `Chose another winner for “${g.prize}”`);
      return card('check', 'Another winner is chosen');
    }),
  }],
  actions: {
    join: async (use: Use) => {
      const id = Number(use.args[0]);
      // Joining and the check that it's still open are one step
      const joined = await use.env.DB.prepare("INSERT INTO giveaway_entries (giveaway_id, user_id) SELECT id, ?2 FROM giveaways WHERE id = ?1 AND status = 'open' AND ends_at > ?3 ON CONFLICT DO NOTHING").bind(id, use.user.id, Date.now()).run();
      const g = await use.env.DB.prepare('SELECT * FROM giveaways WHERE id = ?').bind(id).first<Giveaway>();
      if (!g || g.status !== 'open' || g.ends_at <= Date.now()) return whisper(card('error', 'This giveaway is over'));
      if (!joined.meta.changes) return whisper(card('gift', 'You already joined', 'Good luck!', [row(button(`leave:${id}`, 'Leave the giveaway', 'plain', 'logout'))]));
      return update(await face(use.env, g));
    },
    leave: async (use) => {
      const id = Number(use.args[0]);
      await use.env.DB.prepare("DELETE FROM giveaway_entries WHERE giveaway_id = ?1 AND user_id = ?2 AND EXISTS (SELECT 1 FROM giveaways WHERE id = ?1 AND status = 'open')").bind(id, use.user.id).run();
      const g = await use.env.DB.prepare('SELECT * FROM giveaways WHERE id = ?').bind(id).first<Giveaway>();
      if (g?.message_id) use.later(face(use.env, g).then((c) => edit(use.env, g.channel_id, g.message_id!, message(c))).catch((error) => console.error(error)));
      return update(card('check', 'You left the giveaway'));
    },
  },
  jobs: { giveaway: ({ env }, { id }: { id: number }) => end(env, id) },
};
