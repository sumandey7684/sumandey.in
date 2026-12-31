"use client";

import { HeaderActions } from "@/components/shared/header-actions";
import { Logo } from "@/components/shared/logo";
import { siteNavigationItems, isNavigationItemActive } from "@/components/shared/site-navigation";
import { navigationConfig } from "@/config/navigation";
import { siteConfig } from "@/config/site";
import { cn } from "@/lib/utils";
import Link from "next/link";
import { usePathname } from "next/navigation";
import styles from "./site-header.module.css";

const sectionShortcuts = [
  { id: "projects", label: "Work" },
  { id: "certifications", label: "Certificates" },
  { id: "socials", label: "Contact" },
] as const;

export function SiteHeader() {
  const pathname = usePathname();

  return (
    <header className="pointer-events-none sticky top-3 z-40 mx-auto -mb-14 flex h-14 w-full max-w-[var(--frame-max-w)] items-center px-3 sm:top-4">
      <div
        className={cn(
          styles.headerReveal,
          styles.capsule,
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
                      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
                      target.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
                    }}
                  >
                    <span className={styles.label}>{item.label}</span>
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
