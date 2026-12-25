import Link from "next/link";
import { Lines } from "@/components/lines";
import { site } from "@/lib/site";

export const text = "underline decoration-2 underline-offset-4";

export const A = ({ href, children }: { href: string; children: React.ReactNode }) =>
  href.startsWith("/") ? <Link href={href} className={text}>{children}</Link> : <a href={href} className={`${text} wrap-anywhere`}>{children}</a>;

export const Email = ({ subject }: { subject?: string }) => (
  <A href={`mailto:${site.email}${subject ? `?subject=${encodeURIComponent(subject)}` : ""}`}>{site.email}</A>
);

export type Clause = { id?: string; title: string; body: React.ReactNode };

/** A legal page: English, then German, with a link to each at the top. */
export const LegalPage = ({ title, en, de }: { title: string[]; en: { title: string; clauses: Clause[] }; de: { title: string; clauses: Clause[] } }) => (
  <div className="shell pt-8 pb-24 md:pt-14 md:pb-36">
    <h1 className="text-hero-wide leading-[0.86] max-md:text-[clamp(2.75rem,16vw,7rem)]"><Lines>{title}</Lines></h1>
    <p className="mt-8 flex flex-wrap gap-x-8 gap-y-1 text-xl font-semibold">
      <a href="#en" className={`${text} inline-flex min-h-11 items-center`}>English</a>
      <a href="#de" lang="de" className={`${text} inline-flex min-h-11 items-center`}>Deutsch</a>
    </p>
    {[{ lang: "en", ...en }, { lang: "de", ...de }].map(({ lang, title, clauses }) => (
      <section key={lang} id={lang} lang={lang} className="mt-16 scroll-mt-24 md:mt-24">
        <h2 className="text-heading leading-none hyphens-auto wrap-anywhere">{title}</h2>
        <div className="mt-8 border-b-2 border-foreground md:mt-12">
          {clauses.map(({ id, title, body }) => (
            <section key={title} id={id} className="grid scroll-mt-24 gap-3 border-t-2 border-foreground py-6 lg:grid-cols-[1fr_1.6fr] lg:gap-20 lg:py-9">
              <h3 className="text-2xl leading-tight tracking-tight hyphens-auto md:text-3xl">{title}</h3>
              <div className="max-w-[68ch] space-y-4 [&_li]:mt-2 [&_ul]:list-disc [&_ul]:pl-6">{body}</div>
            </section>
          ))}
        </div>
      </section>
    ))}
  </div>
);
