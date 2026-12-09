import { ProjectArchitectureOverview } from "@/components/projects/project-architecture-overview";
import { ProjectChallenges } from "@/components/projects/project-challenges";
import { ProjectDecisions } from "@/components/projects/project-decisions";
import { ProjectFeatures } from "@/components/projects/project-features";
import { ProjectHeroVisualFrame } from "@/components/projects/project-hero-visual";
import { ProjectLearnings } from "@/components/projects/project-learnings";
import { ProjectOverviewMeta } from "@/components/projects/project-overview-meta";
import { ProjectProblemSolutionSection } from "@/components/projects/project-problem-solution";
import { ProjectTechStack } from "@/components/projects/project-tech-stack";
import { projectsSectionConfig } from "@/config/projects";
import type { ProjectCaseStudyNavigation } from "@/lib/projects/case-study";
import { cn } from "@/lib/utils";
import { ArrowLeft, ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";

interface ProjectCaseStudyBodyProps {
  navigation: ProjectCaseStudyNavigation;
}

export function ProjectCaseStudyBody({
  navigation,
}: ProjectCaseStudyBodyProps) {
  const { project, caseStudy } = navigation;

  return (
    <div className="space-y-6">
      <ProjectHeroVisualFrame
        heroVisual={caseStudy?.heroVisual}
        projectTitle={project.title}
      />

      <ProjectOverviewMeta project={project} caseStudy={caseStudy} />

      {!caseStudy ? (
        <p className="border-t border-dashed border-border pt-6 text-sm text-muted-foreground">
          Detailed case study notes are not available for this project yet.
        </p>
      ) : null}

      <ProjectTechStack
        techStack={caseStudy?.techStack}
        techStackGroups={caseStudy?.techStackGroups}
      />

      <ProjectProblemSolutionSection
        problemSolution={caseStudy?.problemSolution}
      />

      <ProjectFeatures features={caseStudy?.features} />

      <ProjectArchitectureOverview
        architectureOverview={caseStudy?.architectureOverview}
        architectureExplanation={caseStudy?.architectureExplanation}
      />

      <ProjectChallenges challenges={caseStudy?.challenges} />

      <ProjectDecisions decisions={caseStudy?.decisions} />

      <ProjectLearnings learnings={caseStudy?.learnings} />
    </div>
  );
}

interface ProjectCaseStudyNavFooterProps {
  navigation: ProjectCaseStudyNavigation;
  replaceHistory?: boolean;
  ariaLabel?: string;
  className?: string;
}

export function ProjectCaseStudyNavFooter({
  navigation,
  replaceHistory = false,
  ariaLabel = "Project navigation",
  className,
}: ProjectCaseStudyNavFooterProps) {
  const { previous, next, index, total } = navigation;

  return (
    <nav
      aria-label={ariaLabel}
      className={cn("flex items-center justify-between gap-3", className)}
    >
      {previous ? (
        <Link
          href={`/project/${previous.id}`}
          replace={replaceHistory}
          scroll={false}
          className="micro-transition group inline-flex min-h-11 min-w-0 items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring sm:min-h-10"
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
          className="inline-flex min-h-11 items-center gap-1.5 px-2.5 py-1.5 text-xs text-muted-foreground/40 sm:min-h-10"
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
          className="micro-transition group inline-flex min-h-11 min-w-0 items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring sm:min-h-10"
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
          className="inline-flex min-h-11 items-center gap-1.5 px-2.5 py-1.5 text-xs text-muted-foreground/40 sm:min-h-10"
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
      className="case-study-typography relative flex min-h-dvh flex-col border-b-2 bg-background px-4 pt-20 pb-24 sm:px-6 md:pb-16"
    >
      <article className="mx-auto flex w-full max-w-2xl flex-1 flex-col">
        <div className="mb-4">
          <Link
            href="/#projects"
            className="micro-transition inline-flex min-h-11 items-center gap-1.5 rounded-lg px-2 py-1.5 text-xs font-medium text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring sm:min-h-10"
          >
            <ArrowLeft aria-hidden className="size-3.5" />
            Back to {projectsSectionConfig.title}
          </Link>
        </div>

        <header className="space-y-1 border-b border-dashed border-border pb-4">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h1 className="text-lg font-medium text-foreground">
              {project.title}
            </h1>
            <span className="font-mono text-xs tabular-nums text-muted-foreground">
              {project.year}
            </span>
          </div>
          <p className="text-sm text-muted-foreground">{project.tagline}</p>
        </header>

        <div className="border-b border-dashed border-border py-2">
          <ProjectCaseStudyNavFooter
            navigation={navigation}
            ariaLabel="Top project navigation"
          />
        </div>

        <div className="flex-1 py-6">
          <ProjectCaseStudyBody navigation={navigation} />
        </div>

        <footer className="border-t border-dashed border-border pt-4">
          <ProjectCaseStudyNavFooter
            navigation={navigation}
            ariaLabel="Bottom project navigation"
          />
        </footer>
      </article>
    </main>
  );
}
