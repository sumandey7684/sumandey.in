import { Suspense } from "react";
import dynamic from "next/dynamic";
import { VisitorCounter } from "@/components/landing/visitor-counter";
import { VisitorCounterSkeleton } from "@/components/skeletons/visitor-counter-skeleton";

const buildTimestamp =
  process.env.VERCEL_DEPLOYMENT_CREATED_AT ?? new Date().toISOString();

const buildDate = new Date(buildTimestamp);
const lastUpdatedDate = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
  timeZone: "Asia/Kolkata",
}).format(buildDate);
const lastUpdatedTime = new Intl.DateTimeFormat("en-GB", {
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hourCycle: "h23",
  timeZone: "Asia/Kolkata",
}).format(buildDate);
const lastUpdated = `${lastUpdatedDate} · ${lastUpdatedTime} IST`;

const FooterScene = dynamic(() =>
  import("@/components/landing/footer-scene").then((mod) => mod.FooterScene),
);

export function Footer() {
  return (
    <FooterScene lastUpdated={lastUpdated}>
      <Suspense fallback={<VisitorCounterSkeleton />}>
        <VisitorCounter />
      </Suspense>
    </FooterScene>
  );
}
