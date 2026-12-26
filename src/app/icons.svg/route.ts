import { channelIcons, icons, siteIcons } from "@/lib/icons";

export const dynamic = "force-static";

/** Every icon in one file, so a browser downloads the set once and the pages stay small. */
export function GET() {
  const symbols = Object.entries({ ...icons, ...siteIcons, ...channelIcons }).map(
    ([name, d]) => `<symbol id="${name}" viewBox="0 0 24 24"><path fill-rule="evenodd" d="${d}"/></symbol>`,
  );
  return new Response(`<svg xmlns="http://www.w3.org/2000/svg">${symbols.join("")}</svg>`, {
    headers: { "Content-Type": "image/svg+xml" },
  });
}
