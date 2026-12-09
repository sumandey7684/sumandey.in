import { ProjectCaseStudyPageShell } from "@/components/projects/project-case-study-shell";
import { projectsConfig } from "@/config/projects";
import { siteConfig } from "@/config/site";
import {
  getEnabledProjects,
  getProjectCaseStudyNavigation,
} from "@/lib/projects/case-study";
import type { Metadata } from "next";
import { notFound } from "next/navigation";

export const revalidate = 3600;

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
    },
    twitter: {
      card: "summary_large_image",
      title,
      description: project.description,
      creator: siteConfig.meta.twitterCreator,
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

  return <ProjectCaseStudyPageShell navigation={navigation} />;
}
