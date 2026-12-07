import { VisitorCounterOdometer } from "@/components/landing/visitor-counter-odometer";

/* CTA pills over the footer Earth. Kept as a dedicated slot so the footer
   Suspense boundary can still stream this island independently. */
export function VisitorCounter() {
  return <VisitorCounterOdometer />;
}
