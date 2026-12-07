export const VisitorCounterSkeleton = () => {
  // Matches the two CTA glass pills so the footer does not shift when the
  // streamed content replaces this.
  return (
    <div
      aria-hidden="true"
      className="flex flex-wrap items-center justify-center gap-2"
    >
      <div className="h-10 w-40 animate-pulse rounded-full bg-muted" />
      <div className="h-10 w-36 animate-pulse rounded-full bg-muted" />
    </div>
  );
};
