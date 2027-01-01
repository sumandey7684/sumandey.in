"use client";

import { HeaderActions } from "@/components/shared/header-actions";
import { Logo } from "@/components/shared/logo";
import { siteNavigationItems, isNavigationItemActive } from "@/components/shared/site-navigation";
import { navigationConfig } from "@/config/navigation";
import { siteConfig } from "@/config/site";
import { cn } from "@/lib/utils";
import type { SVGProps } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import styles from "./site-header.module.css";

type ShortcutIconProps = SVGProps<SVGSVGElement>;

function BriefcaseIcon(props: ShortcutIconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" {...props}>
      <path d="M5 8.5h14a1.5 1.5 0 0 1 1.5 1.5v8A1.5 1.5 0 0 1 19 19.5H5A1.5 1.5 0 0 1 3.5 18v-8A1.5 1.5 0 0 1 5 8.5Z" fill="currentColor" />
      <path d="M8.5 8.5V6.75A1.75 1.75 0 0 1 10.25 5h3.5a1.75 1.75 0 0 1 1.75 1.75V8.5" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
      <path d="M3.8 12.25h16.4M10 12.25v1.4h4v-1.4" stroke="var(--background)" strokeWidth="1.35" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function MedalIcon(props: ShortcutIconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" {...props}>
      <path d="m8 3 3 6.5-2.75 2.1L5.5 5.25A1.5 1.5 0 0 1 8 3ZM16 3l-3 6.5 2.75 2.1 2.75-6.35A1.5 1.5 0 0 0 16 3Z" fill="#ef75a8" />
      <path d="m8.7 3.5 2.3 5 1-1 1 1 2.3-5" stroke="#7ed0ff" strokeWidth="1.1" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="12" cy="14.25" r="5.25" fill="#f4a83f" />
      <circle cx="12" cy="14.25" r="3.5" fill="#5667d8" />
      <path d="m12 11.8.72 1.48 1.63.24-1.18 1.15.28 1.62-1.45-.76-1.46.76.28-1.62-.0 0-1.18-1.15 1.63-.24L12 11.8Z" fill="#ffd86b" />
    </svg>
  );
}

function ContactIcon(props: ShortcutIconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" {...props}>
      <path d="M4.25 11.7c0-3.25 3.45-5.7 7.7-5.7 4.3 0 7.8 2.4 7.8 5.7 0 3.18-3.35 5.55-7.65 5.55-.9 0-1.75-.1-2.55-.32l-3.55 1.58.8-2.66c-1.6-1.02-2.55-2.48-2.55-4.15Z" fill="currentColor" />
      <path d="M7.75 11.9h.01M11.95 11.9h.01M16.15 11.9h.01" stroke="var(--surface-fill)" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

const sectionShortcuts = [
  { id: "projects", label: "Work", Icon: BriefcaseIcon },
  { id: "certifications", label: "Certificates", Icon: MedalIcon },
  { id: "socials", label: "Contact", Icon: ContactIcon },
] as const;

export function SiteHeader() {
  const pathname = usePathname();

  return (
    <header className="pointer-events-none sticky top-3 z-40 mx-auto -mb-14 flex h-14 w-full max-w-[var(--frame-max-w)] items-center px-3 sm:top-4">
      <div
        className={cn(
          styles.headerReveal,
          "no-js-visible pointer-events-auto flex h-14 w-full items-center justify-between gap-4 px-3",
        )}
      >
        <nav
          aria-label={navigationConfig.label}
          className="flex items-center gap-2"
        >
          <Link
            href="/"
            aria-label="Home"
            aria-current={pathname === "/" ? "page" : undefined}
            className={cn(
              "flex size-11 shrink-0 items-center justify-center rounded-xl outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
              styles.homeLink,
            )}
          >
            <span aria-hidden="true" className={styles.logoStage}>
              <Logo size={34} />
            </span>
          </Link>

          <div className="hidden items-center gap-1.5 md:flex">
            <svg
              viewBox="0 0 16 16"
              aria-hidden="true"
              focusable="false"
              className="mx-0.5 size-4 shrink-0 text-muted-foreground/60"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <circle cx="3" cy="4" r="1.25" fill="currentColor" stroke="none" />
              <path d="M7.5 4H13M3 9v3h5" />
              <circle
                cx="12.5"
                cy="12"
                r="1.25"
                className="fill-primary/70"
                stroke="none"
              />
            </svg>
            {siteNavigationItems.filter((item) => item.id !== "home").map((item) => {
              const active = isNavigationItemActive(item, pathname);
              return (
                <Link
                  key={item.id}
                  href={item.href}
                  aria-current={active ? "location" : undefined}
                  data-active={active}
                  className={styles.tab}
                >
                  <span className={styles.label}>{item.label}</span>
                  <span aria-hidden="true" className={styles.tile}>
                    <item.Icon className="text-foreground" />
                  </span>
                </Link>
              );
            })}
            <div className="hidden items-center gap-1 xl:flex">
              {sectionShortcuts
                .filter((item) => siteConfig.sectionFlags[item.id])
                .map((item) => (
                  <a
                    key={item.id}
                    href={`#${item.id}`}
                    className={styles.tab}
                    onClick={(event) => {
                      const target = document.getElementById(item.id);
                      if (!target) return;
                      event.preventDefault();
                      const reduced =
                                              process.env.NODE_ENV === "production" &&
                                              window.matchMedia("(prefers-reduced-motion: reduce)").matches;
                      target.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
                    }}
                  >
                    <span className={styles.label}>{item.label}</span>
                    <span aria-hidden="true" className={styles.tile}>
                      <item.Icon className="size-[18px] text-foreground" />
                    </span>
                  </a>
                ))}
            </div>
          </div>
        </nav>
        <HeaderActions />
      </div>
    </header>
  );
}
