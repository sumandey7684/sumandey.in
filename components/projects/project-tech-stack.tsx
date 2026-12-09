import { TechStackIcon } from "@/components/projects/tech-stack-icons";
import type { ProjectTechStackGroup } from "@/config/types";

interface ProjectTechStackProps {
  techStack?: string[];
  techStackGroups?: ProjectTechStackGroup[];
}

function TechStackTag({ name }: { name: string }) {
  return (
    <li className="inline-flex h-7 items-center gap-1.5 rounded-md bg-muted/35 px-2.5 font-mono text-xs leading-none text-foreground ring-1 ring-inset ring-border transition-colors duration-150 hover:bg-muted/60">
      <TechStackIcon
        name={name}
        className="size-3.5 shrink-0 text-muted-foreground"
      />
      <span>{name}</span>
    </li>
  );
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
      <h3 className="text-sm font-medium text-foreground">
        Technology stack
      </h3>

      {nonEmptyGroups.length > 0 ? (
        <div className="space-y-3">
          {nonEmptyGroups.map((group) => (
            <div key={group.category} className="space-y-2">
              <h4 className="text-xs text-muted-foreground">
                {group.category}
              </h4>
              <ul className="flex flex-wrap gap-2">
                {group.items.map((item) => (
                  <TechStackTag key={`${group.category}-${item}`} name={item} />
                ))}
              </ul>
            </div>
          ))}
        </div>
      ) : (
        <ul className="flex flex-wrap gap-2">
          {flatItems.map((item) => (
            <TechStackTag key={item} name={item} />
          ))}
        </ul>
      )}
    </section>
  );
}
