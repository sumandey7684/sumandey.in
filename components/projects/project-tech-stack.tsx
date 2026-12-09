import type { ProjectTechStackGroup } from "@/config/types";

interface ProjectTechStackProps {
  techStack?: string[];
  techStackGroups?: ProjectTechStackGroup[];
}

export function ProjectTechStack({
  techStack,
  techStackGroups,
}: ProjectTechStackProps) {
  const nonEmptyGroups = (techStackGroups ?? [])
    .map((group) => ({
      category: group.category.trim(),
      items: group.items.map((item) => item.trim()).filter(Boolean),
    }))
    .filter((group) => group.category.length > 0 && group.items.length > 0);

  const flatItems = (techStack ?? []).map((item) => item.trim()).filter(Boolean);

  if (nonEmptyGroups.length === 0 && flatItems.length === 0) {
    return null;
  }

  return (
    <section
      aria-label="Technology stack"
      className="space-y-3 border-t border-dashed border-border pt-6"
    >
      <h3 className="text-sm font-medium tracking-tight text-foreground">
        Technology stack
      </h3>

      {nonEmptyGroups.length > 0 ? (
        <div className="space-y-3">
          {nonEmptyGroups.map((group) => (
            <div key={group.category} className="space-y-1.5">
              <h4 className="text-xs text-muted-foreground">
                {group.category}
              </h4>
              <ul className="flex flex-wrap gap-1.5">
                {group.items.map((item) => (
                  <li
                    key={`${group.category}-${item}`}
                    className="rounded-md bg-muted/40 px-2.5 py-1 font-mono text-[11px] leading-none text-foreground ring-1 ring-inset ring-border"
                  >
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      ) : (
        <ul className="flex flex-wrap gap-1.5">
          {flatItems.map((item) => (
            <li
              key={item}
              className="rounded-md bg-muted/40 px-2.5 py-1 font-mono text-[11px] leading-none text-foreground ring-1 ring-inset ring-border"
            >
              {item}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
