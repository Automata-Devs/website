// Draws the icons as Discord emojis: light with an ink edge and no background, so they are clear in Discord's dark and light mode.
// Run it after a change to the icons: node scripts/bot-icons.mjs
import { mkdir, rm } from 'node:fs/promises';
import sharp from 'sharp';
import { icons } from '../src/lib/icons.ts';

// The official logos, in white. Their parts are finer than ours, so a wide edge would close them
const logos = ['discord', 'github', 'instagram', 'x', 'youtube'];

await rm('public/bot', { recursive: true, force: true });
await mkdir('public/bot', { recursive: true });
for (const [name, path] of Object.entries(icons)) {
  const [fill, edge] = logos.includes(name) ? ['#fff', 1.4] : ['#fdf8ed', 2.4];
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" viewBox="-1.3 -1.3 26.6 26.6"><path fill="#1c1d20" stroke="#1c1d20" stroke-width="${edge}" stroke-linejoin="round" d="${path}"/><path fill="${fill}" fill-rule="evenodd" d="${path}"/></svg>`;
  await sharp(Buffer.from(svg)).png({ compressionLevel: 9 }).toFile(`public/bot/${name}.png`);
}
