import { Suspense } from "react";
import { Heatmap } from "@/components/shared/heatmap";
import { SideNote } from "@/components/shared/side-note";
import { getLeetcodeActivity } from "@/lib/leetcode-activity";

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

async function LeetcodeActivityContent() {
  const activity = await getLeetcodeActivity();

  if (!activity) {
    return (
      <p role="status" className="px-6 py-8 text-sm text-muted-foreground">
        LeetCode data is unavailable right now.
      </p>
    );
  }

  return (
    <div className="flex flex-col gap-4 px-4 pb-4 sm:px-6">
      <div className="grid grid-cols-2 gap-px overflow-hidden rounded-lg bg-border sm:grid-cols-3 lg:grid-cols-6">
        <div className="bg-background">
          <Stat label="Solved" value={activity.totalSolved} />
        </div>
        <div className="bg-background">
          <Stat label="Easy" value={activity.easy} />
        </div>
        <div className="bg-background">
          <Stat label="Medium" value={activity.medium} />
        </div>
        <div className="bg-background">
          <Stat label="Hard" value={activity.hard} />
        </div>
        <div className="bg-background">
          <Stat label="Current streak" value={activity.currentStreak} />
        </div>
        <div className="bg-background">
          <Stat label="Longest streak" value={activity.longestStreak} />
        </div>
      </div>
      <div className="relative bg-background scroll-mt-20">
        <SideNote side="right">Problems I solve to stay sharp</SideNote>
        <Heatmap
          days={activity.days}
          label="LeetCode submissions, last 365 days"
        />
      </div>
    </div>
  );
}

export function LeetcodeActivity() {
  return (
    <div aria-labelledby="leetcode-activity-heading" className="pt-2">
      <h3
        id="leetcode-activity-heading"
        className="px-6 pb-2 text-sm font-medium tracking-tight text-foreground"
      >
        LeetCode
      </h3>
      <Suspense
        fallback={
          <div
            role="status"
            aria-label="Loading LeetCode activity"
            className="mx-4 mb-4 h-40 motion-safe:animate-pulse rounded-lg bg-muted/40 sm:mx-6"
          />
        }
      >
        <LeetcodeActivityContent />
      </Suspense>
    </div>
  );
}
