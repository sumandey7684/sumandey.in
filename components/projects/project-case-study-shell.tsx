import { resolveProjectLinks } from "@/config/project-case-studies";
import { projectsSectionConfig } from "@/config/projects";
import type { ProjectCaseStudyNavigation } from "@/lib/projects/case-study";
import { cn } from "@/lib/utils";
import { ArrowLeft, ArrowUpRight, ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";

interface ProjectCaseStudyBodyProps {
  navigation: ProjectCaseStudyNavigation;
}

export function ProjectCaseStudyBody({
  navigation,
}: ProjectCaseStudyBodyProps) {
  const { project, caseStudy } = navigation;
  const links = resolveProjectLinks(project, caseStudy);

  return (
    <div className="space-y-6">
      <div className="space-y-3">
        <p className="text-sm leading-relaxed text-foreground text-pretty">
          {project.description}
        </p>

        {(links.liveUrl || links.githubUrl) && (
          <div className="flex flex-wrap items-center gap-2 pt-1">
            {links.liveUrl ? (
              <a
                href={links.liveUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="micro-transition inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-foreground px-3.5 py-1.5 text-xs font-medium text-background hover:bg-foreground/85 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              >
                {projectsSectionConfig.liveButtonLabel}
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
                {projectsSectionConfig.sourceButtonLabel}
                <ArrowUpRight aria-hidden className="size-3.5" />
              </a>
            ) : null}
          </div>
        )}
      </div>

      <div className="rounded-lg bg-muted/30 p-4 ring-1 ring-inset ring-border">
        <p className="text-xs leading-relaxed text-muted-foreground">
          Detailed case-study sections for {project.title} are queued for the next phase.
        </p>
      </div>
    </div>
  );
}

interface ProjectCaseStudyNavFooterProps {
  navigation: ProjectCaseStudyNavigation;
  replaceHistory?: boolean;
  className?: string;
}

export function ProjectCaseStudyNavFooter({
  navigation,
  replaceHistory = false,
  className,
}: ProjectCaseStudyNavFooterProps) {
  const { previous, next, index, total } = navigation;

  return (
    <nav
      aria-label="Project navigation"
      className={cn(
        "flex items-center justify-between gap-3",
        className,
      )}
    >
      {previous ? (
        <Link
          href={`/project/${previous.id}`}
          replace={replaceHistory}
          scroll={false}
          className="micro-transition group inline-flex min-h-10 min-w-0 items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          <ChevronLeft aria-hidden className="size-4 shrink-0" />
          <span className="truncate">
            <span className="sr-only">Previous project: </span>
            {previous.title}
          </span>
        </Link>
      ) : (
        <span
          aria-disabled="true"
          className="inline-flex min-h-10 items-center gap-1.5 px-2.5 py-1.5 text-xs text-muted-foreground/40"
        >
          <ChevronLeft aria-hidden className="size-4 shrink-0" />
          <span>Previous</span>
        </span>
      )}

      <span className="shrink-0 font-mono text-[11px] tabular-nums text-muted-foreground">
        {index + 1} / {total}
      </span>

      {next ? (
        <Link
          href={`/project/${next.id}`}
          replace={replaceHistory}
          scroll={false}
          className="micro-transition group inline-flex min-h-10 min-w-0 items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          <span className="truncate">
            <span className="sr-only">Next project: </span>
            {next.title}
          </span>
          <ChevronRight aria-hidden className="size-4 shrink-0" />
        </Link>
      ) : (
        <span
          aria-disabled="true"
          className="inline-flex min-h-10 items-center gap-1.5 px-2.5 py-1.5 text-xs text-muted-foreground/40"
        >
          <span>Next</span>
          <ChevronRight aria-hidden className="size-4 shrink-0" />
        </span>
      )}
    </nav>
  );
}

interface ProjectCaseStudyPageShellProps {
  navigation: ProjectCaseStudyNavigation;
}

export function ProjectCaseStudyPageShell({
  navigation,
}: ProjectCaseStudyPageShellProps) {
  const { project } = navigation;

  return (
    <main
      id="main-content"
      className="relative flex min-h-dvh flex-col border-x bg-background px-4 pt-20 pb-24 sm:px-6 md:pb-16"
    >
      <article className="mx-auto flex w-full max-w-2xl flex-1 flex-col">
        <div className="mb-6">
          <Link
            href="/#projects"
            className="micro-transition inline-flex min-h-10 items-center gap-1.5 rounded-lg px-2 py-1.5 text-xs font-medium text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            <ArrowLeft aria-hidden className="size-3.5" />
            Back to {projectsSectionConfig.title}
          </Link>
        </div>

        <header className="space-y-1.5 border-b border-dashed border-border pb-5">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h1 className="text-lg font-medium tracking-tight text-foreground">
              {project.title}
            </h1>
            <span className="font-mono text-xs tabular-nums text-muted-foreground">
              {project.year}
            </span>
          </div>
          <p className="text-sm text-muted-foreground">{project.tagline}</p>
        </header>

        <div className="flex-1 py-6">
          <ProjectCaseStudyBody navigation={navigation} />
        </div>

        <footer className="border-t border-dashed border-border pt-4">
          <ProjectCaseStudyNavFooter navigation={navigation} />
        </footer>
      </article>
    </main>
  );
}
