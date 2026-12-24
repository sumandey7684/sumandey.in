import { Suspense } from "react";
import { FaGithub } from "react-icons/fa6";
import { Heatmap } from "@/components/shared/heatmap";
import { SideNote } from "@/components/shared/side-note";
import { YearWrapButton } from "@/components/landing/year-wrap-button";
import { getGithubActivity } from "@/lib/github-activity";

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="flex min-w-0 flex-col gap-0.5 px-3 py-2">
      <span className="font-mono text-xs text-muted-foreground">
        {label}
      </span>
      <span className="text-base font-medium tracking-tight text-foreground">
        {value.toLocaleString("en-US")}
      </span>
    </div>
  );
}

async function GithubActivityContent() {
  const activity = await getGithubActivity();

  if (!activity) {
    return (
      <p role="status" className="px-6 py-8 text-sm text-muted-foreground">
        GitHub data is unavailable right now.
      </p>
    );
  }

  return (
    <div className="flex flex-col gap-4 px-4 pb-4 sm:px-6">
      <div className="grid grid-cols-2 gap-px overflow-hidden rounded-lg bg-border sm:grid-cols-5">
        <div className="bg-background">
          <Stat label="Contributions" value={activity.totalContributions} />
        </div>
        <div className="bg-background">
          <Stat label="Current streak" value={activity.currentStreak} />
        </div>
        <div className="bg-background">
          <Stat label="Longest streak" value={activity.longestStreak} />
        </div>
        <div className="bg-background">
          <Stat label="Public repos" value={activity.publicRepos} />
        </div>
        <div className="bg-background">
          <Stat label="Stars" value={activity.totalStars} />
        </div>
      </div>
      <div className="relative bg-background scroll-mt-20">
        <SideNote side="right">
          Commits and streaks, shipped in public
        </SideNote>
        <Heatmap
          days={activity.days}
          label="GitHub contributions, last 365 days"
          layout="monthly"
        />
      </div>
    </div>
  );
}

export function GithubActivity() {
  return (
    <div aria-labelledby="github-activity-heading" className="pt-4">
      <h3
        id="github-activity-heading"
        className="flex items-center gap-1.5 px-6 pb-2 text-sm font-medium tracking-tight text-foreground"
      >
        <FaGithub className="size-4 shrink-0" aria-hidden="true" />
        <span>GitHub</span>
        <YearWrapButton
          imageAlt="GitHub 2026 year wrap"
          imageHeight={1536}
          imageScale={0.78}
          imageFrameInset={19}
          imageSrc="/year-wrap/github.png"
          imageWidth={882}
        />
      </h3>
      <Suspense
        fallback={
          <div
            role="status"
            aria-label="Loading GitHub activity"
            className="mx-4 mb-4 h-40 motion-safe:animate-pulse rounded-lg bg-muted/40 sm:mx-6"
          />
        }
      >
        <GithubActivityContent />
      </Suspense>
    </div>
  );
}
