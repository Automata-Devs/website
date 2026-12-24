# Automata Devs website

The website of Automata Devs: bots, plugins, mods and apps for Discord, Roblox Studio, Android and the web.

The look comes from the staff recruitment banner: cream `#FDF8ED`, ink `#1C1D20`, Bricolage Grotesque in very large sizes, and the logo.

## Built with

| Part       | Choice                                                                                              |
| ---------- | --------------------------------------------------------------------------------------------------- |
| Framework  | [Next.js 16](https://nextjs.org) with React 19 and TypeScript                                       |
| Design kit | [Tailwind CSS 4](https://tailwindcss.com) and [shadcn/ui](https://ui.shadcn.com) components on [Base UI](https://base-ui.com) |
| Animation  | [Motion](https://motion.dev)                                                                        |
| Font       | [Bricolage Grotesque](https://fontsource.org/fonts/bricolage-grotesque), served from the site itself |

## Run it

Needs Node.js 22 or newer.

```sh
npm install
npm run dev     # http://localhost:3000
npm run build   # production build, also checks the types
npm run lint
```

Every page is static, so the site runs on any host that supports Next.js. Set `SITE_URL` to the public address (for example `https://example.com`) so link previews work. On Vercel this is filled in for you.

## Change things

- **Projects, links and the Discord invite:** `src/lib/site.ts`. Add a project there, then add its sample in `src/components/demos/`.
- **Colours and type sizes:** the top of `src/app/globals.css`.
- **Pages:** `src/app/`.

## Credits

Made by the [Automata Devs](https://github.com/Automata-Devs) organization.

Contributors: [D3veloperHac](https://github.com/D3veloperHac)
