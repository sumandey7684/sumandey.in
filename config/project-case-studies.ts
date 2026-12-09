import type { ProjectId } from "@/config/projects";
import type {
  Project,
  ProjectCaseStudy,
  ProjectLinks,
} from "@/config/types";

export type ProjectCaseStudyId = ProjectId;

export type ProjectCaseStudiesMap = Record<
  ProjectCaseStudyId,
  ProjectCaseStudy
>;

/**
 * Case study configuration keyed by project ID from `config/projects.ts`.
 * Dates (`metadata.lastUpdated` and `lighthouse.auditedAt`) use ISO `YYYY-MM-DD`.
 * Entries stay empty until verified content and assets are added.
 */
export const projectCaseStudiesConfig: ProjectCaseStudiesMap = {
  astradb: {},
  meshpay: {},
  deeptrace: {},
  "podcast-buddy": {},
  railgaadi: {},
  pdfly: {},
  "readme-hub": {},
  chatwrapped: {},
  tale: {},
};

export function getProjectCaseStudy(
  projectId: Project["id"]
): ProjectCaseStudy | undefined {
  return projectCaseStudiesConfig[projectId as ProjectCaseStudyId];
}

export function resolveProjectLinks(
  project: Pick<Project, "githubUrl" | "liveUrl">,
  caseStudy?: ProjectCaseStudy
): ProjectLinks {
  return {
    githubUrl: caseStudy?.links?.githubUrl ?? project.githubUrl,
    liveUrl: caseStudy?.links?.liveUrl ?? project.liveUrl,
  };
}
