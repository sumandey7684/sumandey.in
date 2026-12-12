"use client";

import { useEffect, useState } from "react";

let pageVisitRequest: Promise<number | null> | undefined;

function recordPageVisit() {
  pageVisitRequest ??= fetch("/api/visitor-counter", {
    method: "POST",
    cache: "no-store",
    headers: { Accept: "application/json" },
  })
    .then(async (response) => {
      if (!response.ok) return null;

      const payload: unknown = await response.json();
      if (!payload || typeof payload !== "object") return null;

      const result = payload as { success?: unknown; count?: unknown };
      return result.success === true &&
        typeof result.count === "number" &&
        Number.isSafeInteger(result.count) &&
        result.count >= 1
        ? result.count
        : null;
    })
    .catch(() => null);

  return pageVisitRequest;
}

const pillClassName =
  "inline-flex min-h-9 max-w-full items-center rounded-full bg-secondary px-3 text-[11px] font-medium text-muted-foreground ring-1 ring-inset ring-border";

export function VisitorCounterOdometer() {
  const [count, setCount] = useState<number | null>(null);
  const [status, setStatus] = useState<"loading" | "success" | "error">(
    "loading",
  );

  useEffect(() => {
    let mounted = true;

    void recordPageVisit().then((nextCount) => {
      if (!mounted) return;
      if (nextCount === null) {
        setStatus("error");
        return;
      }

      setCount(nextCount);
      setStatus("success");
    });

    return () => {
      mounted = false;
    };
  }, []);

  if (status !== "success" || count === null) return null;

  return (
    <div
      data-visitor-count={count}
      data-visitor-status={status}
      className={pillClassName}
      aria-label={`Hi, you are visitor number ${count}.`}
    >
      <span className="whitespace-nowrap">
        Hi, you are <span className="font-semibold tabular-nums text-foreground">#{count}</span> visitor.
      </span>
    </div>
  );
}
