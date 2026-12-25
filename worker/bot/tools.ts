import { DiscordError } from '../discord.ts';
import { dm, post, problem, update, whisper, type Part, type Use } from './kit.ts';
import { card, cut, duration, DURATION, emoji, icon, message, quote, row, text, when, type Component } from './ui.ts';

type Reminder = { text: string; channel: string };
const MAX = 25;

async function list(use: Use): Promise<Component> {
  const { results } = await use.env.DB.prepare("SELECT id, at, data FROM jobs WHERE kind = 'reminder' AND user_id = ? ORDER BY at").bind(use.user.id).all<{ id: number; at: number; data: string }>();
  if (!results.length) return card('clock', 'No reminders', 'Set one with `/remind`.');
  const all = results.map((r) => ({ ...r, about: (JSON.parse(r.data) as Reminder).text }));
  return card('clock', 'Your reminders', '', [
    text(all.map((r) => `${icon('clock')}${when(r.at)}\n${quote(cut(r.about.replace(/\n/g, ' '), 60))}`).join('\n')),
    row({ type: 3, custom_id: 'reminder-delete', placeholder: 'Delete a reminder', options: all.map((r) => ({ value: String(r.id), label: cut(r.about.replace(/\s+/g, ' '), 100), ...emoji('trash') })) }),
  ]);
}

export const reminders: Part = {
  id: 'tools',
  on: (s) => s.tools.reminders,
  commands: [
    { name: 'remind', description: 'Get a reminder in a DM',
      options: [{ type: 3, name: 'in', description: 'Such as 30m, 2h or 1d 12h', required: true }, { type: 3, name: 'about', description: 'What should I remind you of?', required: true, max_length: 500 }],
      run: async (use) => {
        const length = duration(String(use.values.in));
        if (!length) return problem(DURATION);
        const at = Date.now() + length;
        // Counting and adding are one step, so the limit can't be passed
        const data: Reminder = { text: String(use.values.about), channel: use.channel };
        const added = await use.env.DB.prepare("INSERT INTO jobs (kind, at, user_id, data) SELECT 'reminder', ?1, ?2, ?3 WHERE (SELECT COUNT(*) FROM jobs WHERE kind = 'reminder' AND user_id = ?2) < ?4").bind(at, use.user.id, JSON.stringify(data), MAX).run();
        if (!added.meta.changes) return problem(`You already have ${MAX} reminders. Delete one with \`/reminders\`.`);
        return whisper(card('clock', 'I’ll remind you', `${when(at)}, on ${when(at, 'f')}\n${quote(data.text)}`));
      } },
    { name: 'reminders', description: 'See or delete your reminders', run: async (use) => whisper(await list(use)) },
  ],
  actions: {
    'reminder-delete': async (use) => {
      await use.env.DB.prepare("DELETE FROM jobs WHERE id = ? AND user_id = ? AND kind = 'reminder'").bind(Number(use.event.data.values![0]), use.user.id).run();
      return update(await list(use));
    },
  },
  jobs: {
    reminder: async ({ env }, r: Reminder, job) => {
      const body = card('clock', 'Here’s your reminder', quote(r.text));
      if (await dm(env, job.user_id!, message(body))) return;
      // Their DMs are closed, so say it where they asked, without the text: others can read along there
      await post(env, r.channel, message(card('clock', 'You have a reminder', `<@${job.user_id}>, I couldn’t DM you. Allow direct messages from this server to get your reminders.`), { users: [job.user_id!] }))
        .catch((error) => { if (!(error instanceof DiscordError && [403, 404].includes(error.status))) throw error; });
    },
  },
};

export const polls: Part = {
  id: 'tools',
  on: (s) => s.tools.polls,
  commands: [{
    name: 'poll', description: 'Ask everyone a question',
    options: [
      { type: 3, name: 'question', description: 'What do you want to know?', required: true, max_length: 300 },
      { type: 3, name: 'answers', description: 'Put a comma between them, such as: Yes, No, Maybe', required: true, max_length: 600 },
      { type: 4, name: 'hours', description: 'How long can people vote? Default: 24', min_value: 1, max_value: 768 },
      { type: 5, name: 'several', description: 'Can people choose more than one answer?' },
    ],
    run: (use) => {
      const answers = [...new Set(String(use.values.answers).split(',').map((a) => a.trim()).filter(Boolean))];
      if (answers.length < 2 || answers.length > 10 || answers.some((a) => a.length > 55)) return problem('Give 2 to 10 different answers of at most 55 characters, with a comma between them.');
      return { type: 4, data: { poll: { question: { text: String(use.values.question) }, answers: answers.map((a) => ({ poll_media: { text: a } })), duration: Number(use.values.hours ?? 24), allow_multiselect: use.values.several === true } } };
    },
  }],
};
