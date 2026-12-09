import { ProjectCaseStudyModalLoader } from "@/components/projects/project-case-study-modal-loader";
import { getProjectCaseStudyNavigation } from "@/lib/projects/case-study";
import { notFound } from "next/navigation";

export default async function InterceptedProjectPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const navigation = getProjectCaseStudyNavigation(id);

  if (!navigation) {
    notFound();
  }

  return <ProjectCaseStudyModalLoader navigation={navigation} />;
}
