import { getProjectCaseStudy } from "@/config/project-case-studies";
import { siteConfig } from "@/config/site";
import { getEnabledProjects } from "@/lib/projects/case-study";
import type { MetadataRoute } from "next";

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function verifiedIsoDate(value: string | undefined): string | undefined {
  return value && ISO_DATE_RE.test(value) ? value : undefined;
}

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = siteConfig.meta.url.replace(/\/+$/, "");
  const enabledProjects = getEnabledProjects();

  const projectEntries: MetadataRoute.Sitemap = enabledProjects.map(
    (project) => {
      const lastModified = verifiedIsoDate(
        getProjectCaseStudy(project.id)?.metadata?.lastUpdated,
      );
      return {
        url: `${baseUrl}/project/${project.id}`,
        ...(lastModified ? { lastModified } : {}),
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

  const homeEntry: MetadataRoute.Sitemap[number] = {
    url: baseUrl,
    ...(latestProjectDate ? { lastModified: latestProjectDate } : {}),
    changeFrequency: "monthly",
    priority: 1,
  };

  const seen = new Set<string>();
  return [homeEntry, ...projectEntries].filter((entry) => {
    if (seen.has(entry.url)) return false;
    seen.add(entry.url);
    return true;
  });
}
