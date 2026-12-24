# Automata Devs website

The website of Automata Devs: bots, plugins, mods and apps for Discord, Roblox Studio, Android and the web.

The look comes from the staff recruitment banner: cream `#FDF8ED`, ink `#1C1D20`, Bricolage Grotesque in very large sizes, and the logo.

## Built with

| Part       | Choice                                                                                              |
| ---------- | --------------------------------------------------------------------------------------------------- |
| Framework  | [Next.js 16](https://nextjs.org) with React 19 and TypeScript                                       |
| Design kit | [Tailwind CSS 4](https://tailwindcss.com) and [shadcn/ui](https://ui.shadcn.com) components on [Base UI](https://base-ui.com) |
| Animation  | [Motion](https://motion.dev)                                                                        |
| Scrolling  | [Lenis](https://lenis.dev)                                                                          |
| Icons      | Our own set in `public/icons.svg`, drawn in one style and used through `src/components/icon.tsx`     |
| Hosting    | [Cloudflare Workers](https://workers.cloudflare.com), Worker `automata-devs`                         |
| Font       | [Bricolage Grotesque](https://fontsource.org/fonts/bricolage-grotesque), served from the site itself |

## Run it

Needs Node.js 22 or newer.

```sh
npm install
npm run dev     # http://localhost:3000
npm run build   # production build, also checks the types
npm run preview # website and staff application together, as on Cloudflare
npm run lint
```

## Hosting

Every push to `main` is built and deployed to the `automata-devs` Worker by Cloudflare. That one Worker holds two things:

- **The website:** static files from `next build`, served first.
- **The staff application:** `worker/index.js`. It runs for `/staff`, `/roles`, `/apply`, `/login`, `/callback`, `/verify`, `/done`, `/logout`, `/submit`, `/interactions` and `/gateway`. Don't give a website page one of these addresses.

Settings are in `wrangler.jsonc`, so change them there and not in the Cloudflare dashboard: the next deploy overwrites the dashboard. The secrets `DISCORD_BOT_TOKEN`, `JOTFORM_API_KEY` and `SIGNING_SECRET` are only stored in Cloudflare.

If the address of the site changes, update `url` in `src/lib/site.ts`, `ORIGIN` in `wrangler.jsonc`, the redirect and interactions addresses in the Discord Developer Portal, and the webhook and thank-you page in Jotform.

## Change things

- **Projects, links and the Discord invite:** `src/lib/site.ts`. Add a project there, then add its sample in `src/components/demos/`.
- **Colours and type sizes:** the top of `src/app/globals.css`.
- **Pages:** `src/app/`.

## Credits

Made by the [Automata Devs](https://github.com/Automata-Devs) organization.
