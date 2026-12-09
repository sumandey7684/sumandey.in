import type { ProjectTechnicalDecision } from "@/config/types";

interface ProjectDecisionsProps {
  decisions?: ProjectTechnicalDecision[];
}

export function ProjectDecisions({ decisions }: ProjectDecisionsProps) {
  const validDecisions = (decisions ?? [])
    .map((item) => ({
      title: item.title.trim(),
      decision: item.decision.trim(),
      rationale: item.rationale.trim(),
      tradeoff: item.tradeoff?.trim() || "",
    }))
    .filter(
      (item) =>
        item.title.length > 0 &&
        (item.decision.length > 0 || item.rationale.length > 0),
    );

  if (validDecisions.length === 0) {
    return null;
  }

  return (
    <section
      aria-label="Technical decisions"
      className="space-y-3 border-t border-dashed border-border pt-6"
    >
      <h3 className="text-sm font-medium text-foreground">
        Technical decisions
      </h3>

      <ul className="divide-y divide-dashed divide-border rounded-lg bg-background ring-1 ring-inset ring-border">
        {validDecisions.map((item) => (
          <li key={item.title} className="space-y-2.5 p-4">
            <h4 className="text-sm font-medium leading-snug text-foreground">
              {item.title}
            </h4>

            <dl className="space-y-2">
              {item.decision ? (
                <div className="grid grid-cols-1 gap-1 sm:grid-cols-[88px_1fr] sm:gap-3">
                  <dt className="font-mono text-[11px] leading-relaxed text-muted-foreground">
                    Decision
                  </dt>
                  <dd className="text-sm leading-relaxed text-foreground text-pretty">
                    {item.decision}
                  </dd>
                </div>
              ) : null}

              {item.rationale ? (
                <div className="grid grid-cols-1 gap-1 sm:grid-cols-[88px_1fr] sm:gap-3">
                  <dt className="font-mono text-[11px] leading-relaxed text-muted-foreground">
                    Rationale
                  </dt>
                  <dd className="text-sm leading-relaxed text-muted-foreground text-pretty">
                    {item.rationale}
                  </dd>
                </div>
              ) : null}

              {item.tradeoff ? (
                <div className="grid grid-cols-1 gap-1 sm:grid-cols-[88px_1fr] sm:gap-3">
                  <dt className="font-mono text-[11px] leading-relaxed text-muted-foreground">
                    Tradeoff
                  </dt>
                  <dd className="text-sm leading-relaxed text-muted-foreground text-pretty">
                    {item.tradeoff}
                  </dd>
                </div>
              ) : null}
            </dl>
          </li>
        ))}
      </ul>
    </section>
  );
}
