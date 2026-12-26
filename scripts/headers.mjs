// Runs after `next build`. Writes the security headers for every file to out/_headers, with a content policy per page
// that allows only the scripts Next.js wrote into that page, by their hash. Scripts that directly follow each other become
// one, because a long page has more of them than fit on one line of that file.
import { createHash } from "node:crypto";
import { appendFileSync, globSync, readFileSync, writeFileSync } from "node:fs";
import { headers } from "../worker/headers.js";

const hash = (text) => `'sha256-${createHash("sha256").update(text).digest("base64")}'`;
const inline = (html, tag) => [...new Set([...html.matchAll(new RegExp(`<${tag}(?![^>]*(?: src=|application/))[^>]*>(.*?)</${tag}>`, "gs"))].map(([, text]) => hash(text)))];

const joined = (html) => html.replace(/(?:<script>(?:(?!<\/script>).)*<\/script>){2,}/gs, (run) => `<script>${run.slice(8, -9).replaceAll("</script><script>", ";")}</script>`);

// The check that someone isn't a bot. On every page, because the policy of the first page stays when someone follows a link.
const turnstile = "https://challenges.cloudflare.com";

// The styles that Sonner adds by itself, for the messages on the dashboard. It and Motion begin with an empty <style>, which can do no harm.
const sonner = readFileSync("node_modules/sonner/dist/index.mjs", "utf8").match(/^__insertCSS\((".*")\);?$/m);
if (!sonner) throw new Error("Sonner's styles weren't found, so the content policy would block them.");
const added = `${hash(JSON.parse(sonner[1]))} ${hash("")}`;

const policy = (html) => [
  "default-src 'self'",
  // Profile pictures and pictures in the applicant chat come from Discord.
  "img-src 'self' https://cdn.discordapp.com https://media.discordapp.net",
  `script-src 'self' ${turnstile} ${inline(html, "script").join(" ")}`,
  `style-src 'self' ${added} ${inline(html, "style").join(" ")}`,
  "style-src-attr 'unsafe-inline'",
  `frame-src ${turnstile}`,
].join("; ");

const rules = [["/*", ...Object.entries(headers).map(([name, value]) => `${name}: ${value}`)]];
for (const file of globSync("**/*.html", { cwd: "out" })) {
  const path = `/${file.replace(/(^index)?\.html$/, "")}`;
  const html = joined(readFileSync(`out/${file}`, "utf8"));
  writeFileSync(`out/${file}`, html);
  rules.push([path, `Content-Security-Policy: ${policy(html)}`]);
}

// Cloudflare ignores what goes over its limits, and then a page would lose its policy.
const long = rules.flat().find((line) => line.length > 1990);
if (long || rules.length > 95) throw new Error(`Too much for Cloudflare's _headers file: ${long?.slice(0, 200) ?? `${rules.length} rules`}`);

appendFileSync("out/_headers", rules.map(([path, ...lines]) => `${path}\n${lines.map((line) => `  ${line}\n`).join("")}`).join(""));
console.log(`Security headers written for ${rules.length - 1} pages.`);
