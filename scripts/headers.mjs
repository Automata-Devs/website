// Runs after `next build`. Writes the security headers for every file to out/_headers, with a content policy per page
// that allows only the scripts Next.js wrote into that page, by their hash.
import { createHash } from "node:crypto";
import { appendFileSync, globSync, readFileSync } from "node:fs";
import { headers } from "../worker/headers.js";

const hash = (text) => `'sha256-${createHash("sha256").update(text).digest("base64")}'`;
const inline = (html, tag) => [...new Set([...html.matchAll(new RegExp(`<${tag}(?![^>]*(?: src=|application/))[^>]*>(.*?)</${tag}>`, "gs"))].map(([, text]) => hash(text)))];

const policy = (html) => [
  "default-src 'self'",
  `script-src 'self' ${inline(html, "script").join(" ")}`,
  // The hash of nothing: Motion adds an empty style tag and fills it from a script, which is allowed.
  `style-src 'self' ${hash("")} ${inline(html, "style").join(" ")}`,
  "style-src-attr 'unsafe-inline'",
  "object-src 'none'",
  "base-uri 'none'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

const rules = [["/*", ...Object.entries(headers).map(([name, value]) => `${name}: ${value}`)]];
for (const file of globSync("**/*.html", { cwd: "out" })) {
  const path = `/${file.replace(/(^index)?\.html$/, "")}`;
  // "!" takes away the policy from /*, because two policies would both apply.
  rules.push([path, "! Content-Security-Policy", `Content-Security-Policy: ${policy(readFileSync(`out/${file}`, "utf8"))}`]);
}

// Cloudflare ignores what goes over its limits, and then a page would lose its policy.
const long = rules.flat().find((line) => line.length > 1990);
if (long || rules.length > 95) throw new Error(`Too much for Cloudflare's _headers file: ${long?.slice(0, 200) ?? `${rules.length} rules`}`);

appendFileSync("out/_headers", rules.map(([path, ...lines]) => `${path}\n${lines.map((line) => `  ${line}\n`).join("")}`).join(""));
console.log(`Security headers written for ${rules.length - 1} pages.`);
