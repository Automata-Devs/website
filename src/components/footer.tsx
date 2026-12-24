import Link from "next/link";
import { Logo } from "@/components/logo";
import { projects, site } from "@/lib/site";

const link = "inline-flex min-h-11 items-center decoration-2 underline-offset-6 hover:underline";

export function Footer() {
  return (
    <footer className="ink">
      <div className="shell grid grid-cols-2 gap-10 py-16 md:grid-cols-[1fr_auto_auto_auto] md:gap-20 md:py-24">
        <div className="max-md:col-span-2">
          <Logo className="w-28" />
          <p className="mt-6 text-2xl font-extrabold tracking-tight">Automata Devs</p>
          <p className="mt-1 text-muted-foreground">© 2026 Automata Devs</p>
        </div>
        <nav aria-label="Projects">
          <h2 className="text-lg">Projects</h2>
          <ul className="mt-2">
            {projects.map((p) => (
              <li key={p.slug}>
                <Link className={link} href={`/projects/${p.slug}`}>{p.name}</Link>
              </li>
            ))}
          </ul>
        </nav>
        <nav aria-label="Organization">
          <h2 className="text-lg">Organization</h2>
          <ul className="mt-2">
            <li><Link className={link} href="/about">About</Link></li>
            <li><Link className={link} href="/join">Join us</Link></li>
          </ul>
        </nav>
        <nav aria-label="Elsewhere">
          <h2 className="text-lg">Find us</h2>
          <ul className="mt-2">
            <li><a className={link} href={site.discord}>Discord</a></li>
            <li><a className={link} href={site.github}>GitHub</a></li>
          </ul>
        </nav>
      </div>
      <p className="shell pb-10 text-sm text-muted-foreground">
        Not affiliated with Roblox Corporation, Discord or Google.
      </p>
    </footer>
  );
}
