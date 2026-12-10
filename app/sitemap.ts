import { getProjectCaseStudy } from "@/config/project-case-studies";
import { siteConfig } from "@/config/site";
import { getEnabledProjects } from "@/lib/projects/case-study";
import type { MetadataRoute } from "next";

export default function sitemap(): MetadataRoute.Sitemap {
  const enabledProjects = getEnabledProjects();

  const projectEntries: MetadataRoute.Sitemap = enabledProjects.map(
    (project) => {
      const lastUpdated = getProjectCaseStudy(project.id)?.metadata?.lastUpdated;
      return {
        url: `${siteConfig.meta.url}/project/${project.id}`,
        ...(lastUpdated ? { lastModified: lastUpdated } : {}),
        changeFrequency: "monthly",
        priority: 0.8,
      };
    },
  );

  const latestProjectDate = projectEntries
    .map((entry) =>
      typeof entry.lastModified === "string" ? entry.lastModified : null,
    )
    .filter((date): date is string => date !== null)
    .sort()
    .at(-1);

  const baseEntries: MetadataRoute.Sitemap = siteConfig.meta.sitemap.map(
    (item) => ({
      ...item,
      ...(latestProjectDate ? { lastModified: latestProjectDate } : {}),
    }),
  );

  return [...baseEntries, ...projectEntries];
}

