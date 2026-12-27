import Link from "next/link";

const link = "underline underline-offset-4";

/** Shown before the Discord sign-in. It takes a whole line next to the buttons. */
export const SignInNote = () => (
  <p className="prose basis-full text-base text-muted-foreground">
    Signing in shows us your Discord username, user ID and whether you’re in our server. A cookie keeps you signed in for 30 days. <Link href="/privacy" className={link}>Privacy policy</Link>
  </p>
);

/** Shown before an application is sent. A new tab, so the form stays open. */
export const SubmitNote = () => (
  <p className="prose text-base text-muted-foreground">
    Your answers and files go to our staff channel on Discord, with your username and user ID. When the AI review is on, the AI reads the answers, and the owner of the server hears what it thought. We only use them to review your application. You can ask for a copy or have them deleted at any time. <a href="/privacy#your-data" target="_blank" rel="noreferrer" className={link}>Privacy policy (new tab)</a>
  </p>
);
