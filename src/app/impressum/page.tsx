import type { Metadata } from "next";
import { Email, LegalPage, text } from "@/components/legal";
import { SiteLink } from "@/components/live";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "Impressum",
  description: "Who runs the Automata Devs website, and how to reach us. In English and German.",
};

export default function Impressum() {
  return (
    <LegalPage
      title="Impressum"
      en={{
        title: "Legal notice",
        clauses: [
          { title: "Who runs this website", body: <p>{site.name}, a game and software dev community run from the Netherlands. It is not a registered company and has no VAT number.</p> },
          { title: "Contact", body: <><p>Email: <Email /></p><p>Discord: <SiteLink to="discord" className={`${text} wrap-anywhere`} /></p></> },
          { title: "Other people’s names and logos", body: <><p>Not affiliated with Roblox Corporation, Discord or Google. Names and logos of other companies belong to those companies. We use them only to say where our projects work and where to find us.</p><p>Links lead to websites that we don’t run. Their owners are responsible for them.</p></> },
          { title: "Open source", body: <p>This website uses open source software and an open source typeface. Their names and licences are in <a href="/licences.txt" className={text}>licences.txt</a>.</p> },
        ],
      }}
      de={{
        title: "Impressum",
        clauses: [
          { title: "Wer diese Website betreibt", body: <p>{site.name}, eine Community für Spiele- und Softwareentwicklung, die von den Niederlanden aus betrieben wird. Sie ist kein eingetragenes Unternehmen und hat keine Umsatzsteuernummer.</p> },
          { title: "Kontakt", body: <><p>E-Mail: <Email /></p><p>Discord: <SiteLink to="discord" className={`${text} wrap-anywhere`} /></p></> },
          { title: "Namen und Logos anderer", body: <><p>Keine Verbindung zu Roblox Corporation, Discord oder Google. Namen und Logos anderer Unternehmen gehören diesen Unternehmen. Wir verwenden sie nur, um zu zeigen, wo unsere Projekte laufen und wo du uns findest.</p><p>Links führen zu Websites, die wir nicht betreiben. Für sie sind ihre Betreiber verantwortlich.</p></> },
          { title: "Open Source", body: <p>Diese Website nutzt Open-Source-Software und eine Open-Source-Schrift. Namen und Lizenzen stehen in <a href="/licences.txt" className={text}>licences.txt</a>.</p> },
        ],
      }}
    />
  );
}
