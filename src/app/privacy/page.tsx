import type { Metadata } from "next";
import { A, Email, LegalPage, text, type Clause } from "@/components/legal";
import { SiteLink } from "@/components/live";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "Privacy policy",
  description: "What this website and the staff application store about you, who can see it and how to have it deleted.",
};

const cloudflare = "https://www.cloudflare.com/privacypolicy/";
const turnstile = "https://www.cloudflare.com/turnstile-privacy-policy/";
const discord = "https://discord.com/privacy";
const google = "https://policies.google.com/privacy";
const jotform = "https://www.jotform.com/privacy/";
const authority = "https://www.autoriteitpersoonsgegevens.nl/een-tip-of-klacht-indienen-bij-de-ap";
const Code = ({ children }: { children: string }) => <strong className="wrap-anywhere">{children}</strong>;

// Every sentence describes what worker/index.js and the pages do. Change them together.
const clauses: Clause[] = [
  { title: "Who is responsible", body: <><p>{site.name}, run from the Netherlands. Email: <Email /></p><p>This policy covers this website, the staff application and its Discord bot. Each project has its own privacy policy, linked on its page.</p></> },
  { title: "In short", body: <ul>
    <li>You can read every page without an account.</li>
    <li>There are no ads and no trackers. We only count how many visits the website gets per day.</li>
    <li>Apart from technical logs that go after 7 days, we only store something about you when you sign in, apply for the staff team, appeal a decision, change something on the staff dashboard or use our Discord bot.</li>
    <li>You can ask for a copy of your data, or have it deleted, at any time.</li>
  </ul> },
  { title: "Visiting the website", body: <><p>Cloudflare delivers this website for us. To do that, it processes your IP address, the page you ask for, the time, and details your browser sends, such as its name and version.</p><p>When a page loads its current settings, and when you use the staff application, the appeals page or the staff dashboard, Cloudflare also keeps a technical log of the request for us, so we can find errors and stop abuse. We removed the part of the address that holds the sign-in code from that log. Your answers are not in it. Logs are kept for up to 7 days.</p><p>We also count how many visits the website gets per day. That is only a number, without anything about you.</p><p>We count sign-in tries per IP address, and sent applications, appeals, dashboard changes and look-ups for mentions per person, for about a minute, to stop floods.</p></> },
  { title: "The check against bots", body: <p>Before you send an application or an appeal, Cloudflare Turnstile checks that you’re not a bot. It loads from Cloudflare when you get to that part of the form. It looks at your IP address and at technical details of your browser and device, and sometimes asks you to tick a box. It doesn’t read what you write in the form. We only get to know whether you passed, and we don’t store that. Cloudflare also uses these details to get better at telling people and bots apart, and decides about that itself. If it keeps going wrong, email us and a person helps you. More is in <A href={turnstile}>Cloudflare’s privacy information about Turnstile</A>.</p> },
  { title: "Cookies and browser storage", body: <><p>There are none until you sign in. After that, we only use what the staff application, the appeals page and the staff dashboard need, so there is no cookie banner:</p><ul>
    <li><Code>__Host-apply</Code>: a cookie with random codes that protect the Discord sign-in. It is deleted when you come back from Discord, or after 10 minutes.</li>
    <li><Code>__Host-me</Code>: a cookie that keeps you signed in. It holds your Discord user ID, your username and the time you signed in, with a signature so nobody can change it. It ends after 30 days, or when you sign out.</li>
    <li><Code>application:</Code> followed by your username: your unsent answers, kept in the browser’s session storage on your own device. They go away when you send the form or close the tab. Files you add are not kept there.</li>
  </ul></> },
  { title: "Signing in with Discord", body: <><p>When you choose “Continue with Discord” or “Log in with Discord”, you go to Discord and decide there whether to share your account with us. Discord then gives us access to your basic profile. We take your user ID from it, and our bot looks up your username and whether you are in our server. We don’t get your email address, password or messages, and we don’t keep the access that Discord gave us.</p><p>Text fields can mention people and channels. When you type @ or # there, our bot asks Discord who is in our server and which channels you can see. Your browser then gets the usernames, display names and profile pictures of our members and the names of those channels, and we don’t keep that list. The pictures come from Discord through our server, so Discord doesn’t see your IP address. Only people who are signed in and in our server get it. A mention puts the user ID of that member in the text.</p></> },
  { title: "Applying for the staff team", body: <><p>We ask for your time zone, your available hours, the role you want, your experience and your reasons. You can also add files, such as your CV, but you don’t have to. The age question is only checked: we don’t store or pass on that answer. Please leave out sensitive details, such as your health, religion or home address, also in your files.</p><p>Your answers and files go to the staff channel of our Discord server, with your username and user ID. They are not in our own database. When the files come in, our website only checks their type and size. That database holds your user ID, a number for the application, the times and the decision, who decided, and the role you got.</p><p>People with the “Automata Staff” role, administrators of our server and staff they give access to can read your answers and open your files, in the staff channel or on the staff dashboard, which loads them from there. Only staff with the Manage Server permission can decide. Other applicants can’t see your application. A person decides, never a computer.</p><p>Before we had our own form, we used Jotform. A few applications from that time are still stored there, for as long as the times below allow.</p></> },
  { title: "Appealing a decision", body: <><p>On the appeals page you see the warnings, timeouts, kicks and bans on your account, with the reason and the username of who gave them. For that, our bot looks up your cases in our database and asks Discord whether you are banned. You can sign in there without being in our server.</p><p>If you appeal, our database holds your text, your user ID, the time, the decision, who decided and their answer. The bot also posts your appeal in a staff channel of our Discord server. Staff with access to that channel or to appeals on the staff dashboard can read it. A person decides, never a computer.</p></> },
  { title: "The staff dashboard", body: <p>Staff change the website, the bot and our Discord server there, and post messages as the bot. They can also see staff applications and appeals, and who is in our server: usernames, display names, roles, join dates and moderation cases. The dashboard asks Discord and our database for that each time and doesn’t keep a copy. Each time someone opens or saves something, our bot looks up their roles in our server to see what they can open. It also does this when someone who is signed in visits the website, to know whether to show them a link to the dashboard. When staff change or decide something, on the dashboard or with our bot in Discord, we store their user ID and username, what they did and when. For a setting, we also store the start of the old and new value. The same goes for a timeout, kick or ban that staff give in Discord itself. If it was about a member, such as a new role or a kick, the entry has that member’s username. Other staff who can open the same part of the dashboard, or its audit log, see this without the user ID.</p> },
  { title: "Messages from our bot", body: <p>Our bot sends you a direct message on Discord when we receive your application, when there is a decision, and when your application or your place on the staff team is removed, or when you may apply again after a block. It also tells you when staff warn you, give you a timeout or end it, or kick or ban you, with the username of who did it, and what the answer to your appeal is. A message can include your role and a reason. Approving or removing someone also changes their role in our server.</p> },
  { title: "Our bot in the Discord server", body: <><p>Our bot also helps to run our Discord server. Staff choose which of these are switched on. With your Discord user ID, our database then holds:</p><ul>
    <li>Moderation: warnings, timeouts, kicks and bans, with the reason, the time and who gave them. Also those that staff give with Discord’s own buttons.</li>
    <li>Levels: your XP and when you last earned some. The bot sees that you sent a message and where, and doesn’t store or use its text.</li>
    <li>Tickets: the topic, the times and who helps you. The conversation itself is only in Discord.</li>
    <li>Suggestions, votes, giveaways you joined and your reminders, with the text you wrote.</li>
    <li>New members: that you still have to accept the server rules, until you do.</li>
  </ul><p>When you report a message, the bot posts the message, your username and your reason in a staff channel. Until you send the report, it keeps the message for up to an hour. Staff can also get a message when someone joins, leaves or changes something in the server. To put changes that are close together in one message, the bot remembers them, with the user IDs, for about 5 minutes after the last one. Several warnings within 30 days can lead to a timeout by itself. If you think that’s wrong, <a href="/appeals" className={text}>appeal it</a> and a person looks at it.</p></> },
  { title: "How long we keep it", body: <><ul>
    <li>Your answers and files, the decision and your status: 3 months after a denial. If you join the staff team, 3 months after you leave it.</li>
    <li>If we decided that you can’t apply again: your user ID and that decision, for as long as it applies. Your answers and files still go after 3 months.</li>
    <li>The audit log of what staff did: 90 days.</li>
    <li>From the bot: moderation and your appeals about it for 1 year, a ban without an end date for as long as we need it, tickets for 3 months, giveaways for 30 days after they end, and levels for 1 year after your last message. Reminders go when they are sent. Suggestions and votes stay until you ask us to delete them.</li>
    <li>Emails: 3 months after the last message about your question.</li>
    <li>Database backups: up to 30 days after something is deleted.</li>
  </ul><p>The bot and the dashboard delete their data by themselves. Everything else, also what the bot posted in Discord, we delete by hand. You don’t have to wait: ask us and we delete it earlier, unless we need part of it for a legal reason or to uphold a decision that you can’t apply again. The bot’s messages to you stay in your own Discord chat.</p></> },
  { id: "your-data", title: "Get a copy, or have it deleted", body: <><p>Email <Email subject="My data" /> or message a moderator in <SiteLink to="discord" className={text}>our Discord server</SiteLink>. Say whether you want a copy, a correction or a deletion, and give your Discord username.</p><p>We may ask you to confirm from that Discord account, so nobody else gets your data. We answer within one month, and it’s free.</p></> },
  { title: "Other services we use", body: <ul>
    <li><A href={cloudflare}>Cloudflare, Inc.</A> (United States) hosts the website, the staff application, the bot and their database on our behalf, and checks that forms are not sent by bots. The database is set to stay in the European Union. Logs and backups of the service can be processed in other countries.</li>
    <li><A href={discord}>Discord Netherlands B.V.</A> (Netherlands) and Discord, Inc. (United States) run the sign-in, our server and direct messages. Discord decides for itself how it handles your account.</li>
    <li><A href={google}>Google Ireland Limited</A> (Ireland) and Google LLC (United States) handle emails you send us, because we use Gmail.</li>
    <li><A href={jotform}>Jotform Inc.</A> (United States) stores the few earlier applications.</li>
  </ul> },
  { title: "Data outside the EU", body: <p>These companies can process data in the United States and other countries. Cloudflare, Discord, Google and Jotform take part in the EU-US Data Privacy Framework, which the European Commission accepts as adequate protection. Where it doesn’t apply, they say they use the European Commission’s standard contractual clauses. Ask us if you want to know more.</p> },
  { title: "Why we are allowed to", body: <><ul>
    <li>Signing in, reviewing your application or appeal and telling you the decision: you ask us to, before we agree to work together or decide again (Art. 6(1)(b) GDPR).</li>
    <li>Delivering the website, keeping it secure, keeping bots out of our forms, finding errors, answering emails, knowing which staff member changed a setting, upholding decisions that someone can’t apply again, and running and moderating our Discord server with the bot: our legitimate interest in a site and a community that work and are safe (Art. 6(1)(f) GDPR).</li>
    <li>The cookies and storage above: they are strictly necessary for what you ask for (Article 11.7a of the Dutch Telecommunications Act).</li>
  </ul><p>You don’t have to give us any data. Without it, we can’t take your application.</p></> },
  { title: "Your rights", body: <><p>You can ask us for access to your data, a correction, deletion, a limit on how we use it, or a copy to take elsewhere. <strong>You can object to anything we do because of our legitimate interest.</strong></p><p>You can also complain to a data protection authority. Ours is the <A href={authority}>Autoriteit Persoonsgegevens</A> in the Netherlands. You can also go to the one in the EU country where you live or work.</p></> },
  { title: "If you are under 16", body: <p>You must be at least 13, and old enough to use Discord in your country, to apply. If you are under 16, talk to a parent or guardian first. They can also ask us for a copy of your data or have it deleted. If you think that someone who is too young has applied, tell us and we delete it.</p> },
  { title: "Changes", body: <p>We update this page when the website changes. Last change: 25 December 2026.</p> },
];

export default function Privacy() {
  return <LegalPage title="Privacy" clauses={clauses} />;
}
