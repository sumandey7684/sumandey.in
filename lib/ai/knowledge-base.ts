/**
 * Centralized, server-only portfolio knowledge base for the Multi-Provider AI Assistant.
 *
 * Derived directly from the verified `config/` sources of truth without duplicating
 * portfolio data or inventing unverified details (such as education or disabled certificates).
 */

import { experience } from "@/config/experience";
import { heroConfig } from "@/config/hero";
import { getProjectCaseStudy } from "@/config/project-case-studies";
import { aboutItems, siteConfig } from "@/config/site";
import { siteUrl } from "@/config/site-client";
import { skillsConfig, skillsSectionConfig } from "@/config/skills";
import { socialsConfig } from "@/config/socials";
import type {
  ProjectCompletionStatus,
  ProjectDeploymentStatus,
} from "@/config/types";
import { getEnabledProjects } from "@/lib/projects/case-study";

export interface PortfolioPersonalKnowledge {
  fullName: string;
  firstName: string;
  location: string;
  timezone: string;
  siteUrl: string;
  githubUsername: string;
  leetcodeUsername: string;
  summary: string;
  heroDescription: string;
  about: readonly string[];
}

export interface PortfolioExperienceKnowledge {
  company: string;
  companyUrl: string;
  role: string;
  duration: string;
  location: string;
  workType: string;
  highlights: readonly string[];
  stack: readonly string[];
}

export interface PortfolioSkillCategoryKnowledge {
  id: string;
  label: string;
  skills: readonly string[];
}

export interface PortfolioProjectComponentKnowledge {
  category: string;
  summary: string;
}

export interface PortfolioProjectKnowledge {
  id: string;
  title: string;
  tagline: string;
  description: string;
  year: number;
  category: string;
  canonicalUrl: string;
  githubUrl?: string;
  liveUrl?: string;
  deploymentStatus: ProjectDeploymentStatus;
  completionStatus: ProjectCompletionStatus;
  lastUpdated?: string;
  techStack: readonly string[];
  architectureOverview: readonly string[];
  coreComponents: readonly PortfolioProjectComponentKnowledge[];
  keyFeatures: readonly string[];
}

export interface PortfolioContactKnowledge {
  platform: string;
  handle: string;
  url?: string;
}

export interface PortfolioKnowledgeBase {
  personal: PortfolioPersonalKnowledge;
  experience: readonly PortfolioExperienceKnowledge[];
  skills: readonly PortfolioSkillCategoryKnowledge[];
  projects: readonly PortfolioProjectKnowledge[];
  contacts: readonly PortfolioContactKnowledge[];
}

function dedash(input: string): string {
  return input.replace(/\u2014/g, "-").replace(/\u2013/g, "-");
}

function cleanText(input: string): string {
  return dedash(input).replace(/\s+/g, " ").trim();
}

function buildPersonalKnowledge(): PortfolioPersonalKnowledge {
  const { meta, personal } = siteConfig;
  return {
    fullName: personal.fullName,
    firstName: personal.firstName,
    location: personal.location.label,
    timezone: personal.location.timeZone,
    siteUrl,
    githubUsername: personal.githubUsername,
    leetcodeUsername: personal.leetcodeUsername,
    summary: cleanText(meta.description),
    heroDescription: cleanText(heroConfig.description),
    about: aboutItems.map((item) => cleanText(`${item.lead} ${item.body}`)),
  };
}

function buildExperienceKnowledge(): readonly PortfolioExperienceKnowledge[] {
  return experience.map((item) => ({
    company: cleanText(item.company),
    companyUrl: item.companyUrl,
    role: cleanText(item.role),
    duration: cleanText(item.duration),
    location: cleanText(item.location),
    workType: cleanText(item.workType),
    highlights: item.highlights.map(cleanText),
    stack: [...item.stack],
  }));
}

function buildSkillsKnowledge(): readonly PortfolioSkillCategoryKnowledge[] {
  return skillsSectionConfig.categories.map((category) => ({
    id: category.id,
    label: category.label,
    skills: [...skillsConfig]
      .filter((skill) => skill.enabled !== false && skill.category === category.id)
      .sort((a, b) => a.order - b.order)
      .map((skill) => skill.name),
  }));
}

function buildProjectsKnowledge(): readonly PortfolioProjectKnowledge[] {
  return getEnabledProjects().map((project) => {
    const caseStudy = getProjectCaseStudy(project.id);
    const liveUrl = project.liveUrl ?? caseStudy?.links?.liveUrl;
    const githubUrl = project.githubUrl ?? caseStudy?.links?.githubUrl;
    const deploymentStatus: ProjectDeploymentStatus =
      caseStudy?.metadata?.deploymentStatus ??
      (liveUrl ? "deployed" : "not-deployed");
    const completionStatus: ProjectCompletionStatus =
      caseStudy?.metadata?.completionStatus ?? "completed";

    return {
      id: project.id,
      title: cleanText(project.title),
      tagline: cleanText(project.tagline),
      description: cleanText(project.description),
      year: project.year,
      category: cleanText(caseStudy?.metadata?.category ?? project.category),
      canonicalUrl: `${siteUrl}/project/${project.id}`,
      githubUrl,
      liveUrl,
      deploymentStatus,
      completionStatus,
      lastUpdated: caseStudy?.metadata?.lastUpdated,
      techStack: caseStudy?.techStack ? [...caseStudy.techStack] : [],
      architectureOverview: caseStudy?.architectureOverview?.paragraphs
        ? caseStudy.architectureOverview.paragraphs.map(cleanText)
        : [],
      coreComponents: caseStudy?.architectureOverview?.coreComponents
        ? caseStudy.architectureOverview.coreComponents.map((component) => ({
            category: cleanText(component.category),
            summary: cleanText(component.summary),
          }))
        : [],
      keyFeatures: caseStudy?.features
        ? caseStudy.features.map((feature) =>
            cleanText(`${feature.title}: ${feature.description}`),
          )
        : [],
    };
  });
}

function buildContactsKnowledge(): readonly PortfolioContactKnowledge[] {
  return [...socialsConfig]
    .filter((social) => social.enabled !== false)
    .sort((a, b) => a.order - b.order)
    .map((social) => ({
      platform: social.platform,
      handle: social.handle,
      url: social.href,
    }));
}

let cachedKnowledgeBase: PortfolioKnowledgeBase | null = null;

/**
 * Returns the complete, verified portfolio knowledge base derived from `config/`.
 */
export function getPortfolioKnowledgeBase(): PortfolioKnowledgeBase {
  if (!cachedKnowledgeBase) {
    cachedKnowledgeBase = {
      personal: buildPersonalKnowledge(),
      experience: buildExperienceKnowledge(),
      skills: buildSkillsKnowledge(),
      projects: buildProjectsKnowledge(),
      contacts: buildContactsKnowledge(),
    };
  }
  return cachedKnowledgeBase;
}

/**
 * Retrieves verified knowledge for a single project by its canonical ID.
 */
export function getPortfolioProjectKnowledge(
  projectId: string,
): PortfolioProjectKnowledge | undefined {
  return getPortfolioKnowledgeBase().projects.find(
    (project) => project.id === projectId,
  );
}

/**
 * Formats the verified portfolio knowledge base into a structured plain-text
 * context block suitable for grounding any AI provider system prompt.
 */
export function formatPortfolioKnowledgeForPrompt(
  kb: PortfolioKnowledgeBase = getPortfolioKnowledgeBase(),
): string {
  const lines: string[] = [
    `# Portfolio Knowledge Base: ${kb.personal.fullName}`,
    "",
    "## Personal Information",
    `- Name: ${kb.personal.fullName}`,
    `- Location: ${kb.personal.location} (${kb.personal.timezone})`,
    `- Portfolio URL: ${kb.personal.siteUrl}`,
    `- Summary: ${kb.personal.summary}`,
    `- Focus: ${kb.personal.heroDescription}`,
    ...kb.personal.about.map((paragraph) => `- About: ${paragraph}`),
    "",
    "## Experience",
  ];

  for (const item of kb.experience) {
    lines.push(
      `### ${item.role} at ${item.company} (${item.duration})`,
      `- Location: ${item.location} (${item.workType})`,
      `- Company URL: ${item.companyUrl}`,
      `- Stack: ${item.stack.join(", ")}`,
      ...item.highlights.map((highlight) => `- ${highlight}`),
      "",
    );
  }

  lines.push("## Technical Skills");
  for (const category of kb.skills) {
    if (category.skills.length > 0) {
      lines.push(`- ${category.label}: ${category.skills.join(", ")}`);
    }
  }

  lines.push("", `## Projects (${kb.projects.length} total)`);
  for (const project of kb.projects) {
    lines.push(
      `### ${project.title} (${project.year})`,
      `- Tagline: ${project.tagline}`,
      `- Description: ${project.description}`,
      `- Category: ${project.category}`,
      `- Deployment status: ${project.deploymentStatus}`,
      `- Portfolio page: ${project.canonicalUrl}`,
    );
    if (project.githubUrl) {
      lines.push(`- GitHub: ${project.githubUrl}`);
    }
    if (project.liveUrl) {
      lines.push(`- Live URL: ${project.liveUrl}`);
    }
    if (project.techStack.length > 0) {
      lines.push(`- Tech stack: ${project.techStack.join(", ")}`);
    }
    if (project.architectureOverview.length > 0) {
      lines.push(`- Architecture: ${project.architectureOverview.join(" ")}`);
    }
    if (project.coreComponents.length > 0) {
      lines.push(
        `- Core components: ${project.coreComponents
          .map((c) => `${c.category}: ${c.summary}`)
          .join(" | ")}`,
      );
    }
    lines.push("");
  }

  lines.push("## Contact & Social Links");
  for (const contact of kb.contacts) {
    lines.push(
      contact.url
        ? `- ${contact.platform}: ${contact.handle} (${contact.url})`
        : `- ${contact.platform}: ${contact.handle}`,
    );
  }

  return lines.join("\n").trimEnd();
}
