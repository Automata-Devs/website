import type { Metadata } from "next";
import { Email, LegalPage, text } from "@/components/legal";
import { SiteLink } from "@/components/live";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "Impressum",
  description: "Who runs the Automata Devs website, and how to reach us.",
};

export default function Impressum() {
  return (
    <LegalPage
      title="Impressum"
      clauses={[
        { title: "Who runs this website", body: <p>{site.name}, a game and software dev community run from the Netherlands. It is not a registered company and has no VAT number.</p> },
        { title: "Contact", body: <><p>Email: <Email /></p><p>Discord: <SiteLink to="discord" className={`${text} wrap-anywhere`} /></p></> },
        { title: "Other people’s names and logos", body: <><p>Not affiliated with Roblox Corporation, Discord or Google. Names and logos of other companies belong to those companies. We use them only to say where our projects work and where to find us.</p><p>Links lead to websites that we don’t run. Their owners are responsible for them.</p></> },
        { title: "Open source", body: <p>This website uses open source software and an open source typeface. Their names and licences are in <a href="/licences.txt" className={text}>licences.txt</a>.</p> },
      ]}
    />
  );
}
