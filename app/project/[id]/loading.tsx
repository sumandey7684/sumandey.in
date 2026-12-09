export default function ProjectLoading() {
  return (
    <main
      id="main-content"
      className="case-study-typography relative flex min-h-dvh flex-col items-center justify-center border-b-2 bg-background px-4 pt-20 pb-24 sm:px-6 md:pb-16"
    >
      <p
        role="status"
        aria-live="polite"
        className="font-mono text-xs text-muted-foreground"
      >
        Loading case study
      </p>
    </main>
  );
}
