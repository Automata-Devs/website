import Link from "next/link";
import { Icon } from "@/components/icon";
import { Logo } from "@/components/logo";
import { Seen } from "@/components/seen";
import { projects, site } from "@/lib/site";

const link = "inline-flex min-h-11 items-center gap-2.5 decoration-2 underline-offset-6 hover:underline";

export function Footer() {
  return (
    <footer className="ink flex grow flex-col">
      <div className="shell grid grid-cols-2 gap-10 py-16 md:grid-cols-[1fr_auto_auto_auto] md:gap-20 md:py-24">
        <div className="max-md:col-span-2">
          <Logo className="w-28" />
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
            <li><Link className={link} href="/impressum">Impressum</Link></li>
            <li><Link className={link} href="/privacy">Privacy</Link></li>
          </ul>
        </nav>
        <nav aria-label="Elsewhere">
          <h2 className="text-lg">Find us</h2>
          <ul className="mt-2">
            <li><a className={link} href={site.discord}><Icon name="discord" />Discord</a></li>
            <li><a className={link} href={site.github}><Icon name="github" />GitHub</a></li>
            {site.socials.map(({ icon, name, href }) => (
              <li key={name}><a className={link} href={href}><Icon name={icon} />{name}</a></li>
            ))}
            <li><a className={link} href={`mailto:${site.email}`}><Icon name="mail" />Email</a></li>
          </ul>
        </nav>
      </div>
      <div className="shell mt-auto flex flex-wrap justify-between gap-x-10 gap-y-1 text-sm text-muted-foreground">
        <p>© 2026 Automata Devs</p>
        <p>Not affiliated with Roblox Corporation, Discord or Google.</p>
      </div>
      <Seen aria-hidden className="shell pt-10 pb-8 select-none">
        <div className="@container">
          <p className="line flex text-[14.9cqw] [font-variation-settings:'opsz'_96] leading-none font-extrabold tracking-[-0.02em] whitespace-pre">
            {[..."Automata Devs"].map((letter, i) => (
              <span key={i} style={{ "--i": i * 0.5 } as React.CSSProperties}>{letter}</span>
            ))}
          </p>
        </div>
      </Seen>
    </footer>
  );
}
