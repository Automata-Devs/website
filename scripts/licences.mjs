// Runs after `next build`. Collects the licences of the packages the website is made with into out/licences.txt.
import { readFileSync, readdirSync, writeFileSync } from "node:fs";

const { packages } = JSON.parse(readFileSync("package-lock.json", "utf8"));
// Optional packages are build tools for one kind of computer. They never reach a visitor.
const folders = Object.keys(packages).filter((path) => path && !packages[path].dev && !packages[path].devOptional && !packages[path].optional && !packages[path].peer).sort();
const parts = folders.map((folder) => {
  const { name, license } = JSON.parse(readFileSync(`${folder}/package.json`, "utf8"));
  const file = readdirSync(folder).find((f) => /^licen[cs]e/i.test(f));
  return `${name} (${license})\n\n${file ? readFileSync(`${folder}/${file}`, "utf8").trim() : "This package comes without a licence file."}`;
});
parts.push(`shadcn/ui (MIT)\n\n${readFileSync("node_modules/react/LICENSE", "utf8").trim().replace(/^Copyright.*$/m, "Copyright (c) 2023 shadcn")}`);
parts.push("Platform logos from simple-icons (CC0-1.0)\n\nThe Discord, GitHub, Instagram, X and YouTube logos are trademarks of those companies.");
parts.push(`Channel icons from Discord's developer documentation (MIT)\n\n${readFileSync("node_modules/react/LICENSE", "utf8").trim().replace(/^Copyright.*$/m, "Copyright (c) 2016 Discord")}`);
writeFileSync("out/licences.txt", `Open source software, typefaces and icons used for the Automata Devs website.\n\n${parts.join(`\n\n${"-".repeat(72)}\n\n`)}\n`);
console.log(`Licences written for ${folders.length} packages.`);
