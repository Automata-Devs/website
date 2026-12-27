import Link from "next/link";
import { SiteLink } from "@/components/live";

export const text = "underline underline-offset-4 hover:decoration-2";

export const A = ({ href, children }: { href: string; children: React.ReactNode }) =>
  href.startsWith("/") ? <Link href={href} className={text}>{children}</Link> : <a href={href} className={`${text} wrap-anywhere`}>{children}</a>;

export const Email = ({ subject }: { subject?: string }) => (
  <SiteLink to="email" query={subject && `?subject=${encodeURIComponent(subject)}`} className={`${text} wrap-anywhere`} />
);

export type Clause = { id?: string; title: string; body: React.ReactNode };

/** The address of a clause, for a link from search. A clause with its own id keeps that id. */
export const clauseId = (title: string, id?: string) => id ?? title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

/** A legal page: its title, then one row per clause. */
export const LegalPage = ({ title, clauses }: { title: string; clauses: Clause[] }) => (
  <div className="page sections">
    <section>
      <h1 className="rise open-rule py-1 pl-6 text-page md:pl-10">{title}</h1>
      <div className="mt-6 border-b md:mt-8">
        {clauses.map((clause) => (
          <section key={clause.title} id={clauseId(clause.title, clause.id)} className="reveal grid scroll-mt-24 gap-x-16 gap-y-2 border-t py-6 md:grid-cols-[1fr_2fr] md:py-8">
            <h2 className="text-item hyphens-auto">{clause.title}</h2>
            <div className="prose space-y-4 [&_li:not(:first-child)]:mt-2 [&_ul]:list-disc [&_ul]:pl-6">{clause.body}</div>
          </section>
        ))}
      </div>
    </section>
  </div>
);
