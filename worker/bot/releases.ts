import { projects, site } from '../../src/lib/site.ts';
import { post, type Part } from './kit.ts';
import { card, emojiOf, linkButton, message, plain, row, text } from './ui.ts';

const decode = (s: string) => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&');
/** The newest release in a GitHub release feed. */
export function newest(feed: string) {
  const entry = feed.match(/<entry>[\s\S]*?<\/entry>/)?.[0];
  const id = entry?.match(/<id>([^<]+)<\/id>/)?.[1];
  const link = entry?.match(/<link[^>]*href="(https:\/\/github\.com\/[^"]+)"/)?.[1];
  return id && link ? { id, link: decode(link), title: decode(entry!.match(/<title>([^<]*)<\/title>/)?.[1] ?? 'New version') } : null;
}

/** Posts new releases. The first look at a project only remembers where it stands. */
export const releases: Part = {
  id: 'releases',
  on: (s) => s.releases.on && !!s.releases.channel,
  tick: async ({ env, settings: { releases: { channel, role } } }) => {
    for (const p of projects) {
      try {
        const response = await fetch(`${p.source}/releases.atom`, { signal: AbortSignal.timeout(8000) });
        const latest = response.ok ? newest(await response.text()) : null;
        if (!latest) continue;
        const key = `release:${p.slug}`;
        const seen = await env.DB.prepare('SELECT value FROM bot_state WHERE key = ?').bind(key).first<{ value: string }>();
        if (seen?.value === latest.id) continue;
        if (seen) await post(env, channel, message([card(emojiOf(p.slug), `${p.name}: ${plain(latest.title)}`, 'A new version is out.', [row(linkButton(latest.link, 'What’s new', 'download'), linkButton(`${site.url}/projects/${p.slug}`, `About ${p.name}`, 'link'))]), ...(role ? [text(`-# <@&${role}>`)] : [])], role ? { roles: [role] } : {}));
        await env.DB.prepare('INSERT INTO bot_state (key, value) VALUES (?1, ?2) ON CONFLICT (key) DO UPDATE SET value = ?2').bind(key, latest.id).run();
      } catch (error) {
        console.error('release', p.slug, error);
      }
    }
  },
};
