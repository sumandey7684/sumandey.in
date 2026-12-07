"use client";

import { CalendarDays, Coffee } from "lucide-react";

const pillClassName =
  "liquid-glass inline-flex items-center gap-1.5 rounded-full px-5 py-1.5 font-mono text-[11px] tracking-[0.15em] text-muted-foreground transition-[color,transform] duration-200 motion-safe:hover:-translate-y-px hover:text-foreground";

const footerCtas = [
  {
    label: "Buy me a coffee",
    href: "https://buymeacoffee.com/sumandey",
    Icon: Coffee,
  },
  {
    label: "Book a meeting",
    href: "https://cal.com/suman-dey",
    Icon: CalendarDays,
  },
] as const;

export function VisitorCounterOdometer() {
  return (
    <div className="flex flex-wrap items-center justify-center gap-2">
      {footerCtas.map(({ label, href, Icon }) => (
        <a
          key={label}
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          className={pillClassName}
        >
          <Icon className="size-3.5 shrink-0" aria-hidden="true" />
          <span>{label}</span>
          <span className="sr-only"> (opens in a new tab)</span>
        </a>
      ))}
    </div>
  );
}
