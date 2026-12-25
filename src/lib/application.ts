import { roles } from "./roles.ts";

export type Question = {
  id: string;
  /** What the applicant reads. */
  ask: string;
  /** The name of the answer in the staff channel. Without one, the answer isn't posted. */
  short?: string;
  hint?: string;
  optional?: boolean;
  /** One of these. A question without options is answered in the applicant's own words. */
  options?: string[];
  /** Any other answer is refused. */
  only?: string;
};

/** Discord shows up to 1024 characters per answer and 6000 per application. */
export const maxAnswer = 1000;

/** The staff application form. The page shows these and worker/index.js checks the answers. */
export const questions = {
  you: [
    { id: "age", ask: "Are you 13 or older, and old enough to use Discord in your country?", options: ["Yes", "No"], only: "Yes" },
    { id: "zone", ask: "What is your time zone?", short: "Time zone", hint: "Not sure? Pick the city nearest to you.", options: [
      "UTC-10 (Honolulu)", "UTC-9 (Anchorage)", "UTC-8 (Los Angeles, Vancouver)", "UTC-7 (Denver, Phoenix)", "UTC-6 (Chicago, Mexico City)",
      "UTC-5 (New York, Toronto, Lima)", "UTC-4 (Halifax, Santiago)", "UTC-3 (São Paulo, Buenos Aires)", "UTC-1 (Azores, Cape Verde)",
      "UTC+0 (London, Lisbon, Accra)", "UTC+1 (Berlin, Paris, Lagos)", "UTC+2 (Athens, Cairo, Johannesburg)", "UTC+3 (Istanbul, Moscow, Nairobi)",
      "UTC+4 (Dubai, Baku)", "UTC+5 (Karachi, Tashkent)", "UTC+5:30 (India, Sri Lanka)", "UTC+6 (Dhaka)", "UTC+7 (Bangkok, Jakarta, Hanoi)",
      "UTC+8 (Singapore, Manila, Beijing, Perth)", "UTC+9 (Tokyo, Seoul)", "UTC+10 (Brisbane, Sydney)", "UTC+12 (Auckland, Fiji)", "Other",
    ] },
    { id: "hours", ask: "How many hours per week can you help?", short: "Hours per week", options: ["1-3", "4-7", "8-14", "15 or more"] },
  ],
  role: [
    { id: "role", ask: "Which role do you want to apply for?", short: "Role", options: roles.map((r) => r.name) },
  ],
  experience: [
    { id: "staff", ask: "Have you been staff on a Discord server before?", short: "Staff experience", hint: "Tell us about it.", optional: true },
    { id: "why", ask: "Why do you want to join the Automata Devs staff team?", short: "Why they want to join" },
    { id: "argument", ask: "Two members are arguing in chat and it is getting personal. What do you do?", short: "Two members are arguing. What do they do?" },
    { id: "dev", ask: "What experience do you have with game or software development?", short: "Dev experience", hint: "None is fine.", optional: true },
    { id: "more", ask: "Anything else we should know?", short: "Anything else", optional: true },
  ],
} satisfies Record<string, Question[]>;

export const agreements = [
  { id: "unpaid", text: "I understand this is a volunteer role and is not paid." },
  { id: "rules", text: "I have read and agree to the Discord server rules." },
  { id: "terms", text: "I agree to the staff terms and conditions." },
];

export const terms = [
  "Staff roles are voluntary and unpaid. They don’t create a job or a promise of future pay.",
  "You must be at least 13 and old enough to use Discord in your country.",
  "Follow Discord’s Terms of Service and our server rules, and treat members fairly.",
  "Keep staff chats, reports and members’ personal information private, even after you leave.",
  "Use staff permissions only for staff work. Never share your account.",
  "You can step down at any time. We can remove a staff role at any time.",
  "We use your answers and files only to review your application. The privacy policy says who can see them, and how to get a copy or have them deleted.",
];

const asked: Question[] = [...questions.role, ...questions.you, ...questions.experience];

/** The answers for the staff channel, or null when the form page can't have sent them. */
export function readAnswers(sent: unknown): { role: string; fields: { name: string; value: string }[] } | null {
  const answers = Object(sent) as Record<string, unknown>;
  const fields = [];
  for (const { id, short, optional, options, only } of asked) {
    const value = String(answers[id] ?? "").trim();
    if (!value && optional) continue;
    if (!value || value.length > maxAnswer || (options && !options.includes(value)) || (only && value !== only)) return null;
    if (short) fields.push({ name: short, value });
  }
  return agreements.every(({ id }) => answers[id]) ? { role: String(answers.role), fields } : null;
}

/** What someone can add at the end. The size is for all files together: Discord takes 10 MB per file. */
export const uploads = { count: 3, bytes: 10_000_000, types: { pdf: "application/pdf", docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document", png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg" } as Record<string, string> };
export const extension = (name: string) => /\.([a-z]+)$/i.exec(name)?.[1].toLowerCase() ?? "";

/** Such as "1.2 MB". */
export const fileSize = (bytes: number) => (bytes < 1e5 ? `${Math.ceil(bytes / 1e3)} KB` : `${(bytes / 1e6).toFixed(1)} MB`);

/** Why these files can't be sent, or undefined when they can. worker/uploads.ts also looks inside them. */
export function filesProblem(files: { name: string; size: number }[]) {
  if (files.length > uploads.count) return `You can add up to ${uploads.count} files.`;
  if (files.some(({ name }) => !Object.hasOwn(uploads.types, extension(name)))) return "Only PDF, Word (.docx), PNG and JPG files work.";
  if (files.some(({ size }) => !size)) return "One of these files is empty.";
  if (files.reduce((sum, { size }) => sum + size, 0) > uploads.bytes) return "That’s too big. All files together can be up to 10 MB.";
}

/** Someone with an open application or a place on the team can't apply. After a no, they can try again. */
export const canApply = (application?: { decision: string | null } | null) => !application || ["denied", "fired"].includes(application.decision ?? "");
