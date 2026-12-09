import type { ProjectChallenge } from "@/config/types";

interface ProjectChallengesProps {
  challenges?: ProjectChallenge[];
}

export function ProjectChallenges({ challenges }: ProjectChallengesProps) {
  const validChallenges = (challenges ?? [])
    .map((item) => ({
      title: item.title.trim(),
      description: item.description.trim(),
      resolution: item.resolution?.trim() || "",
    }))
    .filter((item) => item.title.length > 0 && item.description.length > 0);

  if (validChallenges.length === 0) {
    return null;
  }

  return (
    <section
      aria-label="Technical challenges"
      className="space-y-3 border-t border-dashed border-border pt-6"
    >
      <h3 className="text-sm font-medium text-foreground">
        Technical challenges
      </h3>

      <ul className="divide-y divide-dashed divide-border rounded-lg bg-background ring-1 ring-inset ring-border">
        {validChallenges.map((challenge) => (
          <li key={challenge.title} className="space-y-2.5 p-4">
            <div className="space-y-1">
              <h4 className="text-sm font-medium leading-snug text-foreground">
                {challenge.title}
              </h4>
              <p className="text-sm leading-relaxed text-muted-foreground text-pretty">
                {challenge.description}
              </p>
            </div>

            {challenge.resolution ? (
              <div className="space-y-1 rounded-md bg-muted/25 px-3 py-2.5">
                <p className="font-mono text-[11px] text-muted-foreground">
                  Resolution
                </p>
                <p className="text-sm leading-relaxed text-foreground text-pretty">
                  {challenge.resolution}
                </p>
              </div>
            ) : null}
          </li>
        ))}
      </ul>
    </section>
  );
}
