"use client";

import { useEffect, useRef, useState } from "react";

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
const animationDuration = 3000;

function easeOutExpo(progress: number) {
  return progress === 1 ? 1 : 1 - 2 ** (-10 * progress);
}

export function VisitorCounterOdometer() {
  const [count, setCount] = useState<number | null>(null);
  const [displayedCount, setDisplayedCount] = useState(0);
  const [status, setStatus] = useState<"loading" | "success" | "error">(
    "loading",
  );
  const counterRef = useRef<HTMLDivElement>(null);
  const hasAnimatedRef = useRef(false);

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

  useEffect(() => {
    if (status !== "success" || count === null || hasAnimatedRef.current) {
      return;
    }

    const counter = counterRef.current;
    if (!counter) return;

    let animationFrame: number | null = null;
    let observer: IntersectionObserver | null = null;

    const startAnimation = () => {
      if (hasAnimatedRef.current) return;

      hasAnimatedRef.current = true;
      observer?.disconnect();

      const prefersReducedMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)",
      ).matches && process.env.NODE_ENV === "production";
      if (prefersReducedMotion) {
        setDisplayedCount(count);
        return;
      }

      const startedAt = performance.now();
      const animate = (now: number) => {
        const progress = Math.min((now - startedAt) / animationDuration, 1);
        setDisplayedCount(Math.round(easeOutExpo(progress) * count));
        if (progress < 1) {
          animationFrame = requestAnimationFrame(animate);
        } else {
          animationFrame = null;
        }
      };

      animationFrame = requestAnimationFrame(animate);
    };

    observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) startAnimation();
      },
      { threshold: 0.1 },
    );
    observer.observe(counter);

    return () => {
      observer?.disconnect();
      if (animationFrame !== null) cancelAnimationFrame(animationFrame);
    };
  }, [count, status]);

  if (status !== "success" || count === null) return null;

  return (
    <div
      ref={counterRef}
      data-visitor-count={count}
      data-visitor-status={status}
      className={pillClassName}
      aria-label={`Hi, you are visitor number ${count}.`}
      aria-live="off"
    >
      <span className="whitespace-nowrap">
        Hi, you are <span className="font-semibold tabular-nums text-foreground">#{displayedCount}</span> visitor.
      </span>
    </div>
  );
}
