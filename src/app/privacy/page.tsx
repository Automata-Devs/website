import type { Metadata } from "next";
import { A, Email, LegalPage, text, type Clause } from "@/components/legal";
import { SiteLink } from "@/components/live";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "Privacy policy",
  description: "What this website and the staff application store about you, who can see it and how to have it deleted. In English and German.",
};

const cloudflare = "https://www.cloudflare.com/privacypolicy/";
const discord = "https://discord.com/privacy";
const google = "https://policies.google.com/privacy";
const jotform = "https://www.jotform.com/privacy/";
const authority = "https://www.autoriteitpersoonsgegevens.nl/een-tip-of-klacht-indienen-bij-de-ap";
const Code = ({ children }: { children: string }) => <strong className="wrap-anywhere">{children}</strong>;

// Every sentence describes what worker/index.js and the pages do. Change them together, in both languages.
const en: Clause[] = [
  { title: "Who is responsible", body: <><p>{site.name}, run from the Netherlands. Email: <Email /></p><p>This policy covers this website, the staff application and its Discord bot. Each project has its own privacy policy, linked on its page.</p></> },
  { title: "In short", body: <ul>
    <li>You can read every page without an account.</li>
    <li>There are no ads, no analytics and no trackers.</li>
    <li>Apart from technical logs that go after 7 days, we only store something about you when you sign in, apply for the staff team, change something on the staff dashboard or use our Discord bot.</li>
    <li>You can ask for a copy of your data, or have it deleted, at any time.</li>
  </ul> },
  { title: "Visiting the website", body: <><p>Cloudflare delivers this website for us. To do that, it processes your IP address, the page you ask for, the time, and details your browser sends, such as its name and version.</p><p>When a page loads its current settings, and when you use the staff application or the staff dashboard, Cloudflare also keeps a technical log of the request for us, so we can find errors and stop abuse. We removed the part of the address that holds the sign-in code from that log. Your answers are not in it. Logs are kept for up to 7 days.</p><p>We also count how many visits the website gets per day. That is only a number, without anything about you.</p><p>We count sign-in tries per IP address, and sent applications and dashboard changes per person, for about a minute, to stop floods.</p></> },
  { title: "Cookies and browser storage", body: <><p>There are none until you sign in. After that, we only use what the staff application and the staff dashboard need, so there is no cookie banner:</p><ul>
    <li><Code>__Host-apply</Code>: a cookie with random codes that protect the Discord sign-in. It is deleted when you come back from Discord, or after 10 minutes.</li>
    <li><Code>__Host-me</Code>: a cookie that keeps you signed in. It holds your Discord user ID, your username and the time you signed in, with a signature so nobody can change it. It ends after 30 days, or when you sign out.</li>
    <li><Code>application:</Code> followed by your username: your unsent answers, kept in the browser’s session storage on your own device. They go away when you send the form or close the tab.</li>
  </ul></> },
  { title: "Signing in with Discord", body: <><p>When you choose “Continue with Discord”, you go to Discord and decide there whether to share your account with us. Discord then gives us access to your basic profile. We take your user ID from it, and our bot looks up your username and whether you are in our server. We don’t get your email address, password or messages, and we don’t keep the access that Discord gave us.</p></> },
  { title: "Applying for the staff team", body: <><p>We ask for your time zone, your available hours, the role you want, your experience and your reasons. The age question is only checked: we don’t store or pass on that answer. Please leave out sensitive details, such as your health, religion or home address.</p><p>Your answers go to the staff channel of our Discord server, with your username and user ID. They are not in our own database. That database holds your user ID, a number for the application, the times and the decision, who decided, and the role you got.</p><p>People with the “Automata Staff” role, administrators of our server and staff they give access to can read your answers, in the staff channel or on the staff dashboard, which loads them from there. Only staff with the Manage Server permission can decide. Other applicants can’t see your application. A person decides, never a computer.</p><p>Before we had our own form, we used Jotform. A few applications from that time are still stored there, for as long as the times below allow.</p></> },
  { title: "The staff dashboard", body: <p>Staff change the website, the bot and our Discord server there. They can also see staff applications, and who is in our server: usernames, display names, roles, join dates and moderation cases. The dashboard asks Discord and our database for that each time and doesn’t keep a copy. Each time someone opens or saves something, our bot looks up their roles in our server to see what they can open. It also does this when someone who is signed in visits the website, to know whether to show them a link to the dashboard. When someone saves a change, we store their user ID and username, what they changed and when. If that was about a member, such as a new role or a kick, the entry has that member’s username. Other staff who can open the same part of the dashboard see this, without the user ID.</p> },
  { title: "Messages from our bot", body: <p>Our bot sends you a direct message on Discord when we receive your application, when there is a decision, and when you are removed from the staff team. A message can include your role and a reason. Approving or removing someone also changes their role in our server.</p> },
  { title: "Our bot in the Discord server", body: <><p>Our bot also helps to run our Discord server. Staff choose which of these are switched on. With your Discord user ID, our database then holds:</p><ul>
    <li>Moderation: warnings, timeouts, kicks and bans, with the reason, the time and who gave them.</li>
    <li>Levels: your XP and when you last earned some. The bot sees that you sent a message and where, and doesn’t store or use its text.</li>
    <li>Tickets: the topic, the times and who helps you. The conversation itself is only in Discord.</li>
    <li>Suggestions, votes, giveaways you joined and your reminders, with the text you wrote.</li>
    <li>New members: that you still have to accept the server rules, until you do.</li>
  </ul><p>When you report a message, the bot posts the message, your username and your reason in a staff channel. Until you send the report, it keeps the message for up to an hour. Staff can also get a message when someone joins, leaves or changes something in the server. Several warnings within 30 days can lead to a timeout by itself. If you think that’s wrong, tell a moderator and a person looks at it.</p></> },
  { title: "How long we keep it", body: <><ul>
    <li>Your answers, the decision and your status: 3 months after a denial. If you join the staff team, 3 months after you leave it.</li>
    <li>If we decided that you can’t apply again: your user ID and that decision, for as long as it applies. Your answers still go after 3 months.</li>
    <li>Changes on the staff dashboard: 90 days. Older ones are deleted when the next change is saved.</li>
    <li>From the bot: moderation for 1 year, tickets for 3 months, giveaways for 30 days after they end, and levels for 1 year after your last message. Reminders go when they are sent. Suggestions and votes stay until you ask us to delete them.</li>
    <li>Emails: 3 months after the last message about your question.</li>
    <li>Database backups: up to 30 days after something is deleted.</li>
  </ul><p>The bot and the dashboard delete their data by themselves. Everything else, also what the bot posted in Discord, we delete by hand. You don’t have to wait: ask us and we delete it earlier, unless we need part of it for a legal reason or to uphold a decision that you can’t apply again. The bot’s messages to you stay in your own Discord chat.</p></> },
  { id: "your-data", title: "Get a copy, or have it deleted", body: <><p>Email <Email subject="My data" /> or message a moderator in <SiteLink to="discord" className={text}>our Discord server</SiteLink>. Say whether you want a copy, a correction or a deletion, and give your Discord username.</p><p>We may ask you to confirm from that Discord account, so nobody else gets your data. We answer within one month, and it’s free.</p></> },
  { title: "Other services we use", body: <ul>
    <li><A href={cloudflare}>Cloudflare, Inc.</A> (United States) hosts the website, the staff application, the bot and their database on our behalf. The database is set to stay in the European Union. Logs and backups of the service can be processed in other countries.</li>
    <li><A href={discord}>Discord Netherlands B.V.</A> (Netherlands) and Discord, Inc. (United States) run the sign-in, our server and direct messages. Discord decides for itself how it handles your account.</li>
    <li><A href={google}>Google Ireland Limited</A> (Ireland) and Google LLC (United States) handle emails you send us, because we use Gmail.</li>
    <li><A href={jotform}>Jotform Inc.</A> (United States) stores the few earlier applications.</li>
  </ul> },
  { title: "Data outside the EU", body: <p>These companies can process data in the United States and other countries. Cloudflare, Discord, Google and Jotform take part in the EU-US Data Privacy Framework, which the European Commission accepts as adequate protection. Where it doesn’t apply, they say they use the European Commission’s standard contractual clauses. Ask us if you want to know more.</p> },
  { title: "Why we are allowed to", body: <><ul>
    <li>Signing in, reviewing your application and telling you the decision: you ask us to, before we agree to work together (Art. 6(1)(b) GDPR).</li>
    <li>Delivering the website, keeping it secure, finding errors, answering emails, knowing which staff member changed a setting, upholding decisions that someone can’t apply again, and running and moderating our Discord server with the bot: our legitimate interest in a site and a community that work and are safe (Art. 6(1)(f) GDPR).</li>
    <li>The cookies and storage above: they are strictly necessary for what you ask for (Article 11.7a of the Dutch Telecommunications Act).</li>
  </ul><p>You don’t have to give us any data. Without it, we can’t take your application.</p></> },
  { title: "Your rights", body: <><p>You can ask us for access to your data, a correction, deletion, a limit on how we use it, or a copy to take elsewhere. <strong>You can object to anything we do because of our legitimate interest.</strong></p><p>You can also complain to a data protection authority. Ours is the <A href={authority}>Autoriteit Persoonsgegevens</A> in the Netherlands. You can also go to the one in the EU country where you live or work.</p></> },
  { title: "If you are under 16", body: <p>You must be at least 13, and old enough to use Discord in your country, to apply. If you are under 16, talk to a parent or guardian first. They can also ask us for a copy of your data or have it deleted. If you think that someone who is too young has applied, tell us and we delete it.</p> },
  { title: "Changes", body: <p>We update this page when the website changes. Last change: 25 December 2026.</p> },
];

const de: Clause[] = [
  { title: "Wer verantwortlich ist", body: <><p>{site.name}, betrieben von den Niederlanden aus. E-Mail: <Email /></p><p>Diese Erklärung gilt für diese Website, die Staff-Bewerbung und den zugehörigen Discord-Bot. Jedes Projekt hat eine eigene Datenschutzerklärung, die auf seiner Seite verlinkt ist.</p></> },
  { title: "Kurz gesagt", body: <ul>
    <li>Du kannst jede Seite ohne Konto lesen.</li>
    <li>Es gibt keine Werbung, keine Analyse und keine Tracker.</li>
    <li>Außer technischen Protokollen, die nach 7 Tagen gelöscht werden, speichern wir nur dann etwas über dich, wenn du dich anmeldest, dich für das Staff-Team bewirbst, im Staff-Dashboard etwas änderst oder unseren Discord-Bot nutzt.</li>
    <li>Du kannst jederzeit eine Kopie deiner Daten oder ihre Löschung verlangen.</li>
  </ul> },
  { title: "Besuch der Website", body: <><p>Cloudflare liefert diese Website für uns aus. Dafür verarbeitet Cloudflare deine IP-Adresse, die aufgerufene Seite, die Uhrzeit und Angaben, die dein Browser sendet, zum Beispiel seinen Namen und seine Version.</p><p>Wenn eine Seite ihre aktuellen Einstellungen lädt und wenn du die Staff-Bewerbung oder das Staff-Dashboard nutzt, speichert Cloudflare für uns außerdem ein technisches Protokoll der Anfrage. So können wir Fehler finden und Missbrauch stoppen. Den Teil der Adresse mit dem Anmeldecode haben wir aus dem Protokoll entfernt. Deine Antworten stehen nicht darin. Protokolle werden bis zu 7 Tage gespeichert.</p><p>Wir zählen Anmeldeversuche pro IP-Adresse sowie gesendete Bewerbungen und Änderungen im Dashboard pro Person für etwa eine Minute, um Massenanfragen zu stoppen.</p></> },
  { title: "Cookies und Speicher im Browser", body: <><p>Bis du dich anmeldest, gibt es keine. Danach nutzen wir nur, was die Staff-Bewerbung und das Staff-Dashboard brauchen. Deshalb gibt es kein Cookie-Banner:</p><ul>
    <li><Code>__Host-apply</Code>: ein Cookie mit zufälligen Codes, die die Anmeldung mit Discord schützen. Es wird gelöscht, wenn du von Discord zurückkommst, oder nach 10 Minuten.</li>
    <li><Code>__Host-me</Code>: ein Cookie, das dich angemeldet hält. Es enthält deine Discord-Nutzer-ID, deinen Nutzernamen und den Zeitpunkt der Anmeldung, mit einer Signatur, damit niemand es ändern kann. Es endet nach 30 Tagen oder wenn du dich abmeldest.</li>
    <li><Code>application:</Code> gefolgt von deinem Nutzernamen: deine noch nicht gesendeten Antworten, im Sitzungsspeicher (Session Storage) des Browsers auf deinem eigenen Gerät. Sie verschwinden, wenn du das Formular sendest oder den Tab schließt.</li>
  </ul></> },
  { title: "Anmeldung mit Discord", body: <p>Wenn du „Continue with Discord“ wählst, kommst du zu Discord und entscheidest dort, ob du dein Konto mit uns teilst. Discord gibt uns dann Zugriff auf dein Basisprofil. Wir entnehmen ihm deine Nutzer-ID, und unser Bot ruft deinen Nutzernamen ab und prüft, ob du auf unserem Server bist. Wir bekommen weder deine E-Mail-Adresse noch dein Passwort oder deine Nachrichten, und wir speichern den Zugriff nicht, den Discord uns gegeben hat.</p> },
  { title: "Bewerbung für das Staff-Team", body: <><p>Wir fragen nach deiner Zeitzone, deiner verfügbaren Zeit, der gewünschten Rolle, deiner Erfahrung und deinen Gründen. Die Frage nach dem Alter wird nur geprüft: Diese Antwort speichern wir nicht und geben sie nicht weiter. Bitte schreib keine sensiblen Angaben hinein, etwa zu Gesundheit, Religion oder deiner Wohnadresse.</p><p>Deine Antworten gehen mit deinem Nutzernamen und deiner Nutzer-ID in den Staff-Kanal unseres Discord-Servers. Sie stehen nicht in unserer eigenen Datenbank. Die Datenbank enthält deine Nutzer-ID, eine Nummer für die Bewerbung, die Zeitpunkte und die Entscheidung, wer entschieden hat und welche Rolle du bekommen hast.</p><p>Personen mit der Rolle „Automata Staff“ und Administratoren unseres Servers können deine Antworten lesen. Nur Staff mit der Berechtigung „Server verwalten“ kann entscheiden. Andere Bewerber können deine Bewerbung nicht sehen. Es entscheidet immer ein Mensch, nie ein Computer.</p><p>Vor unserem eigenen Formular haben wir Jotform genutzt. Einige Bewerbungen aus dieser Zeit sind dort noch gespeichert, so lange wie es die Fristen unten erlauben.</p></> },
  { title: "Das Staff-Dashboard", body: <p>Dort ändert das Staff-Team die Website, den Bot und unseren Discord-Server. Jedes Mal, wenn jemand etwas öffnet oder speichert, ruft unser Bot die Rollen dieser Person auf unserem Server ab, um zu prüfen, was sie öffnen darf. Das passiert auch, wenn jemand angemeldet die Website besucht, damit wir wissen, ob wir einen Link zum Dashboard zeigen. Wenn jemand eine Änderung speichert, speichern wir die Nutzer-ID und den Nutzernamen, welche Einstellungen geändert wurden und wann. Andere Staff-Mitglieder, die denselben Teil des Dashboards öffnen dürfen, sehen das, aber ohne die Nutzer-ID.</p> },
  { title: "Nachrichten von unserem Bot", body: <p>Unser Bot schickt dir eine Direktnachricht auf Discord, wenn deine Bewerbung ankommt, wenn es eine Entscheidung gibt und wenn du aus dem Staff-Team entfernt wirst. Eine Nachricht kann deine Rolle und eine Begründung enthalten. Mit einer Zusage oder Entfernung ändert sich auch deine Rolle auf unserem Server.</p> },
  { title: "Unser Bot auf dem Discord-Server", body: <><p>Unser Bot hilft auch beim Betrieb unseres Discord-Servers. Das Staff-Team entscheidet, welche dieser Funktionen eingeschaltet sind. Unsere Datenbank enthält dann zusammen mit deiner Discord-Nutzer-ID:</p><ul>
    <li>Moderation: Verwarnungen, Timeouts, Kicks und Banns, mit Begründung, Zeitpunkt und wer sie ausgesprochen hat.</li>
    <li>Level: deine XP und wann du zuletzt welche bekommen hast. Der Bot sieht, dass und wo du eine Nachricht geschrieben hast. Den Text speichert und nutzt er nicht.</li>
    <li>Tickets: das Thema, die Zeitpunkte und wer dir hilft. Das Gespräch selbst steht nur in Discord.</li>
    <li>Vorschläge, Abstimmungen, Gewinnspiele, bei denen du mitmachst, und deine Erinnerungen, mit dem Text, den du geschrieben hast.</li>
    <li>Neue Mitglieder: dass du die Serverregeln noch annehmen musst, bis du das getan hast.</li>
  </ul><p>Wenn du eine Nachricht meldest, schickt der Bot die Nachricht, deinen Nutzernamen und deine Begründung in einen Staff-Kanal. Bis du die Meldung absendest, bewahrt er die Nachricht höchstens eine Stunde auf. Das Staff-Team kann auch eine Nachricht bekommen, wenn jemand beitritt, geht oder etwas am Server ändert. Mehrere Verwarnungen innerhalb von 30 Tagen können automatisch zu einem Timeout führen. Wenn du das für falsch hältst, sag es der Moderation, dann prüft es ein Mensch.</p></> },
  { title: "Wie lange wir Daten speichern", body: <><ul>
    <li>Deine Antworten, die Entscheidung und dein Status: 3 Monate nach einer Absage. Wenn du ins Staff-Team kommst, 3 Monate nachdem du es verlässt.</li>
    <li>Wenn du dich nicht erneut bewerben darfst: deine Nutzer-ID und diese Entscheidung, solange sie gilt. Deine Antworten werden trotzdem nach 3 Monaten gelöscht.</li>
    <li>Änderungen im Staff-Dashboard: 90 Tage. Ältere werden gelöscht, wenn die nächste Änderung gespeichert wird.</li>
    <li>Vom Bot: Moderation 1 Jahr, Tickets 3 Monate, Gewinnspiele 30 Tage nach ihrem Ende und Level 1 Jahr nach deiner letzten Nachricht. Erinnerungen werden gelöscht, sobald sie gesendet sind. Vorschläge und Abstimmungen bleiben, bis du uns um Löschung bittest.</li>
    <li>E-Mails: 3 Monate nach der letzten Nachricht zu deiner Frage.</li>
    <li>Sicherungen der Datenbank: bis zu 30 Tage nach einer Löschung.</li>
  </ul><p>Der Bot und das Dashboard löschen ihre Daten selbst. Alles andere, auch was der Bot in Discord geschrieben hat, löschen wir von Hand. Du musst nicht warten: Wenn du uns fragst, löschen wir früher, außer wir brauchen einen Teil aus rechtlichen Gründen oder um eine Sperre für neue Bewerbungen durchzusetzen. Die Nachrichten des Bots bleiben in deinem eigenen Discord-Chat.</p></> },
  { id: "deine-daten", title: "Kopie oder Löschung verlangen", body: <><p>Schreib an <Email subject="Meine Daten" /> oder an die Moderation auf <SiteLink to="discord" className={text}>unserem Discord-Server</SiteLink>. Sag, ob du eine Kopie, eine Berichtigung oder eine Löschung möchtest, und nenne deinen Discord-Nutzernamen.</p><p>Wir bitten dich vielleicht um eine Bestätigung von diesem Discord-Konto, damit niemand anderes deine Daten bekommt. Wir antworten innerhalb eines Monats. Das kostet nichts.</p></> },
  { title: "Andere Dienste, die wir nutzen", body: <ul>
    <li><A href={cloudflare}>Cloudflare, Inc.</A> (USA) betreibt in unserem Auftrag die Website, die Staff-Bewerbung, den Bot und ihre Datenbank. Die Datenbank ist so eingestellt, dass sie in der Europäischen Union bleibt. Protokolle und Sicherungen des Dienstes können in anderen Ländern verarbeitet werden.</li>
    <li><A href={discord}>Discord Netherlands B.V.</A> (Niederlande) und Discord, Inc. (USA) betreiben die Anmeldung, unseren Server und die Direktnachrichten. Discord entscheidet selbst, wie es mit deinem Konto umgeht.</li>
    <li><A href={google}>Google Ireland Limited</A> (Irland) und Google LLC (USA) verarbeiten E-Mails an uns, weil wir Gmail nutzen.</li>
    <li><A href={jotform}>Jotform Inc.</A> (USA) speichert die wenigen früheren Bewerbungen.</li>
  </ul> },
  { title: "Daten außerhalb der EU", body: <p>Diese Unternehmen können Daten in den USA und in anderen Ländern verarbeiten. Cloudflare, Discord, Google und Jotform nehmen am EU-US Data Privacy Framework teil, das die Europäische Kommission als angemessenen Schutz anerkennt. Wo es nicht gilt, nutzen sie nach eigenen Angaben die Standardvertragsklauseln der Europäischen Kommission. Frag uns, wenn du mehr wissen möchtest.</p> },
  { title: "Warum wir das dürfen", body: <><ul>
    <li>Anmeldung, Prüfung deiner Bewerbung und Mitteilung der Entscheidung: Du bittest uns darum, bevor wir eine Zusammenarbeit vereinbaren (Art. 6 Abs. 1 lit. b DSGVO).</li>
    <li>Auslieferung und Sicherheit der Website, Fehlersuche, Antworten auf E-Mails, die Nachvollziehbarkeit von Änderungen durch das Staff-Team, das Durchsetzen von Bewerbungssperren sowie Betrieb und Moderation unseres Discord-Servers mit dem Bot: unser berechtigtes Interesse an einer Website und einer Community, die funktionieren und sicher sind (Art. 6 Abs. 1 lit. f DSGVO).</li>
    <li>Die oben genannten Cookies und Speicher: Sie sind unbedingt nötig für das, was du anforderst (Artikel 11.7a des niederländischen Telekommunikationsgesetzes).</li>
  </ul><p>Du musst uns keine Daten geben. Ohne sie können wir deine Bewerbung nicht annehmen.</p></> },
  { title: "Deine Rechte", body: <><p>Du kannst Auskunft über deine Daten, eine Berichtigung, die Löschung, eine Einschränkung der Verarbeitung oder eine Kopie zum Mitnehmen verlangen. <strong>Du kannst allem widersprechen, was wir auf unser berechtigtes Interesse stützen.</strong></p><p>Du kannst dich auch bei einer Datenschutzbehörde beschweren. Für uns zuständig ist die <A href={authority}>Autoriteit Persoonsgegevens</A> in den Niederlanden. Du kannst dich auch an die Behörde in dem EU-Land wenden, in dem du lebst oder arbeitest.</p></> },
  { title: "Wenn du unter 16 bist", body: <p>Für eine Bewerbung musst du mindestens 13 und alt genug sein, um Discord in deinem Land zu nutzen. Wenn du unter 16 bist, sprich vorher mit deinen Eltern oder Erziehungsberechtigten. Auch sie können eine Kopie deiner Daten oder die Löschung verlangen. Wenn du glaubst, dass sich jemand beworben hat, der zu jung ist, sag es uns und wir löschen die Bewerbung.</p> },
  { title: "Änderungen", body: <p>Wir passen diese Seite an, wenn sich die Website ändert. Letzte Änderung: 25. Dezember 2026.</p> },
];

export default function Privacy() {
  return <LegalPage title="Privacy" en={{ title: "Privacy policy", clauses: en }} de={{ title: "Datenschutzerklärung", clauses: de }} />;
}
