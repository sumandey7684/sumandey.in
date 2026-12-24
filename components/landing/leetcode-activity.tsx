import { Suspense, type ReactNode } from "react";
import Image from "next/image";
import { SiLeetcode } from "react-icons/si";
import { Heatmap } from "@/components/shared/heatmap";
import { SideNote } from "@/components/shared/side-note";
import { LeetcodeBadges } from "@/components/landing/leetcode-badges";
import { mergeActivityDays } from "@/lib/activity-utils";
import { getLeetcodeActivity } from "@/lib/leetcode-activity";
import { getTufActivity } from "@/lib/tuf-activity";
import { YearWrapButton } from "@/components/landing/year-wrap-button";

type YearWrapConfig = {
  imageAlt: string;
  imageHeight: number;
  imageScale?: number;
  imageFrameInset?: number;
  glassFrame?: boolean;
  imageSrc: string;
  imageWidth: number;
};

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

function TufLogo() {
  return (
    <>
      <Image
        src="/images/tuf-logo-light.png"
        alt=""
        width={18}
        height={12}
        className="h-3.5 w-auto shrink-0 dark:hidden"
        aria-hidden="true"
        unoptimized
      />
      <Image
        src="/images/tuf-logo-dark.png"
        alt=""
        width={16}
        height={16}
        className="hidden size-4 shrink-0 dark:inline-block"
        aria-hidden="true"
        unoptimized
      />
    </>
  );
}

function StatCard({
  title,
  icon,
  stats,
  unavailableMessage,
  yearWrap,
}: {
  title: string;
  icon: ReactNode;
  stats: Array<{ label: string; value: number }> | null;
  unavailableMessage: string;
  yearWrap: YearWrapConfig;
}) {
  return (
    <div className="flex min-w-0 flex-col gap-2">
      <h3 className="flex items-center gap-1.5 text-sm font-medium tracking-tight text-foreground">
        {icon}
        <span>{title}</span>
        <YearWrapButton {...yearWrap} />
      </h3>
      {stats ? (
        <div className="grid grid-cols-2 gap-px overflow-hidden rounded-lg bg-border sm:grid-cols-3">
          {stats.map((stat) => (
            <div key={stat.label} className="bg-background">
              <Stat label={stat.label} value={stat.value} />
            </div>
          ))}
        </div>
      ) : (
        <p
          role="status"
          className="rounded-lg bg-muted/20 px-4 py-6 text-sm text-muted-foreground"
        >
          {unavailableMessage}
        </p>
      )}
    </div>
  );
}

async function LeetcodeActivityContent() {
  const [leetcode, tuf] = await Promise.all([
    getLeetcodeActivity(),
    getTufActivity(),
  ]);

  if (!leetcode && !tuf) {
    return (
      <p role="status" className="px-6 py-8 text-sm text-muted-foreground">
        LeetCode and TakeUForward data are unavailable right now.
      </p>
    );
  }

  const leetcodeStats = leetcode
    ? [
        { label: "Solved", value: leetcode.totalSolved },
        { label: "Easy", value: leetcode.easy },
        { label: "Medium", value: leetcode.medium },
        { label: "Hard", value: leetcode.hard },
        { label: "Current streak", value: leetcode.currentStreak },
        { label: "Longest streak", value: leetcode.longestStreak },
      ]
    : null;

  const tufStats = tuf
    ? [
        { label: "Solved", value: tuf.totalSolved },
        { label: "Submissions", value: tuf.totalSubmissions },
        { label: "Active days", value: tuf.activeDays },
        { label: "Current streak", value: tuf.currentStreak },
        { label: "Longest streak", value: tuf.longestStreak },
        { label: "Total DSA", value: tuf.totalDsa },
      ]
    : null;

  const combinedDays = mergeActivityDays([leetcode?.days, tuf?.days]);

  return (
    <div className="flex flex-col gap-4 px-4 pb-4 sm:px-6">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <StatCard
          title="LeetCode"
          icon={<SiLeetcode className="size-4 shrink-0" aria-hidden="true" />}
          stats={leetcodeStats}
          unavailableMessage="LeetCode data is unavailable right now."
          yearWrap={{
            imageAlt: "LeetCode 2026 year wrap",
            imageHeight: 1596,
            imageScale: 0.78,
            imageFrameInset: 19,
            imageSrc: "/year-wrap/leetcode.png",
            imageWidth: 906,
          }}
        />
        <StatCard
          title="TakeUForward"
          icon={<TufLogo />}
          stats={tufStats}
          unavailableMessage="TakeUForward data is unavailable right now."
          yearWrap={{
            imageAlt: "TakeUForward 2026 year wrap",
            imageHeight: 882,
            glassFrame: true,
            imageSrc: "/year-wrap/tuf.png",
            imageWidth: 706,
          }}
        />
      </div>
      <div className="relative flex flex-col gap-2 bg-background scroll-mt-20">
        <SideNote side="right">Problems I solve to stay sharp</SideNote>
        <p className="font-mono text-xs text-muted-foreground">
          DSA Contributions
        </p>
        <Heatmap
          days={combinedDays}
          label="DSA Contributions"
          layout="monthly"
        />
      </div>
      {leetcode && leetcode.badges.length > 0 ? (
        <LeetcodeBadges badges={leetcode.badges} />
      ) : null}
    </div>
  );
}

export function LeetcodeActivity() {
  return (
    <div aria-labelledby="dsa-activity-heading" className="pt-2">
      <h3 id="dsa-activity-heading" className="sr-only">
        DSA Contributions
      </h3>
      <Suspense
        fallback={
          <div
            role="status"
            aria-label="Loading DSA activity"
            className="mx-4 mb-4 h-48 motion-safe:animate-pulse rounded-lg bg-muted/40 sm:mx-6"
          />
        }
      >
        <LeetcodeActivityContent />
      </Suspense>
    </div>
  );
}
