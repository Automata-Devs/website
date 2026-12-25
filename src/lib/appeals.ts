/** The longest appeal, in characters. The staff message in Discord has room for it. */
export const maxAppeal = 1500;

/** What someone can appeal. An unban or the end of a timeout is good news already. */
export const appealable: readonly string[] = ["warn", "timeout", "kick", "ban"];

export type Status = "open" | "accepted" | "denied";
/** `by` is the username of who did it. Discord forgets who gave a ban, and when, after 45 days: then both are null. */
export type ShownCase = { id: number; kind: string; reason: string | null; by: string | null; until: number | null; at: number | null };

/** What GET /appeals/me answers: the moderation of whoever is signed in, newest first. */
export type Mine = { name: string | null; cases: (ShownCase & { appeal: { text: string; status: Status; answer: string | null; at: number } | null })[] };

/** What GET /dashboard/appeals answers. `can`: whether the person who asks may decide on it. */
export type StaffAppeal = { id: number; name: string; text: string; status: Status; answer: string | null; at: number; decider: string | null; case: ShownCase; can: boolean };
export type Appeals = { appeals: StaffAppeal[]; more: boolean };
