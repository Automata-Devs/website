// Draws the icons as Discord emojis: cream with an ink edge and no background, so they are clear in Discord's dark and light mode.
// Run it after a change to the icons: node scripts/bot-icons.mjs
import { mkdir, rm } from 'node:fs/promises';
import sharp from 'sharp';
import { icons } from '../src/lib/icons.ts';

const cream = '#fdf8ed', ink = '#1c1d20';
const shape = (path, fill) => `<path fill="${fill}" fill-rule="evenodd" d="${path}"/>`;
/** The official logos in their own colours. GitHub and X are black or white, so they look like the other icons. */
const logos = {
  // White shows through the eyes and the play button
  discord: `<path fill="#fff" d="M5 9h14v7H5z"/>${shape(icons.discord, '#5865f2')}`,
  youtube: `<path fill="#fff" d="M9 8h8v8H9z"/>${shape(icons.youtube, '#f03')}`,
  // These two are a little bolder than the official ones, because Discord shows them small
  x: `<path fill="${ink}" stroke="${ink}" stroke-width="2.2" d="${icons.x}"/><g stroke="${cream}" stroke-width=".7">${shape(icons.x, cream)}</g>`,
  instagram: `<radialGradient id="g" cx=".27" cy="1.08" r="1.15"><stop offset=".08" stop-color="#fd5"/><stop offset=".5" stop-color="#ff543e"/><stop offset="1" stop-color="#c837ab"/></radialGradient><g stroke="url(#g)" stroke-width=".7">${shape(icons.instagram, 'url(#g)')}</g>`,
};

await rm('public/bot', { recursive: true, force: true });
await mkdir('public/bot', { recursive: true });
for (const [name, path] of Object.entries(icons)) {
  const art = logos[name] ?? `<path fill="${ink}" stroke="${ink}" stroke-width="2.4" stroke-linejoin="round" d="${path}"/>${shape(path, cream)}`;
  await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" viewBox="-1.3 -1.3 26.6 26.6">${art}</svg>`)).png({ compressionLevel: 9 }).toFile(`public/bot/${name}.png`);
}
