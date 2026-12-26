import type { Settings } from '../../src/lib/settings.ts';
import { audit } from '../audit.ts';
import { discord, permission, type Sent } from '../discord.ts';
import type { Env } from '../env.ts';
import { remember } from '../news.ts';
import { draft, form, Problem, slow, takeDraft, type Part } from './kit.ts';
import { button, card, input, label, linkButton, message, row, text, type Component, type Message } from './ui.ts';

type Announcement = { channel: string; title: string; body: string; link?: string; ping: boolean };
type Draft = Announcement & { image?: { url: string; type: string }; news?: boolean };
const pictures: Record<string, string> = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp', 'image/gif': 'gif' };

const face = (d: Announcement, image?: string): Component => card('promote', d.title, d.body, [
  ...(image ? [{ type: 12, items: [{ media: { url: image } }] }] : []),
  ...(d.link ? [row(linkButton(d.link, 'Read more', 'link'))] : []),
]);

/** What is wrong with a link or a picture from staff. */
export function checkExtras(link: string, picture?: { type: string; size: number }) {
  if (link && !(URL.canParse(link) && new URL(link).protocol === 'https:')) throw new Problem('The link has to start with https://');
  if (picture && (!pictures[picture.type] || picture.size > 10e6)) throw new Problem('Use a PNG, JPG, WebP or GIF picture of at most 10 MB.');
}

/** Posts a message, with a picture when there is one. `body` gets the address that shows the picture inside a card. */
export function publish(env: Env, channel: string, body: (image?: string) => Message, picture?: Blob) {
  const path = `/channels/${channel}/messages`;
  if (!picture) return discord<Sent>(env, 'POST', path, body());
  const name = `picture.${pictures[picture.type]}`;
  const data = new FormData();
  data.append('payload_json', JSON.stringify({ ...body(`attachment://${name}`), attachments: [{ id: 0, filename: name }] }));
  data.append('files[0]', picture, name);
  return discord<Sent>(env, 'POST', path, data);
}

export function announce(env: Env, { announcements: { role } }: Settings, d: Announcement, picture?: Blob) {
  const notify = d.ping && role;
  return publish(env, d.channel, (image) => message([face(d, image), ...(notify ? [text(`-# <@&${role}>`)] : [])], notify ? { roles: [role] } : {}), picture);
}

/** The picture in the preview disappears, so it's uploaded again with the message. */
async function download({ url, type }: { url: string; type: string }) {
  const picture = await fetch(url);
  if (!picture.ok) throw new Problem('I can’t open the picture anymore. Please start again.');
  return new Blob([await picture.arrayBuffer()], { type });
}

export const announcements: Part = {
  id: 'announcements',
  commands: [{
    name: 'announce', description: 'Post an announcement', needs: permission.server,
    options: [{ type: 7, name: 'channel', description: 'Where should it go?', required: true, channel_types: [0, 5] }],
    run: (use) => form(`announce:${use.values.channel}`, 'New announcement', [
      label('Title', input('title', { max: 100, optional: true })),
      label('Text', input('text', { long: true, max: 3000 }), 'Discord formatting such as **bold** works.'),
      label('Picture', { type: 19, custom_id: 'image', required: false, max_values: 1 }, 'Optional. PNG, JPG, WebP or GIF.'),
      label('Link for a button', input('link', { max: 500, optional: true, placeholder: 'https://' })),
      // One group, as a modal holds at most five fields
      label('Also', { type: 22, custom_id: 'extras', required: false, min_values: 0, options: [
        { value: 'ping', label: 'Notify the announcement role', ...(!use.settings.announcements.role && { description: 'There is no announcement role in the settings yet.' }) },
        { value: 'news', label: 'Show it on the news page of the website', description: 'Anyone can read it there.' },
      ] }),
    ]),
  }],
  actions: {
    announce: (use) => slow(use, async () => {
      if (!use.can(permission.server)) throw new Problem('That needs the Manage Server permission.');
      const link = String(use.values.link ?? '').trim();
      const file = Object.values(use.picked.attachments ?? {})[0];
      const type = file?.content_type?.split(';')[0] ?? '';
      checkExtras(link, file && { type, size: file.size });
      const extras = (use.values.extras ?? []) as string[];
      const d: Draft = { channel: use.args[0], title: String(use.values.title ?? '').trim(), body: String(use.values.text).trim(), ping: extras.includes('ping'), news: extras.includes('news'), ...(link && { link }), ...(file && { image: { url: file.url, type } }) };
      if (!d.body) throw new Problem('Write a text first.');
      const id = await draft(use.env, use.user.id, d);
      const { role } = use.settings.announcements;
      return [face(d, d.image?.url), text(`This is how it will look in <#${d.channel}>.${d.ping && role ? ` It notifies <@&${role}>.` : ''}${d.news ? ' It is also shown on the news page of the website.' : ''}`), row(button(`announce-post:${id}`, 'Post it', 'main', 'promote'), button(`announce-drop:${id}`, 'Throw away', 'plain', 'trash'))];
    }),
    'announce-post': (use) => slow(use, async () => {
      if (!use.can(permission.server)) throw new Problem('That needs the Manage Server permission.');
      const d = await takeDraft<Draft>(use.env, use.user.id, use.args[0]);
      const sent = await announce(use.env, use.settings, d, d.image && await download(d.image));
      const url = `https://discord.com/channels/${use.env.GUILD_ID}/${d.channel}/${sent.id}`;
      if (d.news) await remember(use.env, { title: d.title, text: d.body, link: d.link, url });
      await audit(use.env, use.user, 'messages', 'Messages', `Posted an announcement in <#${d.channel}>${d.news ? ', also on the news page' : ''}`);
      return card('check', 'Posted', url);
    }),
    'announce-drop': async (use) => {
      await takeDraft(use.env, use.user.id, use.args[0]).catch(() => {});
      return { type: 7, data: message(card('trash', 'Thrown away')) };
    },
  },
};
