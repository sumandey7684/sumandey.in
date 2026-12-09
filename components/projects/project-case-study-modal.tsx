"use client";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  ProjectCaseStudyBody,
  ProjectCaseStudyNavFooter,
} from "@/components/projects/project-case-study-shell";
import type { ProjectCaseStudyNavigation } from "@/lib/projects/case-study";
import { useRouter } from "next/navigation";
import { useCallback, useState } from "react";

interface ProjectCaseStudyModalProps {
  navigation: ProjectCaseStudyNavigation;
}

export function ProjectCaseStudyModal({
  navigation,
}: ProjectCaseStudyModalProps) {
  const router = useRouter();
  const [open, setOpen] = useState(true);
  const { project } = navigation;

  const handleOpenChange = useCallback(
    (nextOpen: boolean) => {
      if (!nextOpen) {
        setOpen(false);
        router.back();
      }
    },
    [router],
  );

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="case-study-typography flex max-h-[calc(100dvh-1.5rem)] w-[calc(100%-1.5rem)] max-w-2xl flex-col gap-0 overflow-hidden p-0 sm:max-h-[calc(100dvh-3rem)] sm:w-[calc(100%-2rem)] sm:p-0">
        <DialogHeader className="shrink-0 space-y-1 border-b border-dashed border-border px-5 py-4 pr-12 sm:px-6">
          <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
            <DialogTitle className="text-base font-medium text-foreground">
              {project.title}
            </DialogTitle>
            <span className="font-mono text-xs tabular-nums text-muted-foreground">
              {project.year}
            </span>
          </div>
          <DialogDescription className="text-sm leading-snug text-muted-foreground">
            {project.tagline}
          </DialogDescription>
        </DialogHeader>

        <div className="shrink-0 border-b border-dashed border-border px-4 py-1.5 sm:px-5">
          <ProjectCaseStudyNavFooter
            navigation={navigation}
            replaceHistory
            ariaLabel="Top project navigation"
          />
        </div>

        <div
          role="region"
          tabIndex={0}
          aria-label={`${project.title} case study content`}
          className="min-h-0 flex-1 overflow-y-auto px-5 py-5 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-ring sm:px-6"
        >
          <ProjectCaseStudyBody navigation={navigation} />
        </div>

        <div className="shrink-0 border-t border-dashed border-border px-4 py-2 sm:px-5">
          <ProjectCaseStudyNavFooter
            navigation={navigation}
            replaceHistory
            ariaLabel="Bottom project navigation"
          />
        </div>
      </DialogContent>
    </Dialog>
  );
}
