import codes from "@/assets/projects/keykeep-codes.webp";
import dark from "@/assets/projects/keykeep-dark.webp";
import menu from "@/assets/projects/keykeep-menu.webp";
import { Screens } from "./screens";

export const KeykeepDemo = () => (
  <Screens
    label="Choose a screen"
    screens={[
      { label: "Codes", src: codes, alt: "Keykeep with two-factor codes for GitHub, Roblox, Cloudflare and Discord, sorted into Work and Personal." },
      { label: "Dark", src: dark, alt: "The same list of codes in Keykeep's dark theme." },
      { label: "Menu", src: menu, alt: "Keykeep's menu with categories, importing, exporting, the quick guide and settings." },
    ]}
  />
);
