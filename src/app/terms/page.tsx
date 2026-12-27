import type { Metadata } from "next";
import { A, Email, LegalPage, text } from "@/components/legal";
import { SiteLink } from "@/components/live";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "Terms of use",
      description: "The rules for using the Automata Devs website, the staff application, the appeals page and the support chat.",
};

export default function Terms() {
  return (
    <LegalPage
      title="Terms"
      clauses={[
        { title: "What these terms cover", body: <><p>This website, the staff application, the appeals page, the support chat and the staff dashboard of {site.name}. By using them you agree to these terms. You must be old enough to use Discord in your country.</p><p>Each project has its own terms, privacy policy and licence, linked on its page. Those apply when you use that project. Our Discord server has its own rules, which apply there.</p></> },
        { title: "Using the website", body: <><p>You can read every page for free and without an account. Please don’t try to break, overload or get around the security of the website, and don’t send automated requests in bulk.</p><p>Don’t use our forms to send spam, threats, or other people’s personal details without their permission.</p></> },
        { title: "Signing in", body: <p>You sign in with your Discord account. Keep it safe: what is done with it on this website counts as done by you. You can log out at any time in the menu.</p> },
        { title: "Applying for staff", body: <><p>All staff roles are volunteer and unpaid. Applying doesn’t give you a right to a place on the team. A person decides, unless our settings let an AI decide when it is sure. We may say no without giving a reason.</p><p>Answer honestly. We can remove an application, or a place on the team, if answers turn out to be untrue, or if someone breaks the server rules or the staff terms.</p></> },
        { title: "Appeals", body: <p>You can appeal a moderation decision once per case. A person looks at it and answers. Their answer is final for that case.</p> },
        { title: "Support", body: <p>The support chat is for help with our projects. An AI answers first and can be wrong. You can ask for a person. Don’t send passwords, tokens or other people’s personal details. We may close a chat that is abusive or has nothing to do with our projects.</p> },
        { title: "Our content", body: <p>The texts, images, logo and icons on this website belong to {site.name}, unless said otherwise. You may link to any page. Ask us before you copy anything else. The software and typeface this website uses keep their own licences, listed in <a href="/licences.txt" className={text}>licences.txt</a>.</p> },
        { title: "Links to other websites", body: <p>We link to GitHub, Discord, the Roblox Creator Store and other websites that we don’t run. Their own terms apply there.</p> },
        { title: "No guarantees", body: <p>We build this website and our projects with care, but we can’t promise that they are always available, free of errors or suitable for your purpose. Nothing in these terms limits rights that you have under the law of your country, such as consumer rights.</p> },
        { title: "Which law applies", body: <p>Dutch law, because we run {site.name} from the Netherlands. If you live in another country of the European Union, the consumer rights of your own country still protect you.</p> },
        { title: "Changes", body: <p>We may change these terms when the website changes. The date of the last change is below. Last change: 27 December 2026.</p> },
        { title: "Questions", body: <p>Email <Email subject="Terms" /> or ask in <SiteLink to="discord" className={text}>our Discord server</SiteLink>. How we handle your data is in our <A href="/privacy">privacy policy</A>.</p> },
      ]}
    />
  );
}
