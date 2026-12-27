import type { IconName } from "./icons";

/** Clause titles and text from the privacy policy, the terms and the Impressum, so search can find a sentence on those pages. */
export const legalSearch: { page: string; href: string; icon: IconName; title: string; text: string }[] = [
  {
    "page": "Privacy",
    "href": "/privacy",
    "icon": "lock",
    "title": "Who is responsible",
    "text": "Automata Devs, run from the Netherlands. Email: automatadevs@gmail.com This policy covers this website, the staff application and its Discord bot. Each project has its own privacy policy, linked on its page."
  },
  {
    "page": "Privacy",
    "href": "/privacy",
    "icon": "lock",
    "title": "In short",
    "text": "You can read every page without an account. There are no ads and no trackers. We only count how many visits the website gets per day. Apart from technical logs that go after 7 days, we only store something about you when you sign in, save your settings, apply for the staff team, appeal a decision, ask for leave as staff, use the support chat, change something on the staff dashboard or use our Discord bot. You can ask for a copy of your data, or have it deleted, at any time."
  },
  {
    "page": "Privacy",
    "href": "/privacy",
    "icon": "lock",
    "title": "Visiting the website",
    "text": "Cloudflare delivers this website for us. To do that, it processes your IP address, the page you ask for, the time, and details your browser sends, such as its name and version. When a page loads its current settings, and when you use the staff application, the appeals page or the staff dashboard, Cloudflare also keeps a technical log of the request for us, so we can find errors and stop abuse. We removed the part of the address that holds the sign-in code from that log. Your answers are not in it. Logs are kept for up to 7 days. We also count how many visits the website gets per day. That is only a number, without anything about you. We count sign-in tries per IP address, and sent applications, appeals, leave requests, dashboard changes and look-ups for mentions per person, for about a minute, to stop floods."
  },
  {
    "page": "Privacy",
    "href": "/privacy",
    "icon": "lock",
    "title": "The check against bots",
    "text": "Before you send an application, an appeal or a leave request on the website, and before our Discord server opens for you as a new member, Cloudflare Turnstile checks that you’re not a bot. It loads from Cloudflare when you get to that part of the form. It looks at your IP address and at technical details of your browser and device, and sometimes asks you to tick a box. It doesn’t read what you write in the form. We only get to know whether you passed, and we don’t store that. Cloudflare also uses these details to get better at telling people and bots apart, and decides about that itself. If it keeps going wrong, email us and a person helps you. More is in Cloudflare’s privacy information about Turnstile ."
  },
  {
    "page": "Privacy",
    "href": "/privacy",
    "icon": "lock",
    "title": "Cookies and browser storage",
    "text": "There are none until you sign in. After that, we only use what the staff application, the appeals page and the staff dashboard need, so there is no cookie banner: __Host-apply : a cookie with random codes that protect the Discord sign-in. It is deleted when you come back from Discord, or after 10 minutes. __Host-me : a cookie that keeps you signed in. It holds your Discord user ID, your username and the time you signed in, with a signature so nobody can change it. It ends after 30 days, or when you sign out. application: followed by your username: your unsent answers, kept in the browser’s session storage on your own device. They go away when you send the form or close the tab. Files you add are not kept there."
  },
  {
    "page": "Privacy",
    "href": "/privacy",
    "icon": "lock",
    "title": "Signing in with Discord",
    "text": "When you choose “Continue with Discord” or “Log in with Discord”, you go to Discord and decide there whether to share your account with us. Discord then gives us access to your basic profile. We take your user ID from it, and our bot looks up your username and whether you are in our server. We don’t get your email address, password or messages, and we don’t keep the access that Discord gave us. Text fields can mention people and channels. When you type @ or # there, our bot asks Discord who is in our server and which channels you can see. Your browser then gets the usernames, display names and profile pictures of our members and the names of those channels, and we don’t keep that list. The pictures come from Discord through our server, so Discord doesn’t see your IP address. Only people who are signed in and in our server get it. A mention puts the user ID of that member in the text."
  },
  {
    "page": "Privacy",
    "href": "/privacy",
    "icon": "lock",
    "title": "Your settings",
    "text": "On the settings page you can save a display name, pronouns, whether the website is cream, ink, or follows this device, the size of the text, how close the sections sit, whether links are always underlined, whether your name shows next to your picture, whether times use a 24-hour or 12-hour clock, whether pages stay still, whether the contrast is high, whether pages are wider, whether you appear on the About page, and whether people can message you from that page. Staff can also choose which part of the dashboard opens first, and whether posting as the bot asks once more. Each person has their own settings. Messages are off unless you switch them on. A person who is signed in and in our server can then open a private chat with you on this website. We store that chat: both user IDs, the text and the time. It is not sent to Discord, and nobody else can read it. Either of you can ask us to delete it. Our database also holds the settings you saved, with your user ID, until you put them back or ask us to delete them. They are not in the sign-in cookie. The About page shows the display name, pronouns and staff roles of staff who left themselves on the list, with the picture Discord already shows the server. When applicants or members have rated how a staff member handled an application chat or a ticket, the About page also shows that staff member’s average rating. It does not show who gave a rating. Putting yourself back on the list, or a new name, can take a few minutes to show. Your Discord username, picture, password and sign-in are not changed here. Discord decides about those."
  },
  {
    "page": "Privacy",
    "href": "/privacy",
    "icon": "lock",
    "title": "Applying for the staff team",
    "text": "We ask for your time zone, your available hours, the role you want, and questions about that role, including your experience and your reasons. Each role has its own questions. You can also add files, such as your CV, but you don’t have to. The age question is only checked: we don’t store or pass on that answer. Please leave out sensitive details, such as your health, religion or home address, also in your files. Your answers and files go to the staff channel of our Discord server, with your username and user ID. They are not in our own database. When the files come in, our website only checks their type and size. That database holds your user ID, a number for the application, the times and the decision, who decided, and the role you got. People with the “Automata Staff” role, administrators of our server and staff they give access to can read your answers and open your files, in the staff channel or on the staff dashboard, which loads them from there. Only staff with the Manage Server permission can decide, and the AI described below when it is allowed to. Other applicants can’t see your application. When the AI review is switched on, an AI model that Cloudflare runs for us reads your answers. It does not read your files, and we do not send the age answer. Cloudflare says it doesn’t keep them after the answer or train AI with them. Staff who can change the bot’s settings choose whether the AI only recommends, or also decides when it is sure. A recommendation goes to the owner as a DM with a short description and what the AI thought: good enough, not good enough, or unsure. The owner can approve or deny from that DM, and staff with the Manage Server permission can decide in the staff channel or on the dashboard. When the AI decides, it approves the role you applied for, or denies the application and lets you apply again. You hear that decision from the bot. They can also have the bot skip the DM, or send it only when a person is needed. Until someone decides, our database also holds the role you applied for, and which DM the owner got when there was one, so the bot can update it. The description itself is only in that DM. Staff who can open applications on the dashboard can also ask the AI to read the open ones again. That result is shown there and is not kept. Staff can ask you follow-up questions, which our bot sends you as a DM. Your replies to the bot are read from Discord and shown on the staff dashboard. Our database only notes which staff member sent each question, who closed the chat and when, and the rating you give it, and deletes that together with the application. That rating counts toward the average on the About page while we still have it. Before we had our own form, we used Jotform. A few applications from that time are still stored there, for as long as the times below allow."
  },
  {
    "page": "Privacy",
    "href": "/privacy",
    "icon": "lock",
    "title": "Appealing a decision",
    "text": "On the appeals page you see the warnings, timeouts, kicks and bans on your account, with the reason and the username of who gave them. For that, our bot looks up your cases in our database and asks Discord whether you are banned. You can sign in there without being in our server. If you appeal, our database holds your text, your user ID, the time, the decision, who decided and their answer. The bot also posts your appeal in a staff channel of our Discord server. Staff with access to that channel or to appeals on the staff dashboard can read it. A person decides, never a computer."
  },
  {
    "page": "Privacy",
    "href": "/privacy",
    "icon": "lock",
    "title": "The support chat",
    "text": "On the support page, and from the chat button on the other pages, you sign in with Discord and write what you need. Refreshing the page ends that chat and starts a new one. You don’t have to be in our server. Our database holds your user ID, your username, the messages, the times, whether the chat is open, and which staff member took it. An AI model that Cloudflare runs for us answers first. Each time you write, we send the messages of that chat to it. Cloudflare says it doesn’t keep them after the answer or train AI with them. We don’t send your username to the AI. The AI only answers and never decides anything about you. When it can’t help, or you ask for a person, staff who can answer support are told in Discord, with your username and a number for the chat, not the messages. The staff member who takes the chat can read everything in it. Administrators of our server can open a chat too. A closed chat is deleted after 3 months. You can ask us to delete it earlier."
  },
  {
    "page": "Privacy",
    "href": "/privacy",
    "icon": "lock",
    "title": "Asking for leave as staff",
    "text": "Staff can ask for time off on the staff dashboard or with /loa request . Our database then holds your user ID, the days, the reason you chose, whether we can reach you, what else you wrote, the time, the decision, who decided and their answer. The bot also posts your request in a staff channel of our Discord server. Everyone who can see that channel, administrators and staff with access to leave on the staff dashboard can read it, so please leave out private details such as your health. A person decides, never a computer. If you withdraw a request before there is an answer, we delete it and the bot’s post about it right away."
  },
  {
    "page": "Privacy",
    "href": "/privacy",
    "icon": "lock",
    "title": "The staff dashboard",
    "text": "Staff change the website, the bot and our Discord server there, and post messages as the bot. They can also see staff applications, leave requests and appeals, and who is in our server: usernames, display names, roles, join dates and moderation cases. The dashboard asks Discord and our database for that each time and doesn’t keep a copy. Each time someone opens or saves something, our bot looks up their roles in our server to see what they can open. It also does this when someone who is signed in visits the website, to know whether to show them a link to the dashboard. When staff change or decide something, on the dashboard or with our bot in Discord, we store their user ID and username, what they did and when. For a setting, we also store the start of the old and new value. The same goes for a timeout, kick or ban that staff give in Discord itself. If it was about a member, such as a new role or a kick, the entry has that member’s username. Other staff who can open the same part of the dashboard, or its audit log, see this without the user ID."
  },
  {
    "page": "Privacy",
    "href": "/privacy",
    "icon": "lock",
    "title": "Messages from our bot",
    "text": "Our bot sends you a direct message on Discord when we receive your application, when there is a decision, and when your application or your place on the staff team is removed, or when you may apply again after a block. It also tells you when staff warn you, give you a timeout or end it, or kick or ban you, with the username of who did it, and what the answer to your appeal or your leave request is. A message can include your role and a reason. Approving or removing someone also changes their role in our server."
  },
  {
    "page": "Privacy",
    "href": "/privacy",
    "icon": "lock",
    "title": "Our bot in the Discord server",
    "text": "Our bot also helps to run our Discord server. Staff choose which of these are switched on. With your Discord user ID, our database then holds: Moderation: warnings, timeouts, kicks and bans, with the reason, the time and who gave them. Also those that staff give with Discord’s own buttons. Levels: your XP and when you last earned some. The bot sees that you sent a message and where, and doesn’t store its text or use it for this. Tickets: the topic, the times, how often the AI answered, who helps you, and the rating you give that staff member after the ticket is closed. The conversation itself is only in Discord, in a private channel that stays after the ticket is closed, until our staff delete it. You can ask us to delete it. When a ticket is closed, the bot sends the member who opened it a copy of the conversation in a DM, with buttons to rate the staff member who took it. We don’t keep that copy in our database. The rating counts toward that staff member’s average on the About page for as long as we keep the ticket. Suggestions, votes, giveaways you joined and your reminders, with the text you wrote. Away messages: that you’re away, since when, the reason if you give one, and where the bot last told someone. Everyone in a channel where you use /afk or are mentioned can see the reason. To know when you’re back and who to tell, the bot looks at who sent a message and who is mentioned in it, not at its text. A ticket is a private conversation between you and our bot. When staff have the AI switched on, it answers first: each time you write, our bot sends your question, the last messages of that ticket and its topic to an AI model that Cloudflare runs for us. Cloudflare says it doesn’t keep them after the answer or train AI with them. We don’t send your username, but do leave personal details out of your messages. The AI only answers and never decides anything about you. To let our bot read your ticket, Discord also sends it the text of other messages in our server. It doesn’t use that text for the AI. If the AI can’t help, or you ask for a person with the button, the staff member who takes your ticket joins it and can read everything in it. The owner and administrators of our server can always open it, because Discord lets them see everything. To protect the server, our bot looks at how many people join in a minute, how old a new account is, and whether someone posts the same link or file in several channels. For that it keeps messages with a link or file, and who wrote them, in its memory for about a minute, not in our database. If the same one is in 3 channels within a minute, the bot deletes the copies and gives a timeout of a day, because the account may be hacked. That is stored as a moderation case, without the text. If staff set a lowest age for accounts, the bot removes accounts that are newer. The bot also counts how many channels and roles staff delete and how many members they remove, and can take their staff roles away. If you think the bot was wrong, appeal it and a person looks at it. When you agree to the rules, the bot gives you a personal link to our website for the check against bots. The link holds your user ID, your username and the time, with a signature so nobody can change it, and works for 15 minutes. If you pass, the bot gives you the roles that open the server. We don’t store the link. When you report a message, the bot posts the message, your username and your reason in a staff channel. Until you send the report, it keeps the message for up to an hour. Staff can also get a message when someone joins, leaves or changes something in the server. To put changes that are close together in one message, the bot remembers them, with the user IDs, for about 5 minutes after the last one. Several warnings within 30 days can lead to a timeout by itself. If you think that’s wrong, appeal it and a person looks at it."
  },
  {
    "page": "Privacy",
    "href": "/privacy",
    "icon": "lock",
    "title": "How long we keep it",
    "text": "Your answers and files, the decision and your status: 3 months after a denial. If you join the staff team, 3 months after you leave it. If we decided that you can’t apply again: your user ID and that decision, for as long as it applies. Your answers and files still go after 3 months. Leave requests of staff: 90 days after the last day of the leave. The audit log of what staff did: 90 days. From the bot: moderation and your appeals about it for 1 year, a ban without an end date for as long as we need it, what our database holds about tickets for 3 months, giveaways for 30 days after they end, and levels for 1 year after your last message. Reminders go when they are sent, and an away message when you write again, or after 90 days. Suggestions and votes stay until you ask us to delete them. Emails: 3 months after the last message about your question. Your settings: until you clear them or ask us to delete them. Chats on the website: until you or the other person asks us to delete them. Support chats on the website: 3 months after the chat is closed. Database backups: up to 30 days after something is deleted. The bot and the dashboard delete their data by themselves. Everything else, also what the bot posted in Discord, we delete by hand. You don’t have to wait: ask us and we delete it earlier, unless we need part of it for a legal reason or to uphold a decision that you can’t apply again. The bot’s messages to you stay in your own Discord chat."
  },
  {
    "page": "Privacy",
    "href": "/privacy#your-data",
    "icon": "lock",
    "title": "Get a copy, or have it deleted",
    "text": "Email automatadevs@gmail.com or message a moderator in our Discord server . Say whether you want a copy, a correction or a deletion, and give your Discord username. We may ask you to confirm from that Discord account, so nobody else gets your data. We answer within one month, and it’s free."
  },
  {
    "page": "Privacy",
    "href": "/privacy",
    "icon": "lock",
    "title": "Other services we use",
    "text": "Cloudflare, Inc. (United States) hosts the website, the staff application, the bot and their database on our behalf, checks that forms are not sent by bots, and runs the AI that answers tickets and reads staff applications. The database is set to stay in the European Union. Logs and backups of the service can be processed in other countries. Discord Netherlands B.V. (Netherlands) and Discord, Inc. (United States) run the sign-in, our server and direct messages. Discord decides for itself how it handles your account. Google Ireland Limited (Ireland) and Google LLC (United States) handle emails you send us, because we use Gmail. Jotform Inc. (United States) stores the few earlier applications."
  },
  {
    "page": "Privacy",
    "href": "/privacy",
    "icon": "lock",
    "title": "Data outside the EU",
    "text": "These companies can process data in the United States and other countries. Cloudflare, Discord, Google and Jotform take part in the EU-US Data Privacy Framework, which the European Commission accepts as adequate protection. Where it doesn’t apply, they say they use the European Commission’s standard contractual clauses. Ask us if you want to know more."
  },
  {
    "page": "Privacy",
    "href": "/privacy",
    "icon": "lock",
    "title": "Why we are allowed to",
    "text": "Signing in, the settings you save, answering your support chat, reviewing your application, appeal or leave request and telling you the decision: you ask us to, before we agree to work together or decide again (Art. 6(1)(b) GDPR). Delivering the website, keeping it secure, keeping bots out of our forms, finding errors, answering emails, knowing which staff member changed a setting, upholding decisions that someone can’t apply again, and running and moderating our Discord server with the bot: our legitimate interest in a site and a community that work and are safe (Art. 6(1)(f) GDPR). The cookies and storage above: they are strictly necessary for what you ask for (Article 11.7a of the Dutch Telecommunications Act). You don’t have to give us any data. Without it, we can’t take your application."
  },
  {
    "page": "Privacy",
    "href": "/privacy",
    "icon": "lock",
    "title": "Your rights",
    "text": "You can ask us for access to your data, a correction, deletion, a limit on how we use it, or a copy to take elsewhere. You can object to anything we do because of our legitimate interest. You can also complain to a data protection authority. Ours is the Autoriteit Persoonsgegevens in the Netherlands. You can also go to the one in the EU country where you live or work."
  },
  {
    "page": "Privacy",
    "href": "/privacy",
    "icon": "lock",
    "title": "If you are under 16",
    "text": "You must be at least 13, and old enough to use Discord in your country, to apply. If you are under 16, talk to a parent or guardian first. They can also ask us for a copy of your data or have it deleted. If you think that someone who is too young has applied, tell us and we delete it."
  },
  {
    "page": "Privacy",
    "href": "/privacy",
    "icon": "lock",
    "title": "Changes",
    "text": "We update this page when the website changes. Last change: 27 December 2026."
  },
  {
    "page": "Terms",
    "href": "/terms",
    "icon": "edit",
    "title": "What these terms cover",
    "text": "This website, the staff application, the appeals page, the support chat and the staff dashboard of Automata Devs. By using them you agree to these terms. You must be old enough to use Discord in your country. Each project has its own terms, privacy policy and licence, linked on its page. Those apply when you use that project. Our Discord server has its own rules, which apply there."
  },
  {
    "page": "Terms",
    "href": "/terms",
    "icon": "edit",
    "title": "Using the website",
    "text": "You can read every page for free and without an account. Please don’t try to break, overload or get around the security of the website, and don’t send automated requests in bulk. Don’t use our forms to send spam, threats, or other people’s personal details without their permission."
  },
  {
    "page": "Terms",
    "href": "/terms",
    "icon": "edit",
    "title": "Signing in",
    "text": "You sign in with your Discord account. Keep it safe: what is done with it on this website counts as done by you. You can log out at any time in the menu."
  },
  {
    "page": "Terms",
    "href": "/terms",
    "icon": "edit",
    "title": "Applying for staff",
    "text": "All staff roles are volunteer and unpaid. Applying doesn’t give you a right to a place on the team. A person decides, unless our settings let an AI decide when it is sure. We may say no without giving a reason. Answer honestly. We can remove an application, or a place on the team, if answers turn out to be untrue, or if someone breaks the server rules or the staff terms."
  },
  {
    "page": "Terms",
    "href": "/terms",
    "icon": "edit",
    "title": "Appeals",
    "text": "You can appeal a moderation decision once per case. A person looks at it and answers. Their answer is final for that case."
  },
  {
    "page": "Terms",
    "href": "/terms",
    "icon": "edit",
    "title": "Support",
    "text": "The support chat is for help with our projects. An AI answers first and can be wrong. You can ask for a person. Don’t send passwords, tokens or other people’s personal details. We may close a chat that is abusive or has nothing to do with our projects."
  },
  {
    "page": "Terms",
    "href": "/terms",
    "icon": "edit",
    "title": "Our content",
    "text": "The texts, images, logo and icons on this website belong to Automata Devs, unless said otherwise. You may link to any page. Ask us before you copy anything else. The software and typeface this website uses keep their own licences, listed in licences.txt ."
  },
  {
    "page": "Terms",
    "href": "/terms",
    "icon": "edit",
    "title": "Links to other websites",
    "text": "We link to GitHub, Discord, the Roblox Creator Store and other websites that we don’t run. Their own terms apply there."
  },
  {
    "page": "Terms",
    "href": "/terms",
    "icon": "edit",
    "title": "No guarantees",
    "text": "We build this website and our projects with care, but we can’t promise that they are always available, free of errors or suitable for your purpose. Nothing in these terms limits rights that you have under the law of your country, such as consumer rights."
  },
  {
    "page": "Terms",
    "href": "/terms",
    "icon": "edit",
    "title": "Which law applies",
    "text": "Dutch law, because we run Automata Devs from the Netherlands. If you live in another country of the European Union, the consumer rights of your own country still protect you."
  },
  {
    "page": "Terms",
    "href": "/terms",
    "icon": "edit",
    "title": "Changes",
    "text": "We may change these terms when the website changes. The date of the last change is below. Last change: 27 December 2026."
  },
  {
    "page": "Terms",
    "href": "/terms",
    "icon": "edit",
    "title": "Questions",
    "text": "Email automatadevs@gmail.com or ask in our Discord server . How we handle your data is in our privacy policy ."
  },
  {
    "page": "Impressum",
    "href": "/impressum",
    "icon": "link",
    "title": "Who runs this website",
    "text": "Automata Devs, a game and software dev community run from the Netherlands. It is not a registered company and has no VAT number."
  },
  {
    "page": "Impressum",
    "href": "/impressum",
    "icon": "link",
    "title": "Contact",
    "text": "Email: automatadevs@gmail.com Discord:"
  },
  {
    "page": "Impressum",
    "href": "/impressum",
    "icon": "link",
    "title": "Other people’s names and logos",
    "text": "Not affiliated with Roblox Corporation, Discord or Google. Names and logos of other companies belong to those companies. We use them only to say where our projects work and where to find us. Links lead to websites that we don’t run. Their owners are responsible for them."
  },
  {
    "page": "Impressum",
    "href": "/impressum",
    "icon": "link",
    "title": "Open source",
    "text": "This website uses open source software and an open source typeface. Their names and licences are in licences.txt ."
  }
];
