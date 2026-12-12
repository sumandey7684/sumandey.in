export const VisitorCounterSkeleton = () => {
  // Reserve space for the compact visitor pill while the client island loads.
  return (
    <div
      aria-hidden="true"
      className="flex flex-wrap items-center justify-center gap-2"
    >
      <div className="h-9 w-44 animate-pulse rounded-full bg-muted" />
    </div>
  );
};
