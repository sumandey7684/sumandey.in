/**
 * Generators for the `llms.txt` index and the `llms-full.txt` single-file dump.
 *
 * Both are derived entirely from `config/`, so content never has to be kept in
 * sync by hand. Everything is server-only: the routes that call these are
 * prerendered at build time.
 */

import { experience } from "@/config/experience";
import { heroConfig } from "@/config/hero";
import { getProjectCaseStudy } from "@/config/project-case-studies";
import { siteConfig } from "@/config/site";
import { siteUrl } from "@/config/site-client";
import { skillsConfig, skillsSectionConfig } from "@/config/skills";
import { socialsConfig } from "@/config/socials";
import { getEnabledProjects } from "@/lib/projects/case-study";

/** House rule: no em dashes anywhere in generated copy. */
function dedash(input: string): string {
  return input.replace(/\u2014/g, "-").replace(/\u2013/g, "-");
}

/** Collapse to a single line for use inside a link list. */
function oneLine(input: string): string {
  return dedash(input).replace(/\s+/g, " ").trim();
}

function introLine(): string {
  const { personal } = siteConfig;
  const primary = experience[0];
  const roleLine = primary
    ? `${oneLine(primary.role)} at ${oneLine(primary.company)}, based in ${personal.location.label}.`
    : `Software developer based in ${personal.location.label}.`;
  return `${roleLine} ${oneLine(heroConfig.description)}`;
}

function stackLines(): string[] {
  return skillsSectionConfig.categories.map((category) => {
    const names = [...skillsConfig]
      .filter((s) => s.enabled !== false && s.category === category.id)
      .sort((a, b) => a.order - b.order)
      .map((s) => s.name);
    return names.length > 0
      ? `- ${category.label}: ${names.join(", ")}`
      : `- ${category.label}: none listed`;
  });
}

function projectIndexLines(): string[] {
  return getEnabledProjects().map((project) => {
    const caseStudy = getProjectCaseStudy(project.id);
    const canonicalUrl = `${siteUrl}/project/${project.id}`;
    const tech = caseStudy?.techStack?.length
      ? ` Tech: ${caseStudy.techStack.join(", ")}.`
      : "";
    const links: string[] = [];
    if (project.githubUrl) links.push(`GitHub: ${project.githubUrl}`);
    if (project.liveUrl) links.push(`Live: ${project.liveUrl}`);
    const linkSuffix = links.length > 0 ? ` (${links.join(" | ")})` : "";
    return `- [${oneLine(project.title)}](${canonicalUrl}): ${oneLine(project.description)}${tech}${linkSuffix}`;
  });
}

function projectFullBlocks(): string[] {
  const blocks: string[] = [];
  for (const project of getEnabledProjects()) {
    const caseStudy = getProjectCaseStudy(project.id);
    const canonicalUrl = `${siteUrl}/project/${project.id}`;
    blocks.push(
      `### ${oneLine(project.title)} (${project.year})`,
      "",
      `${oneLine(project.tagline)}.`,
      "",
      dedash(project.description),
      "",
      `- Canonical URL: ${canonicalUrl}`,
    );
    if (caseStudy?.metadata?.category) {
      blocks.push(`- Category: ${oneLine(caseStudy.metadata.category)}`);
    }
    if (caseStudy?.techStack?.length) {
      blocks.push(`- Technologies: ${caseStudy.techStack.join(", ")}`);
    }
    if (project.githubUrl) {
      blocks.push(`- GitHub: ${project.githubUrl}`);
    }
    if (project.liveUrl) {
      blocks.push(`- Live site: ${project.liveUrl}`);
    }
    if (caseStudy?.metadata?.lastUpdated) {
      blocks.push(`- Last updated: ${caseStudy.metadata.lastUpdated}`);
    }
    blocks.push("");
  }
  return blocks;
}

function contactLines(): string[] {
  return [...socialsConfig]
    .filter((s) => s.enabled !== false)
    .sort((a, b) => a.order - b.order)
    .map((s) => {
      const target = s.href ?? s.copyValue ?? s.handle;
      return target
        ? `- ${s.platform}: ${s.handle} (${target})`
        : `- ${s.platform}: ${s.handle}`;
    });
}

/**
 * `llms.txt`: a short, link-dense index. Follows the llmstxt.org shape: an H1,
 * a blockquote summary, then `##` sections of `- [name](url): description`.
 */
export function buildLlmsTxt(): string {
  const { meta, personal, about } = siteConfig;

  const sections: string[] = [
    `# ${personal.fullName}`,
    "",
    `> ${oneLine(meta.description)}`,
    "",
    introLine(),
    "",
    "## About",
    "",
    oneLine(about.body),
    "",
    "## Experience",
    "",
    ...experience.map(
      (e) =>
        `- ${oneLine(e.role)}, ${oneLine(e.company)} (${oneLine(e.duration)}): ${oneLine(e.highlights[0] ?? "")}`,
    ),
    "",
    "## Projects",
    "",
    ...projectIndexLines(),
    "",
    "## Stack",
    "",
    ...stackLines(),
    "",
    "## Contact",
    "",
    ...contactLines(),
    "",
    "## Optional",
    "",
    `- [Full plain-text version of this site](${siteUrl}/llms-full.txt): portfolio overview, experience, projects, stack, and contact in one file`,
    `- [Sitemap](${siteUrl}/sitemap.xml)`,
    `- [Source code](${siteConfig.banner.openSourceUrl}): portfolio source repository`,
  ];

  return `${sections.join("\n")}\n`;
}

/**
 * `llms-full.txt`: the whole portfolio inlined so a model can answer from this
 * file alone without fetching additional pages.
 */
export async function buildLlmsFullTxt(): Promise<string> {
  const { meta, personal, about } = siteConfig;

  const sections: string[] = [
    `# ${personal.fullName}`,
    "",
    `> ${oneLine(meta.description)}`,
    "",
    introLine(),
    "",
    "## About",
    "",
    dedash(about.body),
    "",
    "## Experience",
    "",
  ];

  for (const item of experience) {
    sections.push(
      `### ${oneLine(item.role)}, ${oneLine(item.company)} (${oneLine(item.duration)})`,
      "",
      `- Location: ${oneLine(item.location)} (${oneLine(item.workType)})`,
      `- Company URL: ${item.companyUrl}`,
      ...(item.highlights ?? []).map((h) => `- ${dedash(h)}`),
      `- Stack: ${item.stack.join(", ")}`,
      "",
    );
  }

  sections.push("## Projects", "", ...projectFullBlocks());

  sections.push("## Stack", "", ...stackLines(), "");

  sections.push("## Contact", "", ...contactLines(), "");

  sections.push(
    "## Links",
    "",
    `- Portfolio: ${siteUrl}`,
    `- Index: ${siteUrl}/llms.txt`,
    `- Sitemap: ${siteUrl}/sitemap.xml`,
    `- Source code: ${siteConfig.banner.openSourceUrl}`,
    "",
  );

  return `${sections.join("\n").replace(/\n{3,}/g, "\n\n").trimEnd()}\n`;
}

/** Shared llms route paths. */
export const llmsRoutes = {
  index: `${siteUrl}/llms.txt`,
  full: `${siteUrl}/llms-full.txt`,
} as const;
