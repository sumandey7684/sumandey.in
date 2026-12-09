import { resolveProjectLinks } from "@/config/project-case-studies";
import type {
  Project,
  ProjectCaseStudy,
  ProjectCompletionStatus,
  ProjectDeploymentStatus,
  ProjectType,
} from "@/config/types";
import { cn } from "@/lib/utils";
import { ArrowUpRight, Globe } from "lucide-react";

const PROJECT_TYPE_LABELS: Record<ProjectType, string> = {
  "web-app": "Web application",
  systems: "Systems",
  "ai-application": "AI application",
  "developer-tool": "Developer tool",
  simulation: "Simulation",
  cli: "CLI",
  library: "Library",
  other: "Other",
};

const DEPLOYMENT_LABELS: Record<ProjectDeploymentStatus, string> = {
  deployed: "Deployed",
  "not-deployed": "Not deployed",
};

const COMPLETION_LABELS: Record<ProjectCompletionStatus, string> = {
  completed: "Completed",
  "in-progress": "In progress",
  archived: "Archived",
};

function GitHubMark({ className }: { className?: string }) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 24 24"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      fill="currentColor"
    >
      <path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12" />
    </svg>
  );
}

interface MetadataItem {
  label: string;
  value: string;
  mono?: boolean;
  tone?: "default" | "positive" | "muted";
}

interface ProjectOverviewMetaProps {
  project: Project;
  caseStudy?: ProjectCaseStudy;
}

export function ProjectOverviewMeta({
  project,
  caseStudy,
}: ProjectOverviewMetaProps) {
  const metadata = caseStudy?.metadata;
  const links = resolveProjectLinks(project, caseStudy);

  const category =
    metadata?.category ??
    (project.category && project.category !== "Project"
      ? project.category
      : undefined);

  const items: MetadataItem[] = [
    {
      label: "Category",
      value: category ?? "Not specified",
      tone: category ? "default" : "muted",
    },
    {
      label: "Project type",
      value: metadata?.projectType
        ? PROJECT_TYPE_LABELS[metadata.projectType]
        : "Not specified",
      tone: metadata?.projectType ? "default" : "muted",
    },
    {
      label: "Created",
      value: metadata?.createdYear ? String(metadata.createdYear) : "Unverified",
      mono: Boolean(metadata?.createdYear),
      tone: metadata?.createdYear ? "default" : "muted",
    },
    {
      label: "Last updated",
      value: metadata?.lastUpdated ?? "Not specified",
      mono: Boolean(metadata?.lastUpdated),
      tone: metadata?.lastUpdated ? "default" : "muted",
    },
    {
      label: "Deployment",
      value: metadata?.deploymentStatus
        ? DEPLOYMENT_LABELS[metadata.deploymentStatus]
        : "Unverified",
      tone:
        metadata?.deploymentStatus === "deployed"
          ? "positive"
          : metadata?.deploymentStatus === "not-deployed"
            ? "default"
            : "muted",
    },
    {
      label: "Completion",
      value: metadata?.completionStatus
        ? COMPLETION_LABELS[metadata.completionStatus]
        : "Not specified",
      tone: metadata?.completionStatus ? "default" : "muted",
    },
  ];

  return (
    <section aria-label="Project overview" className="space-y-5">
      <div className="space-y-1.5">
        <h2 className="text-base font-medium tracking-tight text-foreground">
          {project.title}
        </h2>
        <p className="text-sm text-muted-foreground">{project.tagline}</p>
        <p className="pt-1 text-sm leading-relaxed text-foreground text-pretty">
          {project.description}
        </p>
      </div>

      {(links.liveUrl || links.githubUrl) && (
        <div className="flex flex-wrap items-center gap-2">
          {links.liveUrl ? (
            <a
              href={links.liveUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="micro-transition inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-foreground px-3.5 py-1.5 text-xs font-medium text-background hover:bg-foreground/85 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              <Globe aria-hidden className="size-3.5" />
              Live preview
              <ArrowUpRight aria-hidden className="size-3.5" />
            </a>
          ) : null}
          {links.githubUrl ? (
            <a
              href={links.githubUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="micro-transition inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-secondary px-3.5 py-1.5 text-xs font-medium text-secondary-foreground ring-1 ring-inset ring-border hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              <GitHubMark className="size-3.5" />
              GitHub repository
              <ArrowUpRight aria-hidden className="size-3.5" />
            </a>
          ) : null}
        </div>
      )}

      <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-lg bg-border/70 ring-1 ring-inset ring-border sm:grid-cols-3">
        {items.map((item) => (
          <div
            key={item.label}
            className="flex min-w-0 flex-col gap-1 bg-background px-3 py-2.5"
          >
            <dt className="text-[11px] font-normal text-muted-foreground">
              {item.label}
            </dt>
            <dd
              className={cn(
                "truncate text-xs font-medium",
                item.mono && "font-mono tabular-nums",
                item.tone === "positive" && "text-success",
                item.tone === "default" && "text-foreground",
                item.tone === "muted" && "font-normal text-muted-foreground",
              )}
              title={item.value}
            >
              {item.value}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
