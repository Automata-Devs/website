import type { Row } from "@/components/rows";

/** How we work, on the home page and About. No project names here, so a new project never changes them. */
export const principles: Row[] = [
  {
    icon: "code",
    title: "The code is there to read",
    text: "Every project page links to its code on GitHub. You can check what a project does before you use it.",
  },
  {
    icon: "shield",
    title: "Your data stays yours",
    text: "Every project has its own privacy policy. It tells you what is stored, where, and who can see it.",
  },
  {
    icon: "language",
    title: "Made for more than English",
    text: "We add more languages to our projects where we can, so more people can use them in their own.",
  },
  {
    icon: "people",
    title: "Built in the open, with our community",
    text: "Our Discord server is where we answer questions, hear ideas and find bugs. Volunteers from the community help run it.",
  },
];
