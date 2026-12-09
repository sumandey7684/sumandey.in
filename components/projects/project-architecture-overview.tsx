import type {
  ProjectArchitectureOverviewData,
  ProjectCoreComponentCategory,
} from "@/config/types";

interface ProjectArchitectureOverviewProps {
  architectureOverview?: ProjectArchitectureOverviewData;
  architectureExplanation?: string;
}

const CATEGORY_LABELS: Record<ProjectCoreComponentCategory, string> = {
  "Application Layer": "Application layer",
  "Processing Layer": "Processing layer",
  "Data Layer": "Data layer",
  "Integration Layer": "Integration layer",
  "Presentation Layer": "Presentation layer",
};

export function ProjectArchitectureOverview({
  architectureOverview,
  architectureExplanation,
}: ProjectArchitectureOverviewProps) {
  const paragraphs = (architectureOverview?.paragraphs ?? [])
    .map((paragraph) => paragraph.trim())
    .filter((paragraph) => paragraph.length > 0);

  const fallbackExplanation = architectureExplanation?.trim() || "";
  const resolvedParagraphs =
    paragraphs.length > 0
      ? paragraphs
      : fallbackExplanation
        ? [fallbackExplanation]
        : [];

  const coreComponents = (architectureOverview?.coreComponents ?? []).filter(
    (item) => item.summary.trim().length > 0,
  );

  if (resolvedParagraphs.length === 0 && coreComponents.length === 0) {
    return null;
  }

  return (
    <section
      aria-label="Architecture overview"
      className="space-y-6 border-t border-dashed border-border pt-6"
    >
      {resolvedParagraphs.length > 0 ? (
        <div className="space-y-3">
          <h3 className="text-sm font-medium tracking-tight text-foreground">
            Architecture overview
          </h3>
          <div className="space-y-2.5">
            {resolvedParagraphs.map((paragraph, index) => (
              <p
                key={index}
                className="text-sm leading-relaxed text-muted-foreground text-pretty"
              >
                {paragraph}
              </p>
            ))}
          </div>
        </div>
      ) : null}

      {coreComponents.length > 0 ? (
        <div className="space-y-3">
          <h4 className="text-sm font-medium tracking-tight text-foreground">
            Core components
          </h4>
          <dl className="divide-y divide-dashed divide-border rounded-lg bg-background ring-1 ring-inset ring-border">
            {coreComponents.map((component) => (
              <div
                key={component.category}
                className="grid grid-cols-1 gap-1 px-4 py-3 sm:grid-cols-[152px_1fr] sm:gap-4"
              >
                <dt className="font-mono text-xs font-medium text-foreground">
                  {CATEGORY_LABELS[component.category]}
                </dt>
                <dd className="text-sm leading-relaxed text-muted-foreground text-pretty">
                  {component.summary}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      ) : null}
    </section>
  );
}
