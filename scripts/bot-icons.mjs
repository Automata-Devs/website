// Draws the icons the bot uses as Discord emojis: ink on a cream tile, so they are clear in Discord's light and dark mode.
// Run it after a change to those icons or to emojiNames: node scripts/bot-icons.mjs
import { mkdir, rm } from 'node:fs/promises';
import sharp from 'sharp';
import { icons } from '../src/lib/icons.ts';
import { emojiNames } from '../worker/bot/ui.ts';

await rm('public/bot', { recursive: true, force: true });
await mkdir('public/bot', { recursive: true });
for (const name of emojiNames) {
  const path = icons[name] ?? icons[name.replace('_', '-')];
  if (!path) throw new Error(`No icon called ${name}`);
  // The tile has the corners of the website's icons: three soft and one hard, at the bottom left
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" viewBox="0 0 32 32"><path fill="#fdf8ed" d="M0 9C0 4 4 0 9 0H23C28 0 32 4 32 9V23C32 28 28 32 23 32H1.5Q0 32 0 30.5Z"/><path fill="#1c1d20" fill-rule="evenodd" transform="translate(5.2 5.2) scale(.9)" d="${path}"/></svg>`;
  await sharp(Buffer.from(svg)).png({ compressionLevel: 9 }).toFile(`public/bot/${name}.png`);
}
