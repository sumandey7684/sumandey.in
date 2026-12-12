import { VisitorCounterOdometer } from "@/components/landing/visitor-counter-odometer";

/* Kept as a dedicated footer slot so the Suspense boundary can still stream
   this client island independently. */
export function VisitorCounter() {
  return <VisitorCounterOdometer />;
}
