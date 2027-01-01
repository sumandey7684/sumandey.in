import { Suspense } from "react";
import { GithubActivityClient } from "@/components/landing/github-activity-client";
import { getGithubActivityByYear } from "@/lib/github-activity";

async function GithubActivityContent() {
  const activity = await getGithubActivityByYear();

  if (!activity) {
    return (
      <p role="status" className="px-6 py-8 text-sm text-muted-foreground">
        GitHub data is unavailable right now.
      </p>
    );
  }

  return <GithubActivityClient activities={activity} />;
}

export function GithubActivity() {
  return (
    <div aria-labelledby="github-activity-heading" className="pt-4">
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
