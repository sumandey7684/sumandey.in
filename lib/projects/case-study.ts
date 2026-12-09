import { getProjectCaseStudy } from "@/config/project-case-studies";
import { projectsConfig } from "@/config/projects";
import type { Project, ProjectCaseStudy } from "@/config/types";

export interface ProjectNavLink {
  id: string;
  title: string;
}

export interface ProjectCaseStudyNavigation {
  project: Project;
  caseStudy: ProjectCaseStudy | undefined;
  previous: ProjectNavLink | null;
  next: ProjectNavLink | null;
  index: number;
  total: number;
}

export function getEnabledProjects(): Project[] {
  return projectsConfig
    .filter((project) => project.enabled !== false)
    .sort((a, b) => a.order - b.order);
}

export function getProjectCaseStudyNavigation(
  id: string,
): ProjectCaseStudyNavigation | null {
  const enabledProjects = getEnabledProjects();
  const index = enabledProjects.findIndex((project) => project.id === id);

  if (index === -1) {
    return null;
  }

  const project = enabledProjects[index];
  const prevProject = index > 0 ? enabledProjects[index - 1] : null;
  const nextProject =
    index < enabledProjects.length - 1 ? enabledProjects[index + 1] : null;

  return {
    project,
    caseStudy: getProjectCaseStudy(project.id),
    previous: prevProject
      ? { id: prevProject.id, title: prevProject.title }
      : null,
    next: nextProject ? { id: nextProject.id, title: nextProject.title } : null,
    index,
    total: enabledProjects.length,
  };
}
