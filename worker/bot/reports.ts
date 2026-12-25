import { audit } from '../audit.ts';
import { permission } from '../discord.ts';
import { draft, form, post, slow, takeDraft, whisper, type Part } from './kit.ts';
import { button, card, cut, icon, input, label, line, linkButton, message, quote, row, text } from './ui.ts';

type Reported = { id: string; channel: string; author: string; content: string; files: number };

/** Members report a message from its menu. Only staff see who did. */
export const reports: Part = {
  id: 'reports',
  on: (s) => s.reports.on && !!s.reports.channel,
  commands: [{
    name: 'Report message', type: 3,
    run: async (use) => {
      const m = use.picked.messages![use.event.data.target_id!];
      if (m.author.id === use.env.DISCORD_CLIENT_ID) return whisper(card('error', 'That’s one of mine', 'You can’t report my own messages.'));
      const id = await draft(use.env, use.user.id, { id: m.id, channel: use.channel, author: m.author.id, content: cut(m.content, 1500), files: m.attachments?.length ?? 0 } satisfies Reported);
      return form(`report:${id}`, 'Report this message', [label('What’s wrong with it?', input('why', { long: true, max: 1000 }), 'Only staff see your report.')]);
    },
  }],
  actions: {
    report: (use) => slow(use, async () => {
      const m = await takeDraft<Reported>(use.env, use.user.id, use.args[0]);
      const { channel, role } = use.settings.reports;
      await post(use.env, channel, message(card('shield', 'Reported message', `${icon('messages')}**From** <@${m.author}> in <#${m.channel}>\n${icon('promote')}**Reported by** <@${use.user.id}>\n${cut(quote(String(use.values.why)), 1200)}`, [
        line(), text(`${m.content ? cut(quote(m.content), 2200) : '-# No text'}${m.files ? `\n-# ${m.files} attachment${m.files === 1 ? '' : 's'}` : ''}`),
        row(linkButton(`https://discord.com/channels/${use.env.GUILD_ID}/${m.channel}/${m.id}`, 'Go to the message', 'arrow'), button('report-done', 'Mark as handled', 'good', 'check')),
        ...(role ? [text(`-# <@&${role}>`)] : []),
      ]), role ? { roles: [role] } : {}));
      return card('check', 'Thanks for telling us', 'Staff will look at it.');
    }),
    'report-done': (use) => {
      if (!use.can(permission.messages)) return whisper(card('lock', 'Staff only'));
      use.later(audit(use.env, use.user, 'bot', 'reports', 'Marked a report as handled'));
      const [box] = use.event.message!.components as { type: number; components: { type: number; components?: { url?: string }[] }[] }[];
      const kept = box.components.map((c) => (c.type === 1 ? { ...c, components: c.components!.filter((b) => b.url) } : c));
      return { type: 7, data: message({ ...box, components: [...kept, text(`${icon('check')}Handled by <@${use.user.id}>`)] }) };
    },
  },
};
