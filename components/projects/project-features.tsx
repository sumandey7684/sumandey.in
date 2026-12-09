import type { ProjectFeature } from "@/config/types";

interface ProjectFeaturesProps {
  features?: ProjectFeature[];
}

export function ProjectFeatures({ features }: ProjectFeaturesProps) {
  const validFeatures = (features ?? []).filter(
    (feature) => feature.title.trim().length > 0,
  );

  if (validFeatures.length === 0) {
    return null;
  }

  return (
    <section
      aria-label="Key features"
      className="space-y-3 border-t border-dashed border-border pt-6"
    >
      <h3 className="text-sm font-medium tracking-tight text-foreground">
        Key features
      </h3>

      <ol className="divide-y divide-dashed divide-border rounded-lg bg-background ring-1 ring-inset ring-border">
        {validFeatures.map((feature, index) => (
          <li
            key={feature.title}
            className="flex items-start gap-3 px-4 py-3"
          >
            <span
              aria-hidden
              className="mt-0.5 shrink-0 font-mono text-[11px] tabular-nums text-muted-foreground"
            >
              {String(index + 1).padStart(2, "0")}
            </span>
            <div className="min-w-0 flex-1 space-y-1">
              <h4 className="text-sm font-medium leading-snug text-foreground">
                {feature.title}
              </h4>
              {feature.description ? (
                <p className="text-sm leading-relaxed text-muted-foreground text-pretty">
                  {feature.description}
                </p>
              ) : null}
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
