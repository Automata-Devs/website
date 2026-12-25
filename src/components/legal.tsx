import Link from "next/link";
import { SiteLink } from "@/components/live";

export const text = "underline underline-offset-4 hover:decoration-2";

export const A = ({ href, children }: { href: string; children: React.ReactNode }) =>
  href.startsWith("/") ? <Link href={href} className={text}>{children}</Link> : <a href={href} className={`${text} wrap-anywhere`}>{children}</a>;

export const Email = ({ subject }: { subject?: string }) => (
  <SiteLink to="email" query={subject && `?subject=${encodeURIComponent(subject)}`} className={`${text} wrap-anywhere`} />
);

export type Clause = { id?: string; title: string; body: React.ReactNode };

/** A legal page: English, then German, with a link to each at the top. */
export const LegalPage = ({ title, en, de }: { title: string; en: { title: string; clauses: Clause[] }; de: { title: string; clauses: Clause[] } }) => (
  <div className="page sections">
    <section>
      <h1 className="text-page">{title}</h1>
      <p className="mt-6 flex flex-wrap gap-x-8">
        <a href="#en" className="text-link">English</a>
        <a href="#de" lang="de" className="text-link">Deutsch</a>
      </p>
    </section>
    {[{ lang: "en", ...en }, { lang: "de", ...de }].map(({ lang, title, clauses }) => (
      <section key={lang} id={lang} lang={lang}>
        <h2 className="text-section hyphens-auto wrap-anywhere">{title}</h2>
        <div className="mt-6 border-b md:mt-8">
          {clauses.map(({ id, title, body }) => (
            <section key={title} id={id} className="grid gap-x-16 gap-y-2 border-t py-6 md:grid-cols-[1fr_2fr] md:py-8">
              <h3 className="text-item hyphens-auto">{title}</h3>
              <div className="prose space-y-4 [&_li:not(:first-child)]:mt-2 [&_ul]:list-disc [&_ul]:pl-6">{body}</div>
            </section>
          ))}
        </div>
      </section>
    ))}
  </div>
);
