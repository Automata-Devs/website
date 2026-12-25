import { discord, permission } from '../discord.ts';
import { draft, form, Problem, slow, takeDraft, type Part, type Use } from './kit.ts';
import { button, card, input, label, linkButton, message, row, text, type Component } from './ui.ts';

type Draft = { channel: string; title: string; body: string; image?: { url: string; type: string }; link?: string; ping: boolean };
const pictures: Record<string, string> = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp', 'image/gif': 'gif' };

const face = (d: Draft, image = d.image?.url): Component => card('promote', d.title, d.body, [
  ...(image ? [{ type: 12, items: [{ media: { url: image } }] }] : []),
  ...(d.link ? [row(linkButton(d.link, 'Read more', 'link'))] : []),
]);

async function send(use: Use, d: Draft) {
  const { role } = use.settings.announcements;
  const notify = d.ping && role;
  const body = (image?: string) => message([face(d, image), ...(notify ? [text(`-# <@&${role}>`)] : [])], notify ? { roles: [role] } : {});
  const path = `/channels/${d.channel}/messages`;
  if (!d.image) return discord<{ id: string }>(use.env, 'POST', path, body());
  // The picture in the preview disappears, so it's uploaded again with the message
  const picture = await fetch(d.image.url);
  if (!picture.ok) throw new Problem('I can’t open the picture anymore. Please start again.');
  const name = `announcement.${pictures[d.image.type]}`;
  const data = new FormData();
  data.append('payload_json', JSON.stringify({ ...body(`attachment://${name}`), attachments: [{ id: 0, filename: name }] }));
  data.append('files[0]', new Blob([await picture.arrayBuffer()], { type: d.image.type }), name);
  return discord<{ id: string }>(use.env, 'POST', path, data);
}

export const announcements: Part = {
  id: 'announcements',
  commands: [{
    name: 'announce', description: 'Post an announcement', needs: permission.server,
    options: [{ type: 7, name: 'channel', description: 'Where should it go?', required: true, channel_types: [0, 5] }],
    run: (use) => form(`announce:${use.values.channel}`, 'New announcement', [
      label('Title', input('title', { max: 100 })),
      label('Text', input('text', { long: true, max: 3000 }), 'Discord formatting such as **bold** works.'),
      label('Picture', { type: 19, custom_id: 'image', required: false, max_values: 1 }, 'Optional. PNG, JPG, WebP or GIF.'),
      label('Link for a button', input('link', { max: 500, optional: true, placeholder: 'https://' })),
      label('Notify the announcement role', { type: 23, custom_id: 'ping' }, use.settings.announcements.role ? undefined : 'There is no announcement role in the settings yet.'),
    ]),
  }],
  actions: {
    announce: (use) => slow(use, async () => {
      if (!use.can(permission.server)) throw new Problem('That needs the Manage Server permission.');
      const link = String(use.values.link ?? '').trim();
      if (link && !(URL.canParse(link) && new URL(link).protocol === 'https:')) throw new Problem('The link has to start with https://');
      const file = Object.values(use.picked.attachments ?? {})[0];
      const type = file?.content_type?.split(';')[0] ?? '';
      if (file && (!pictures[type] || file.size > 10e6)) throw new Problem('Use a PNG, JPG, WebP or GIF picture of at most 10 MB.');
      const d: Draft = { channel: use.args[0], title: String(use.values.title).trim(), body: String(use.values.text).trim(), ping: use.values.ping === true, ...(link && { link }), ...(file && { image: { url: file.url, type } }) };
      const id = await draft(use.env, use.user.id, d);
      const { role } = use.settings.announcements;
      return [face(d), text(`This is how it will look in <#${d.channel}>.${d.ping && role ? ` It notifies <@&${role}>.` : ''}`), row(button(`announce-post:${id}`, 'Post it', 'main', 'promote'), button(`announce-drop:${id}`, 'Throw away', 'plain', 'trash'))];
    }),
    'announce-post': (use) => slow(use, async () => {
      if (!use.can(permission.server)) throw new Problem('That needs the Manage Server permission.');
      const d = await takeDraft<Draft>(use.env, use.user.id, use.args[0]);
      const sent = await send(use, d);
      return card('check', 'Posted', `https://discord.com/channels/${use.env.GUILD_ID}/${d.channel}/${sent.id}`);
    }),
    'announce-drop': async (use) => {
      await takeDraft(use.env, use.user.id, use.args[0]).catch(() => {});
      return { type: 7, data: message(card('trash', 'Thrown away')) };
    },
  },
};
