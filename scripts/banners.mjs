// Renders the link preview banner of every page: src/app/**/opengraph-image.png and its alt text,
// and public/og/<project>.png for the project pages. Run after changing a page's title or the logo:
//   node scripts/banners.mjs
// Needs Playwright with Chromium (not a dependency of the site; any global install works).
import { createRequire } from "node:module";
import fs from "node:fs";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");
const require = createRequire(path.join(root, "package.json"));
let chromium;
try { ({ chromium } = require("playwright")); } catch { ({ chromium } = createRequire("/")("playwright")); }

const { icons } = await import(path.join(root, "src/lib/icons.ts"));
const { projects } = await import(path.join(root, "src/lib/site.ts"));
const logoFile = fs.readFileSync(path.join(root, "src/components/logo.tsx"), "utf8");
const shape = (name) => logoFile.match(new RegExp(`${name}: "([^"]+)"`))[1];
const viewBox = logoFile.match(/viewBox = "([^"]+)"/)[1];
const font = (pkg, file) => fs.readFileSync(path.join(root, "node_modules/@fontsource-variable", pkg, "files", file)).toString("base64");
const mona = font("mona-sans", "mona-sans-latin-wdth-normal.woff2");
const hubot = font("hubot-sans", "hubot-sans-latin-wdth-normal.woff2");

const ink = "#1c1d20", cream = "#fdf8ed";
const logo = (style) => `<svg viewBox="${viewBox}" style="${style}"><path d="${shape("a") + shape("leg") + shape("orbit") + shape("star")}"/></svg>`;
const icon = (name, style) => `<svg viewBox="0 0 24 24" style="${style}"><path d="${icons[name]}"/></svg>`;

/** One banner: page name, one line under it, and a big picture on the right. */
const html = ({ title, line, art, dark }) => `<style>
@font-face{font-family:M;src:url(data:font/woff2;base64,${mona});font-weight:200 900;font-stretch:75% 125%}
@font-face{font-family:H;src:url(data:font/woff2;base64,${hubot});font-weight:200 900;font-stretch:75% 125%}
*{margin:0;box-sizing:border-box}
body{width:1200px;height:630px;overflow:hidden;position:relative;font-family:M;background:${dark ? ink : cream};color:${dark ? cream : ink}}
svg{position:absolute;fill:currentColor;overflow:visible}
.brand{position:absolute;left:64px;top:56px;display:flex;align-items:center;gap:16px;font-size:30px;font-weight:750;font-stretch:112%;letter-spacing:-.01em}
.text{position:absolute;left:64px;bottom:60px;display:flex;flex-direction:column;gap:24px}
.brand svg{position:static;height:44px}
h1{width:660px;margin-left:-4px;font-size:${title.length > 12 ? 104 : 132}px;line-height:.9;letter-spacing:-.035em;font-weight:750;font-stretch:112%}
p{width:620px;font-family:H;font-size:29px;line-height:1.3;opacity:.75}
</style>
<div class="brand">${logo("")}Automata Devs</div>${art}<div class="text"><h1>${title}</h1><p>${line}</p></div>`;

const big = (name) => icon(name, "right:80px;top:150px;width:330px");
const star = icon("star", "right:70px;top:70px;width:72px");

const pages = [
  { dir: "", title: "Bots, plugins, mods", line: "Software for Discord, Roblox Studio, Android and the web.", art: logo("right:64px;top:150px;width:380px") },
  { dir: "about", title: "About us", line: "Who Automata Devs is and how we work.", art: big("people") + star },
  { dir: "projects", title: "Projects", line: "What each one does and how to get it.", art: big("code") + star },
  { dir: "roles", title: "Staff roles", line: "What each role does, needs and expects.", art: big("roles") + star },
  { dir: "staff", title: "Staff wanted", line: "Apply for the staff team with your Discord account.", art: big("apply") + star, dark: true },
  { dir: "staff/form", title: "Your application", line: "Apply for the Automata Devs staff team.", art: big("edit") + star, dark: true },
  { dir: "done", title: "Application sent", line: "We will let you know on Discord.", art: big("success") + star, dark: true },
  { dir: "join", title: "Join us", line: "Join the Discord server or the staff team.", art: big("discord") + star, dark: true },
  { dir: "appeals", title: "Appeals", line: "See a warning, timeout, kick or ban and appeal it.", art: big("gavel") + star },
  { dir: "privacy", title: "Privacy", line: "What we store about you and how to have it deleted.", art: big("lock") + star },
  { dir: "impressum", title: "Impressum", line: "Who runs this website and how to reach us.", art: big("mail") + star },
  { dir: "verify", title: "Verify", line: "Show that you are a person to get into the server.", art: big("shield") + star },
  { dir: "status", title: "Status", line: "Is the website or the bot down right now?", art: big("pending") + star },
  { dir: "news", title: "News", line: "Announcements and new releases.", art: big("event") + star },
  { dir: "terms", title: "Terms", line: "The rules for the website, the staff application and appeals.", art: big("check") + star },
  { dir: "settings", title: "Settings", line: "Your name, how the site looks, and who can see you.", art: big("style") + star },
  { dir: "chat", title: "Chat", line: "A private conversation on this website.", art: big("messages") + star },
  { dir: "dashboard", title: "Staff dashboard", line: "Where staff run the website, the bot and the server.", art: big("crown") + star, dark: true },
];

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
const shot = async (file, banner) => {
  await page.setContent(html(banner));
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: file });
};

for (const p of pages) {
  const dir = path.join(root, "src/app", p.dir);
  if (!fs.existsSync(dir)) continue; // a page that is not on this branch
  await shot(path.join(dir, "opengraph-image.png"), p);
  fs.writeFileSync(path.join(dir, "opengraph-image.alt.txt"), `Automata Devs. ${p.title}`);
}
fs.mkdirSync(path.join(root, "public/og"), { recursive: true });
for (const p of projects) {
  await shot(path.join(root, "public/og", `${p.slug}.png`), { title: p.name, line: p.kind[0].toUpperCase() + p.kind.slice(1) + ".", art: big(p.slug) + star });
}
await browser.close();
