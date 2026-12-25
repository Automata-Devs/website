import Link from "next/link";

const link = "underline underline-offset-4";

/** Shown before the Discord sign-in. It takes a whole line next to the buttons. */
export const SignInNote = () => (
  <p className="max-w-[46ch] basis-full text-base font-medium">
    Signing in shows us your Discord username, user ID and whether you’re in our server. A cookie keeps you signed in for 30 days. <Link href="/privacy" className={link}>Privacy policy</Link>
  </p>
);

/** Shown before an application is sent. A new tab, so the form stays open. */
export const SubmitNote = () => (
  <p className="max-w-[46ch] text-base font-medium">
    Your answers go to our staff channel on Discord, with your username and user ID. We only use them to review your application. You can ask for a copy or have them deleted at any time. <a href="/privacy#your-data" target="_blank" rel="noreferrer" className={link}>Privacy policy (new tab)</a>
  </p>
);
