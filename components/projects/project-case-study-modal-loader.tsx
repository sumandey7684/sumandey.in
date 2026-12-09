"use client";

import type { ProjectCaseStudyNavigation } from "@/lib/projects/case-study";
import dynamic from "next/dynamic";

const ProjectCaseStudyModal = dynamic(
  () =>
    import("@/components/projects/project-case-study-modal").then(
      (mod) => mod.ProjectCaseStudyModal,
    ),
);

interface ProjectCaseStudyModalLoaderProps {
  navigation: ProjectCaseStudyNavigation;
}

export function ProjectCaseStudyModalLoader({
  navigation,
}: ProjectCaseStudyModalLoaderProps) {
  return <ProjectCaseStudyModal navigation={navigation} />;
}
