# Automata Devs website

The website of Automata Devs: bots, plugins, mods and apps for Discord, Roblox Studio, Android and the web.

The look comes from the staff recruitment banner: cream `#FDF8ED`, ink `#1C1D20`, bold headlines, pills, stars and the logo. Each page says one thing at a time.

## Built with

| Part       | Choice                                                                                              |
| ---------- | --------------------------------------------------------------------------------------------------- |
| Framework  | [Next.js 16](https://nextjs.org) with React 19 and TypeScript                                       |
| Design kit | [Tailwind CSS 4](https://tailwindcss.com) and [Base UI](https://base-ui.com)                                            |
| Animation  | Plain CSS, in `src/app/globals.css`                                                                  |
| Icons      | Our own set of 56 plus platform logos, in `src/lib/icons.ts`                           |
| Hosting    | [Cloudflare Workers](https://workers.cloudflare.com), Worker `automata-devs` at automatadevs.org        |
| Fonts      | [Mona Sans](https://fontsource.org/fonts/mona-sans) for everything, [Hubot Sans](https://fontsource.org/fonts/hubot-sans) for the sentence under a title, both served from the site itself |

## Run it

Needs Node.js 22 or newer.

```sh
npm install
npm run dev     # http://localhost:3000
npm run build   # production build, also checks the types
npm run preview # website and staff application together, as on Cloudflare
npm run lint
npm test        # the staff application and the bot
```

## Hosting

Every push to `main` is built and deployed to the `automata-devs` Worker by Cloudflare. That one Worker holds five things:

- **The website:** static files from `next build`, served first.
- **The staff application and the staff dashboard:** `worker/index.js`. It runs for `/site.json`, `/dashboard/settings`, `/dashboard/access`, `/dashboard/post`, `/dashboard/act`, `/dashboard/applications`, `/dashboard/leave`, `/dashboard/appeals`, `/dashboard/members`, `/dashboard/messages`, `/dashboard/support`, `/dashboard/analytics`, `/dashboard/audit`, `/staff/me`, `/settings/me`, `/talk`, `/support/chat`, `/apply`, `/login`, `/callback`, `/logout`, `/submit`, `/appeals/me`, `/appeals/send`, `/leave/me`, `/leave/send`, `/leave/withdraw`, `/interactions` and `/gateway`. Don't give a website page one of these addresses. The pages people see, `/staff`, `/staff/form`, `/roles`, `/settings`, `/chat`, `/support` and `/done`, are normal website pages. They ask the Worker who is signed in, and the form sends its answers to `/submit`. The bot posts them in the staff channel, with the CV or other files the applicant added, and only the status is stored, in the D1 database. After that, `worker/bot/review.ts` sends the answers to the same Cloudflare AI as tickets. The owner of the server gets a DM with a short description and what the AI thought, and that DM has Approve and Deny. In the settings, staff can switch the review off, choose when the owner gets the DM, and let the AI deny, or approve and deny, when it is sure. By default a person decides. `/chat` is a private conversation on the website, stored by `worker/talk.ts`. A signed-in member can open one with staff who switched messages on. The same chats are under Your chats in the staff dashboard. `/support` is a help page with search, topics and common questions, and a support chat stored by `worker/support.ts`. A chat button on every other page opens the same assistant beside the page. Refreshing starts a new chat. Anyone signed in can use it, also someone who is not in the server. The same AI as Discord tickets answers first. When it can’t help, or the person asks, staff are told in Discord and answer under Support on the dashboard. Who may answer is the Support role under Access. Closed chats go after 3 months.
- **Appeals:** `/appeals` is a normal page that asks the Worker for the cases of the signed-in person. It is the only page where people outside the server can sign in, so someone who was banned can use it. `worker/bot/appeals.ts` does the rest, for the website, the dashboard and the buttons in Discord.
- **Staff leave:** staff ask for time off on the dashboard, under Your leave, or with `/loa request`. Who counts as staff is set under Access on the dashboard. Administrators decide, and so do the roles they choose there, with the buttons in Discord or on the dashboard. `worker/bot/leave.ts` does all of it, and `src/lib/leave.ts` holds the questions and the rules for the days.
- **The Discord bot:** `worker/bot/`, see below.

The staff application, the appeal form, the leave form and `/verify`, the last step for new members of the Discord server, have a [Cloudflare Turnstile](https://developers.cloudflare.com/turnstile/) check against bots: `src/components/bot-check.tsx` shows it, and `worker/index.js` refuses a form without a valid answer. On localhost it uses Cloudflare's test key, so put `TURNSTILE_SECRET=1x0000000000000000000000000000000AA` in `.dev.vars`.

Settings are in `wrangler.jsonc`, so change them there and not in the Cloudflare dashboard: the next deploy overwrites the dashboard. The secrets `DISCORD_BOT_TOKEN`, `SIGNING_SECRET` and `TURNSTILE_SECRET` are only stored in Cloudflare.

If the address of the site changes, add it to the Turnstile widget “Automata Devs website” in the Cloudflare dashboard, and update `url` in `src/lib/site.ts`, `ORIGIN` in `wrangler.jsonc`, and the redirect and interactions addresses in the Discord Developer Portal.

## Staff dashboard

`/dashboard` is where staff change the website, the bot and the Discord server. They sign in with Discord, and `worker/dashboard.js` asks Discord for their roles on every request. The owner and administrators of the server get in and can change everything. Under Access they choose which other roles can open each part. Everyone who counts as staff also gets in, but without a part of their own they only see the Overview, Your chats and Your leave. The old address `/leave` leads there.

The dashboard has its own menu and none of the website's header and footer: `src/components/chrome.tsx` leaves those out. The website shows a link to it only when `/dashboard/access` says that the signed-in person can open it. Everyone else goes to `/dashboard` by its address.

- **Finding the way:** `src/app/dashboard/views.ts` names every part and sorts the menu by what people come to do: what needs an answer, the server, your own things, and managing. Numbers in the menu say how many wait. `shell.tsx` draws the menu, the bar at the bottom of a small screen and the search (Ctrl K or /), which finds every part and every setting the person can open. Only where you are, what waits and the main button are filled. Everything else stays quiet.
- **Lists:** applications, leave requests, appeals, members and settings all use `desk.tsx`: the list on the left and what is open beside it, or in its place on a small screen. Each item has its own address, such as `#applications=<id>`, `#members=<id>` or `#welcome` for a setting, so the back button and a shared link work.

- **Website settings:** `src/lib/website.ts`. Pages are built with the defaults from there and `src/lib/site.ts`, and `useSite()` in `src/lib/live.ts` replaces them with what staff saved. A change is visible within about a minute. Link previews, search engines and visitors without JavaScript see the defaults.
- **Bot and server settings:** `src/lib/settings.ts`. On the dashboard they sit behind one Settings entry in the menu, in the parts Website, Bot, Server and Access, with one search for all of them. The staff application form is under Website.
- **Applications, members and analytics:** `worker/team.ts`. The answers and files of an application stay in the staff channel, and the dashboard reads them there. Files are attachments of that message, so deleting it deletes them too. `worker/uploads.ts` checks their type and size. Actions such as a kick need the same permission as in Discord and run the bot's own code, so both follow the same rules. The analytics table `stats` has one row per day and nothing about who. Bans come from Discord itself, so bans given there are in the list too. Seeing members needs the Server Members Intent, which the bot switches on by itself when Discord allows it.
- **Post a message:** `worker/messages.ts` posts what staff write as the bot, as a plain message or as the same card as `/announce`. The role under Access is enough for it. People can only post in channels they see in Discord.
- **Overview:** `src/app/dashboard/overview.tsx`. It shows what waits for an answer, shortcuts and the numbers, only for the parts someone can open.

- **Saving:** settings have no save buttons of their own, on the dashboard or on the settings page. `src/components/save-bar.tsx` (Motion) comes up when something was changed, saves everything at once, and shakes when someone tries to leave first.
- **A person's own settings:** `/settings`, saved by `worker/preferences.ts`. Profile, appearance and privacy sit in tabs. Appearance covers the look, text size, spacing, links, the name in the header, the clock, motion, contrast and width. Staff also have their own tab, for where the dashboard opens and whether posting asks first. Each person saves their own. `src/components/look.tsx` applies them after sign-in.
- **Toasts:** `toast` in `src/components/ui/toast.tsx` (Sonner) says how an action went. Sonner writes its own `<style>`, so `scripts/headers.mjs` allows exactly that one. Success goes away by itself, a problem stays until it is closed or the next try.
- **A new setting:** add a field to one of those lists. The dashboard draws it and the Worker checks it, without other code.

- **Audit log:** `worker/audit.ts`. Everything staff do on the dashboard, with the bot in Discord, and with Discord's own timeout, kick and ban goes in the table `dashboard_log`. A new staff action has to call `audit()` itself. Other changes in Discord, such as a channel someone made, are only in Discord's audit log and the bot's log channel. Entries go after 90 days.

Everyone who can change something also sees the last changes in their own parts, and who made them.

## The Discord bot

Every feature is one file in `worker/bot/` that exports a `Part`: its commands, buttons and forms, the events it listens to and its planned work. `parts.ts` is the list.

| Part of the server | Commands |
| --- | --- |
| Everyone | `/help` `/projects` `/links` `/server` `/user` `/faq` `/roles` `/poll` `/remind` `/reminders` `/afk` |
| Community | `/suggest` `/rank` `/leaderboard` `/giveaway` `/announce`, starboard, welcome messages, project updates |
| Moderation | `/warn` `/timeout` `/kick` `/ban` `/unban` `/cases` `/purge` `/slowmode` `/lock` `/unlock` `/role add` `/security` `/lockdown`, message reports, tickets, server log, AutoMod, protection against raids, hacked accounts and staff or bots that destroy the server |
| Staff | `/settings` `/panel` `/fire` `/loa request`, staff applications |

- **Settings:** `src/lib/settings.ts` lists every setting with its default. `/settings` in Discord and the staff dashboard both draw their forms from it, and `worker/settings.ts` checks and saves. Add a field there and it shows up in both.
- **Commands** are given to Discord by the bot itself, within 15 minutes after a deploy and right after a settings change. Commands of a feature that is off disappear.
- **Database:** `worker/schema.ts` creates missing tables by itself. Only add to it.
- **Look:** cards from `worker/bot/ui.ts`. Every icon of the website is also an emoji of the bot: cream with an ink edge and no background, and the official social logos in white. After adding or changing an icon, run `node scripts/bot-icons.mjs`; the bot uploads new ones. After a redraw, also raise `VERSION` in `worker/bot/ui.ts`.
- **Permissions the bot needs:** View Channels, Send Messages, Manage Messages, Read Message History, Create Private Threads, Create Public Threads, Send Messages in Threads, Manage Threads, Manage Channels, Manage Roles, Manage Server, Kick Members, Ban Members, Timeout Members, View Audit Log and Mention Everyone. Its role must be above every role it gives. It never needs Administrator.
- **Tickets:** `worker/bot/tickets.ts` makes a channel for each ticket that only the member and the bot see, and deletes it a day after the ticket is closed. `worker/bot/assistant.ts` holds what the AI (Cloudflare Workers AI) knows and its rules. It has no tools: it answers, or staff are called. Limits per conversation and per day are in `worker/bot/assistant.ts`, and tickets and the website support chat share the day. The AI needs the Message Content Intent, which the bot tries to switch on itself.
- **Events:** the connection in `presence.ts` only asks Discord for what the dashboard shows and switched-on features use. Open dashboards are connected to it too: `worker/live.ts` tells them that something changed, and `src/lib/follow.ts` then asks for it. A tab that nobody looks at is not connected. Welcome messages need the Server Members Intent, which the bot tries to switch on itself.

## Security headers

`npm run build` ends with `scripts/headers.mjs`, which adds the security headers to `out/_headers`. Every page gets its own content policy that lists its inline scripts by hash, so a script from another website can't run until you allow it there. Only Turnstile is allowed. The Worker adds the same headers to its own answers, from `worker/headers.js`.

`public/.well-known/security.txt` expires on 1 December 2027. Change the date before then.

## Legal pages

- **Every month:** delete applications that are more than 3 months past a denial, in the staff channel, the D1 database and Jotform. The privacy policy promises this, and nothing does it automatically.
- **When the staff application stores or sends something new:** update the privacy policy and its date.
- **Licences of others:** [LICENCES.md](LICENCES.md).

## Change things

- **The bot:** `src/lib/settings.ts` for settings, `worker/bot/` for what it does.
- **Staff roles:** `src/lib/roles.ts`, used by the website and by the bot's DMs.
- **Questions and terms of the staff application:** `src/lib/application.ts`, used by the form and by the Worker that checks the answers. About you is the same for every role. After that, each role has its own questions.
- **Projects, links, social media, the email address and the Discord invite:** `src/lib/site.ts`. Add a project there, then its icon in `src/lib/icons.ts` and its preview in `src/components/demos/`.
- **Colours, type, spacing and corners:** the top of `src/app/globals.css`. Two weights only, regular and `font-bold`.
- **Motion:** also in `src/app/globals.css`. Each page opens line by line (`Opening`, or the classes `open-line` and `rise`), what comes below glides in with the scroll (the class `reveal`), pages fade into each other, a project name travels to its page, the menu slides in, a ring turns while the dashboard loads (`src/components/loading.tsx`), the dashboard’s messages and its bar for unsaved changes come in at the edge, and things answer to hover and press. Text never waits for JavaScript, and nothing moves for someone who asked their device for less motion.
- **Pages:** `src/app/`. Add a new one to the menu in `src/components/header.tsx` too. The menu itself is `src/components/menu.tsx`.
- **Icons:** `src/lib/icons.ts`, see below.

## Project previews

Previews show the real thing, never an invented design. The person in them is d3v_c.

- **Keykeep and Refract:** screenshots of the running app at 390 by 780 pixels, saved at double size in `src/assets/projects/`. Take new ones when the app changes.
- **Nova AI and GitHub Releases:** screenshots of their own pages, saved in `src/assets/projects/`. Take new ones when those pages change.
- **Team Chat and Cogwright:** rebuilt here, because they only run inside Roblox Studio and Discord. Colours, sizes and words come from their code, so check them when that changes.

## Icons

Projects use their own icons, redrawn from their repositories in one colour with the same shapes. Every other icon except the platform logos is ours, drawn to match the logo: solid shapes kept apart by one even gap.

```tsx
<Icon name="download" />                              // next to words, sized with the text
<Icon name="missing" className="size-20" />           // any size
<Icon name="github" label="Our GitHub" />             // on its own, so screen readers need a label
```

To add one, put its path in `src/lib/icons.ts`. It is then in the `IconName` type, in `/icons.svg` and ready to use. Only add an icon that a page or the bot uses. The rules:

- **Grid:** 24 by 24. Stay about 2 units from the edge. Round and pointed shapes may go to 1, so they look as large as square ones.
- **Solid:** filled shapes only, no outlines. One path, one colour (`currentColor`), holes cut with the even-odd rule.
- **Gap:** parts that meet or overlap are 1.8 apart. Holes and slots are 2.4 to 2.8 wide.
- **Bars:** 3.2 thick with flat ends, up to 3.8 for a single bare stroke such as the check.
- **Corners:** bodies have three soft corners (radius 4.6) and one hard corner at the bottom left (0.5), like a speech bubble. Everything else has 0.5.
- **Angles:** slanted cuts lean like the legs of the A in the logo.
- **Balance:** centre by eye, and check at 16, 20, 24 and 52 pixels on cream and on ink.

The Discord, GitHub, Instagram, X and YouTube icons are the official logos, taken unchanged from [simple-icons](https://simpleicons.org). The marks belong to those companies, so don't redraw them.

## Credits

Made by the [Automata Devs](https://github.com/Automata-Devs) organization.
