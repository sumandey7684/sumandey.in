interface ProjectArchitectureOverviewProps {
  architectureExplanation?: string;
}

export function ProjectArchitectureOverview({
  architectureExplanation,
}: ProjectArchitectureOverviewProps) {
  const explanation = architectureExplanation?.trim() || "";

  if (!explanation) {
    return null;
  }

  return (
    <section
      aria-label="Architecture overview"
      className="space-y-3 border-t border-dashed border-border pt-6"
    >
      <h3 className="text-sm font-medium tracking-tight text-foreground">
        Architecture overview
      </h3>
      <p className="text-sm leading-relaxed text-muted-foreground text-pretty">
        {explanation}
      </p>
    </section>
  );
}
