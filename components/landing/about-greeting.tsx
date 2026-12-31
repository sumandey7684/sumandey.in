"use client";

import { useSyncExternalStore } from "react";
import type { AboutGreetings } from "@/config/types";

function subscribe(onChange: () => void) {
  const interval = window.setInterval(onChange, 60_000);
  window.addEventListener("focus", onChange);

  return () => {
    window.clearInterval(interval);
    window.removeEventListener("focus", onChange);
  };
}

function getPeriod(): keyof AboutGreetings {
  const hour = new Date().getHours();
  if (hour >= 5 && hour < 12) return "morning";
  if (hour >= 12 && hour < 18) return "afternoon";
  return "evening";
}

function isNewYearWeek() {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "numeric",
    day: "numeric",
  }).formatToParts(new Date());
  const year = Number(parts.find((part) => part.type === "year")?.value);
  const month = Number(parts.find((part) => part.type === "month")?.value);
  const day = Number(parts.find((part) => part.type === "day")?.value);
  return year === 2027 && month === 1 && day >= 1 && day <= 7;
}

// Keep the server and first browser render identical until local time is known.
const getServerSnapshot = () => null;

export function AboutGreeting({
  fallback,
  greetings,
}: {
  fallback: string;
  greetings: AboutGreetings;
}) {
  const period = useSyncExternalStore(subscribe, getPeriod, getServerSnapshot);
  const newYearWeek = useSyncExternalStore(subscribe, isNewYearWeek, () => false);
  return period
    ? `${greetings[period]}${newYearWeek ? " (Happy New Year)" : ""}`
    : fallback;
}
