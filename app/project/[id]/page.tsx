import { ProjectCaseStudyPageShell } from "@/components/projects/project-case-study-shell";
import { projectsConfig } from "@/config/projects";
import { siteConfig } from "@/config/site";
import type { Project, ProjectCaseStudy } from "@/config/types";
import {
  getEnabledProjects,
  getProjectCaseStudyNavigation,
} from "@/lib/projects/case-study";
import type { Metadata } from "next";
import { notFound } from "next/navigation";

export const revalidate = 3600;

const KNOWN_LANGUAGES = new Set([
  "C++17",
  "Java 17",
  "Python",
  "TypeScript",
  "JavaScript",
  "HTML5",
]);

const KNOWN_RUNTIMES = new Set([
  "Next.js",
  "React",
  "FastAPI",
  "Spring Boot",
  "Vite",
  "Ollama",
]);

function serializeJsonLd(data: unknown): string {
  return JSON.stringify(data)
    .replace(/</g, "\\u003c")
    .replace(/>/g, "\\u003e")
    .replace(/&/g, "\\u0026")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029");
}

function buildProjectJsonLd(
  project: Project,
  caseStudy: ProjectCaseStudy | undefined,
) {
  const baseUrl = siteConfig.meta.url;
  const projectUrl = `${baseUrl}/project/${project.id}`;
  const techStack = caseStudy?.techStack ?? [];

  const programmingLanguage = techStack.filter((item) =>
    KNOWN_LANGUAGES.has(item),
  );
  const runtimePlatform = techStack.filter((item) => KNOWN_RUNTIMES.has(item));

  const softwareNode: Record<string, unknown> = {
    "@type": "SoftwareSourceCode",
    "@id": `${projectUrl}#software`,
    name: project.title,
    description: project.description,
    url: projectUrl,
    image: `${baseUrl}${siteConfig.meta.ogImage.url}`,
    author: {
      "@id": `${baseUrl}/#person`,
    },
    isPartOf: {
      "@id": `${baseUrl}/#website`,
    },
    copyrightYear: project.year,
  };

  if (project.githubUrl) {
    softwareNode.codeRepository = project.githubUrl;
  }
  if (project.liveUrl) {
    softwareNode.sameAs = [project.liveUrl];
  }
  if (programmingLanguage.length > 0) {
    softwareNode.programmingLanguage =
      programmingLanguage.length === 1
        ? programmingLanguage[0]
        : programmingLanguage;
  }
  if (runtimePlatform.length > 0) {
    softwareNode.runtimePlatform =
      runtimePlatform.length === 1 ? runtimePlatform[0] : runtimePlatform;
  }
  if (techStack.length > 0) {
    softwareNode.keywords = techStack;
  }
  if (caseStudy?.metadata?.lastUpdated) {
    softwareNode.dateModified = caseStudy.metadata.lastUpdated;
  }

  return {
    "@context": "https://schema.org",
    "@graph": [
      softwareNode,
      {
        "@type": "BreadcrumbList",
        "@id": `${projectUrl}#breadcrumb`,
        itemListElement: [
          {
            "@type": "ListItem",
            position: 1,
            name: "Home",
            item: baseUrl,
          },
          {
            "@type": "ListItem",
            position: 2,
            name: "Projects",
            item: `${baseUrl}/#projects`,
          },
          {
            "@type": "ListItem",
            position: 3,
            name: project.title,
            item: projectUrl,
          },
        ],
      },
    ],
  };
}

export async function generateStaticParams() {
  return getEnabledProjects().map((project) => ({
    id: project.id,
  }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const project = projectsConfig.find(
    (item) => item.id === id && item.enabled !== false,
  );

  if (!project) {
    return {
      title: "Project Not Found",
    };
  }

  const url = `${siteConfig.meta.url}/project/${project.id}`;
  const title = `${project.title}: ${project.tagline}`;

  return {
    title,
    description: project.description,
    keywords: [
      ...siteConfig.meta.keywords,
      ...project.tags,
      "portfolio project",
      "developer project",
    ],
    alternates: {
      canonical: url,
    },
    openGraph: {
      type: "article",
      url,
      title,
      description: project.description,
      siteName: siteConfig.meta.shortTitle,
      images: [siteConfig.meta.ogImage.url],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description: project.description,
      creator: siteConfig.meta.twitterCreator,
      images: [siteConfig.meta.ogImage.url],
    },
  };
}

export default async function ProjectPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const navigation = getProjectCaseStudyNavigation(id);

  if (!navigation) {
    notFound();
  }

  const jsonLd = buildProjectJsonLd(navigation.project, navigation.caseStudy);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(jsonLd) }}
      />
      <ProjectCaseStudyPageShell navigation={navigation} />
    </>
  );
}
