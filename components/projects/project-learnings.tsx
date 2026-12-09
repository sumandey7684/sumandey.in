interface ProjectLearningsProps {
  learnings?: string[];
}

export function ProjectLearnings({ learnings }: ProjectLearningsProps) {
  const validLearnings = (learnings ?? [])
    .map((item) => item.trim())
    .filter((item) => item.length > 0);

  if (validLearnings.length === 0) {
    return null;
  }

  return (
    <section
      aria-label="What I learned"
      className="space-y-3 border-t border-dashed border-border pt-6"
    >
      <h3 className="text-sm font-medium text-foreground">What I learned</h3>

      <ul className="divide-y divide-dashed divide-border rounded-lg bg-background ring-1 ring-inset ring-border">
        {validLearnings.map((item) => (
          <li key={item} className="flex items-start gap-3 px-4 py-3">
            <span
              aria-hidden
              className="mt-2 size-1.5 shrink-0 rounded-full bg-muted-foreground/50"
            />
            <p className="min-w-0 flex-1 text-sm leading-relaxed text-muted-foreground text-pretty">
              {item}
            </p>
          </li>
        ))}
      </ul>
    </section>
  );
}
