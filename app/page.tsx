import dynamic from "next/dynamic";
import { About } from "@/components/landing/about";
import { Bookshelf } from "@/components/landing/bookshelf";
import { Certifications } from "@/components/landing/certifications";
import { Footer } from "@/components/landing/footer";
import { Hero } from "@/components/landing/hero";
import { Activity } from "@/components/landing/activity";
import { Experience } from "@/components/landing/experience";
import { Education } from "@/components/landing/education";
import { ProfileBanner } from "@/components/landing/profile-banner";
import { Skills } from "@/components/landing/skills";
import { PixelDissolve } from "@/components/ui/pixel-dissolve";
import { SideNote } from "@/components/shared/side-note";
import { projectsConfig, projectsSectionConfig } from "@/config/projects";
import { getEnabledBooks } from "@/config/books";
import { sectionNotes } from "@/config/section-notes";
import { siteConfig } from "@/config/site";
import type { SectionId } from "@/config/types";
import type { ReactElement } from "react";
import type { ProjectExplorerItem } from "@/components/project-explorer";

const HomeProjectExplorer = dynamic(() =>
  import("@/components/landing/home-project-explorer").then(
    (mod) => mod.HomeProjectExplorer,
  ),
);
const Social = dynamic(() => import("@/components/landing/social"));
const HomeSectionRail = dynamic(() =>
  import("@/components/landing/home-section-rail").then(
    (mod) => mod.HomeSectionRail,
  ),
);

/* The explorer never reads case-study content, tags, or status, so those
   fields stay on the server instead of crossing the client boundary. */
const explorerProjects: ProjectExplorerItem[] = projectsConfig.map(
  (project) => ({
    id: project.id,
    title: project.title,
    subtitle: project.tagline,
    year: project.year,
    description: project.description,
    category: project.category,
    href: `/project/${project.id}`,
    liveUrl: project.liveUrl,
    githubUrl: project.githubUrl,
    image: project.image || undefined,
    imageAlt: project.imageAlt,
    enabled: project.enabled,
    order: project.order,
  }),
);

// Disabled sections (services, workflow, github, contact) are intentionally
// omitted here so Turbopack does not include their client chunks in `/` while
// their sectionFlags remain false. Re-add a factory here when enabling one.
const staticSections: Partial<Record<SectionId, () => ReactElement>> = {
  socials: () => <Social />,
  skills: () => <Skills />,
  about: () => <About />,
  experience: () => <Experience />,
  education: () => <Education />,
  projects: () => (
    <HomeProjectExplorer
      projects={explorerProjects}
      title={projectsSectionConfig.title}
    />
  ),
  bookshelf: () => <Bookshelf books={getEnabledBooks()} />,
  certifications: () => <Certifications />,
  activity: () => <Activity />,
};

export default function Home() {
  const visibleSections = siteConfig.sectionOrder.filter(
    (id) => siteConfig.sectionFlags[id],
  );
  const sectionLabels: Partial<Record<SectionId, string>> = {
    projects: "Work",
    certifications: "Certificates",
    socials: "Contact",
  };

  return (
    <>
      <main
        id="main-content"
        tabIndex={-1}
        className="relative flex min-h-dvh flex-col gap-y-4 overflow-x-clip border-x bg-background pt-0 focus:outline-none xl:overflow-x-visible"
      >
        <div id="hero" className="bg-background scroll-mt-20">
          <ProfileBanner />
          <Hero />
        </div>
        {siteConfig.sectionOrder.map((sectionId) => {
          if (!siteConfig.sectionFlags[sectionId]) {
            return null;
          }

          const renderSection = staticSections[sectionId];
          if (!renderSection) {
            return null;
          }

          const note = sectionNotes[sectionId];

          return (
            <div
              key={sectionId}
              id={sectionId}
              className="relative bg-background scroll-mt-20"
            >
              {note && <SideNote side={note.side}>{note.text}</SideNote>}
              {renderSection()}
            </div>
          );
        })}
      </main>
      <Footer />
      <HomeSectionRail
        items={[
          { id: "hero", label: "Top" },
          ...visibleSections.map((id) => ({
            id,
            label: sectionLabels[id] ?? `${id.charAt(0).toUpperCase()}${id.slice(1)}`,
          })),
        ]}
      />
      <div className="pointer-events-none fixed bottom-0 left-0 right-0 z-50 mx-auto w-full max-w-[var(--frame-max-w)]">
        <div aria-hidden="true" className="bottom-blur" />
        <PixelDissolve />
      </div>
    </>
  );
}
