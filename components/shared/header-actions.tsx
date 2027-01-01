"use client";

import { Kbd } from "@/components/ui/kbd";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import dynamic from "next/dynamic";
import { bannerClientConfig } from "@/config/site-client";

import { useTheme } from "next-themes";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState, type SVGProps } from "react";
import { navigationConfig } from "@/config/navigation";
import { FaGithub } from "react-icons/fa6";

import styles from "./site-header.module.css";

const SiteCommandPalette = dynamic(
  () =>
    import("@/components/shared/site-command-palette").then(
      (mod) => mod.SiteCommandPalette,
    ),
  { ssr: false },
);

const GITHUB_STARS_CACHE_KEY = "gh-stars-cache";
const GITHUB_STARS_TTL_MS = 10 * 60 * 1000;

function SearchIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" {...props}>
      <circle cx="10.75" cy="10.75" r="6.25" stroke="currentColor" strokeWidth="1.8" />
      <path d="m15.4 15.4 4.1 4.1" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

function SunIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" {...props}>
      <circle cx="12" cy="12" r="3.4" fill="currentColor" />
      <path d="M12 3.4v2M12 18.6v2M3.4 12h2M18.6 12h2M5.92 5.92l1.42 1.42M16.66 16.66l1.42 1.42M18.08 5.92l-1.42 1.42M7.34 16.66l-1.42 1.42" stroke="currentColor" strokeWidth="1.45" strokeLinecap="round" />
    </svg>
  );
}

function MoonSparkleIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" {...props}>
      <path d="M15.85 4.35a7.4 7.4 0 1 0 3.8 12.95A7.65 7.65 0 0 1 15.85 4.35Z" fill="currentColor" />
      <path d="m18.45 4.5.55 1.55 1.5.55-1.5.55-.55 1.55-.55-1.55-1.5-.55 1.5-.55.55-1.55Z" fill="currentColor" />
    </svg>
  );
}

function GitHubStarIcon() {
  return (
    <span aria-hidden="true" className="relative block size-[16.2px] shrink-0 perspective-near">
      <span className="relative block size-full transform-3d motion-safe:transition-transform motion-safe:duration-500 motion-safe:ease-[cubic-bezier(0.34,1.56,0.64,1)] motion-safe:pointer-fine:group-hover:rotate-x-12 motion-safe:pointer-fine:group-hover:rotate-y-180 motion-safe:group-focus-visible:rotate-x-12 motion-safe:group-focus-visible:rotate-y-180">
        <span className="absolute inset-0 backface-hidden">
          <FaGithub className="block size-full" focusable="false" />
        </span>
      </span>
    </span>
  );
}

function GitHubNavLink() {
  const [starCount, setStarCount] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    let idleId = 0;
    let timeoutId = 0;

    const startFetch = () => {
      try {
        const cachedRaw = sessionStorage.getItem(GITHUB_STARS_CACHE_KEY);
        if (cachedRaw) {
          const cached = JSON.parse(cachedRaw) as { value?: string; ts?: number };
          if (
            typeof cached.value === "string" &&
            typeof cached.ts === "number" &&
            Date.now() - cached.ts < GITHUB_STARS_TTL_MS
          ) {
            setStarCount(cached.value);
            return;
          }
        }
      } catch {
        // ignore storage errors
      }
      try {
        const path = new URL(bannerClientConfig.openSourceUrl).pathname
          .split("/")
          .filter(Boolean);
        const [owner, repo] = path;
        if (!owner || !repo) return;

        fetch(`https://api.github.com/repos/${owner}/${repo}`, {
          signal: controller.signal,
        })
          .then((response) => (response.ok ? response.json() : null))
          .then((data: { stargazers_count?: number } | null) => {
            if (!data || typeof data.stargazers_count !== "number") return;
            const formatted = new Intl.NumberFormat("en", {
              notation: "compact",
              maximumFractionDigits: 1,
            }).format(data.stargazers_count);
            setStarCount(formatted);
            try {
              sessionStorage.setItem(
                GITHUB_STARS_CACHE_KEY,
                JSON.stringify({ value: formatted, ts: Date.now() }),
              );
            } catch {
              // ignore storage errors
            }
          })
          .catch(() => {
            // silently fail to keep UI stable
          });
      } catch {
        // silently fail if URL parsing fails
      }
    };

    const scheduleIdle = () => {
      if (typeof window.requestIdleCallback === "function") {
        idleId = window.requestIdleCallback(startFetch, { timeout: 2500 });
      } else {
        timeoutId = window.setTimeout(startFetch, 1200);
      }
    };

    if (document.readyState === "complete") {
      scheduleIdle();
    } else {
      window.addEventListener("load", scheduleIdle, { once: true });
    }

    return () => {
      controller.abort();
      window.removeEventListener("load", scheduleIdle);
      if (idleId && typeof window.cancelIdleCallback === "function") {
        window.cancelIdleCallback(idleId);
      }
      if (timeoutId) window.clearTimeout(timeoutId);
    };
  }, []);

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Link
          href={bannerClientConfig.openSourceUrl}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={
            starCount !== null
              ? `${navigationConfig.githubLabel}, ${starCount} ${starCount === "1" ? "star" : "stars"}`
              : navigationConfig.githubLabel
          }
          className={`group ${styles.githubLink} outline-none`}
        >
          <span className={styles.githubFace}>
            <GitHubStarIcon />
            {starCount !== null && (
              <span aria-hidden="true" className="font-mono text-[10px]">
                {starCount}
              </span>
            )}
          </span>
        </Link>
      </TooltipTrigger>
      <TooltipContent><p>{bannerClientConfig.openSourceTooltip}</p></TooltipContent>
    </Tooltip>
  );
}

export function HeaderActions() {
  const { setTheme, resolvedTheme } = useTheme();
  const themeAudioRef = useRef<HTMLAudioElement>(null);
  const themeButtonRef = useRef<HTMLButtonElement | null>(null);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [paletteMounted, setPaletteMounted] = useState(false);

  const playThemeAudio = () => {
    if (themeAudioRef.current) {
      themeAudioRef.current.currentTime = 0;
      themeAudioRef.current.play().catch(() => {});
    }
  };

  const toggleTheme = useCallback((origin?: HTMLElement | null) => {
    playThemeAudio();
    const nextTheme = resolvedTheme === "dark" ? "light" : "dark";
    const reducedMotion =
          process.env.NODE_ENV === "production" &&
          window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const transitionDocument = document as Document & {
      startViewTransition?: (update: () => void) => { finished: Promise<void> };
    };

    if (!reducedMotion && transitionDocument.startViewTransition) {
      const rect = (origin ?? themeButtonRef.current)?.getBoundingClientRect();
      if (rect) {
        document.documentElement.style.setProperty("--theme-transition-x", `${rect.left + rect.width / 2}px`);
        document.documentElement.style.setProperty("--theme-transition-y", `${rect.top + rect.height / 2}px`);
      }
      const transition = transitionDocument.startViewTransition(() => setTheme(nextTheme));
      transition.finished.finally(() => {
        document.documentElement.style.removeProperty("--theme-transition-x");
        document.documentElement.style.removeProperty("--theme-transition-y");
      });
      return;
    }

    setTheme(nextTheme);
  }, [resolvedTheme, setTheme]);

  useEffect(() => {
    const handleGlobalKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        (e.target as HTMLElement).isContentEditable
      ) {
        return;
      }

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaletteMounted(true);
        setPaletteOpen((prev) => !prev);
        return;
      }

      if (
        e.key.toLowerCase() === bannerClientConfig.themeShortcut.toLowerCase()
      ) {
        e.preventDefault();
        toggleTheme();
      }
    };

    window.addEventListener("keydown", handleGlobalKeyDown);
    return () => window.removeEventListener("keydown", handleGlobalKeyDown);
  }, [toggleTheme]);

  useEffect(() => {
    const themeAudio = themeAudioRef.current;
    return () => {
      themeAudio?.pause();
    };
  }, []);

  return (
    <>
      <div
        className={`${styles.headerReveal} no-js-visible pointer-events-auto flex shrink-0 items-center gap-2`}
      >
        <Tooltip>
          <TooltipTrigger asChild>
            <button
              type="button"
              aria-label={navigationConfig.search}
              onClick={() => {
                setPaletteMounted(true);
                setPaletteOpen(true);
              }}
              className={`${styles.utility} ${styles.searchUtility} cursor-pointer`}
            >
              <span className={styles.utilityFace}><SearchIcon className="size-[21px]" /></span>
            </button>
          </TooltipTrigger>
          <TooltipContent>
            <p className="flex items-center gap-1">{navigationConfig.search} <Kbd>Ctrl / ⌘</Kbd> <Kbd>K</Kbd></p>
          </TooltipContent>
        </Tooltip>
        <GitHubNavLink />
        <Tooltip>
          <TooltipTrigger asChild>
            <button
              type="button"
              aria-label={bannerClientConfig.themeToggleLabel}
              className={`${styles.utility} cursor-pointer`}
              ref={themeButtonRef}
              onClick={(event) => toggleTheme(event.currentTarget)}
            >
              <span className={styles.utilityFace}>
                <SunIcon className="size-[19px] rotate-0 scale-100 transition-transform duration-300 dark:-rotate-90 dark:scale-0 motion-reduce:transition-none" />
                <MoonSparkleIcon className="absolute size-[20px] rotate-90 scale-0 transition-transform duration-300 dark:rotate-0 dark:scale-100 motion-reduce:transition-none" />
              </span>
            </button>
          </TooltipTrigger>
          <TooltipContent>
            <p>{bannerClientConfig.themeTooltip} <Kbd>{bannerClientConfig.themeShortcut}</Kbd></p>
          </TooltipContent>
        </Tooltip>
      </div>

      <audio
        ref={themeAudioRef}
        src={bannerClientConfig.switchAudioSrc}
        preload="none"
      />

      {paletteMounted && (
        <SiteCommandPalette open={paletteOpen} onOpenChange={setPaletteOpen} />
      )}
    </>
  );
}
