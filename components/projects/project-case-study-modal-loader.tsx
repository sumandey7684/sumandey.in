"use client";

import type { ProjectCaseStudyNavigation } from "@/lib/projects/case-study";
import dynamic from "next/dynamic";

const ProjectCaseStudyModal = dynamic(
  () =>
    import("@/components/projects/project-case-study-modal").then(
      (mod) => mod.ProjectCaseStudyModal,
    ),
  {
    loading: () => (
      <div
        role="status"
        aria-live="polite"
        className="case-study-typography fixed inset-0 z-50 flex items-center justify-center bg-black/10 supports-backdrop-filter:backdrop-blur-xs"
      >
        <span className="rounded-lg bg-background px-4 py-2 font-mono text-xs text-muted-foreground shadow-sm ring-1 ring-inset ring-border">
          Loading case study
        </span>
      </div>
    ),
  },
);

interface ProjectCaseStudyModalLoaderProps {
  navigation: ProjectCaseStudyNavigation;
}

export function ProjectCaseStudyModalLoader({
  navigation,
}: ProjectCaseStudyModalLoaderProps) {
  return <ProjectCaseStudyModal navigation={navigation} />;
}
