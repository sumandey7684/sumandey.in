import type { ProjectProblemSolution } from "@/config/types";
import { cn } from "@/lib/utils";

interface ProjectProblemSolutionProps {
  problemSolution?: ProjectProblemSolution;
}

export function ProjectProblemSolutionSection({
  problemSolution,
}: ProjectProblemSolutionProps) {
  const problem = problemSolution?.problem?.trim() || "";
  const solution = problemSolution?.solution?.trim() || "";

  if (!problem && !solution) {
    return null;
  }

  const hasBoth = Boolean(problem && solution);

  return (
    <section
      aria-label="Problem and solution"
      className="space-y-3 border-t border-dashed border-border pt-6"
    >
      <h3 className="text-sm font-medium tracking-tight text-foreground">
        Problem and solution
      </h3>

      <div
        className={cn(
          "grid gap-3",
          hasBoth ? "grid-cols-1 sm:grid-cols-2" : "grid-cols-1",
        )}
      >
        {problem ? (
          <div className="space-y-2 rounded-lg bg-muted/25 p-4 ring-1 ring-inset ring-border">
            <p className="font-mono text-[11px] text-muted-foreground">
              Problem
            </p>
            <p className="text-sm leading-relaxed text-foreground text-pretty">
              {problem}
            </p>
          </div>
        ) : null}

        {solution ? (
          <div className="space-y-2 rounded-lg bg-background p-4 ring-1 ring-inset ring-border">
            <p className="inline-flex items-center gap-1.5 font-mono text-[11px] text-foreground">
              <span
                aria-hidden
                className="size-1.5 rounded-full bg-primary"
              />
              Solution
            </p>
            <p className="text-sm leading-relaxed text-foreground text-pretty">
              {solution}
            </p>
          </div>
        ) : null}
      </div>
    </section>
  );
}
