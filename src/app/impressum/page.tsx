import type { Metadata } from "next";
import { A, Email, LegalPage } from "@/components/legal";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "Impressum",
  description: "Who runs the Automata Devs website, and how to reach us. In English and German.",
};

const address = <address className="not-italic">{site.legal.name}<br />{site.name}<br />{site.legal.address}</address>;

export default function Impressum() {
  return (
    <LegalPage
      title={["Impressum"]}
      en={{
        title: "Legal notice",
        clauses: [
          { title: "Who runs this website", body: <>{address}<p>This is the information that Article 3:15d of the Dutch Civil Code (Burgerlijk Wetboek) asks for. We operate from the Netherlands.</p></> },
          { title: "Contact", body: <><p>Email: <Email /></p><p>Discord: <A href={site.discord}>{site.discord}</A></p></> },
          { title: "Registration and VAT", body: <p>[TO FILL IN: KVK number and VAT identification number, or remove this part if there are none]</p> },
          { title: "Other people’s names and logos", body: <><p>Not affiliated with Roblox Corporation, Discord or Google. Names and logos of other companies belong to those companies. We use them only to say where our projects work and where to find us.</p><p>Links lead to websites that we don’t run. Their owners are responsible for them.</p></> },
          { title: "Open source", body: <p>This website uses open source software and an open source typeface. Their names and licences are in <a href="/licences.txt" className="underline decoration-2 underline-offset-4">licences.txt</a>.</p> },
        ],
      }}
      de={{
        title: "Impressum",
        clauses: [
          { title: "Wer diese Website betreibt", body: <>{address}<p>Das sind die Angaben, die Artikel 3:15d des niederländischen Bürgerlichen Gesetzbuchs (Burgerlijk Wetboek) verlangt. Wir betreiben die Website von den Niederlanden aus.</p></> },
          { title: "Kontakt", body: <><p>E-Mail: <Email /></p><p>Discord: <A href={site.discord}>{site.discord}</A></p></> },
          { title: "Registrierung und Umsatzsteuer", body: <p>[TO FILL IN: KVK-Nummer und Umsatzsteuer-Identifikationsnummer, oder diesen Teil entfernen, wenn es keine gibt]</p> },
          { title: "Namen und Logos anderer", body: <><p>Keine Verbindung zu Roblox Corporation, Discord oder Google. Namen und Logos anderer Unternehmen gehören diesen Unternehmen. Wir verwenden sie nur, um zu zeigen, wo unsere Projekte laufen und wo du uns findest.</p><p>Links führen zu Websites, die wir nicht betreiben. Für sie sind ihre Betreiber verantwortlich.</p></> },
          { title: "Open Source", body: <p>Diese Website nutzt Open-Source-Software und eine Open-Source-Schrift. Namen und Lizenzen stehen in <a href="/licences.txt" className="underline decoration-2 underline-offset-4">licences.txt</a>.</p> },
        ],
      }}
    />
  );
}
