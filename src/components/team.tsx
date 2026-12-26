"use client";

import { useTeam } from "@/lib/live";

/** The staff, kept up to date from their roles in Discord. Gone when nobody is listed. */
export const Team = () => {
  const groups = useTeam();
  return groups.length > 0 && (
    <section>
      <h2 className="text-section">The team</h2>
      <p className="prose mt-4">The people who run the server and the projects. This list follows their roles in Discord, and anyone can leave themselves off it.</p>
      <dl className="mt-6 border-b md:mt-8">
        {groups.map(({ role, people }) => (
          <div key={role} className="grid gap-x-16 gap-y-4 border-t py-6 md:grid-cols-2">
            <dt className="text-item font-bold">{role}</dt>
            <dd className="flex flex-wrap gap-3">
              {people.map(({ name, picture, pronouns }) => (
                <span key={name + picture} className="flex items-center gap-3 rounded-full border py-1.5 pr-4 pl-1.5">
                  {/* eslint-disable-next-line @next/next/no-img-element -- a small picture from our own Worker, no resizing needed */}
                  <img src={picture} alt="" width={32} height={32} loading="lazy" className="size-8 rounded-full bg-foreground/10" />
                  {name}
                  {pronouns && <span className="text-muted-foreground">{pronouns}</span>}
                </span>
              ))}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
};
