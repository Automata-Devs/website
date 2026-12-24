import graphite from "@/assets/projects/refract-graphite.webp";
import riso from "@/assets/projects/refract-riso.webp";
import scrapbook from "@/assets/projects/refract-scrapbook.webp";
import sunprint from "@/assets/projects/refract-sunprint.webp";
import { Screens } from "./screens";

const alt = (look: string) => `The Refract page of d3v_c in the ${look} look, with links to Team Chat, Keykeep, Cogwright and Discord.`;

export const RefractDemo = () => (
  <Screens
    label="Choose a look"
    screens={[
      { label: "Graphite", src: graphite, alt: alt("Graphite") },
      { label: "Riso print", src: riso, alt: alt("Riso print") },
      { label: "Sun print", src: sunprint, alt: alt("Sun print") },
      { label: "Scrapbook", src: scrapbook, alt: alt("Scrapbook") },
    ]}
  />
);
