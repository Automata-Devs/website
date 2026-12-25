import { parts, type Guide } from "@/lib/roles";
import { cn } from "@/lib/utils";

/** What a role does, needs and expects, side by side. */
export const RoleGuide = ({ guide }: { guide: Guide }) => (
  <div className={cn("grid gap-x-16 gap-y-8", guide.job ? "md:grid-cols-3" : "md:grid-cols-2")}>
    {parts.filter(([key]) => guide[key]).map(([key, title]) => (
      <div key={key}>
        <h3 className="text-body">{title}</h3>
        <ul className="prose mt-2 flex list-disc flex-col gap-2 pl-5">
          {guide[key]!.map((line) => <li key={line}>{line}</li>)}
        </ul>
      </div>
    ))}
  </div>
);
