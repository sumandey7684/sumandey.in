"use client";

import {
  Contrast,
  FolderOpen,
  Home,
  Link,
  Monitor,
  Moon,
  Sun,
} from "@/components/shared/site-icons";
import { FaGithub } from "react-icons/fa6";
import { useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import { useMemo } from "react";

import {
  CommandPalette,
  type CommandPaletteGroup,
  type CommandPalettePage,
} from "@/components/ui/command-palette";
import { bookshelfConfig } from "@/config/books";
import { siteConfig } from "@/config/site";
import { bannerClientConfig, siteUrl } from "@/config/site-client";
import { playCopySound } from "@/lib/copy-sound";

/**
 * The site-wide command palette, mounted once in the header.
 */
export function SiteCommandPalette({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const router = useRouter();
  const { setTheme } = useTheme();

  const groups = useMemo<CommandPaletteGroup[]>(() => {
    const go = (href: string) => () => router.push(href);
    const scrollToSection = (id: string) => () => {
      const target = document.getElementById(id);
      if (!target) return;
      const reduced =
              process.env.NODE_ENV === "production" &&
              window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      target.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
    };
    const sectionLabels: Record<string, string> = {
      projects: "Work",
      certifications: "Certificates",
      skills: "Stack",
      socials: "Socials",
    };
    const sections = siteConfig.sectionOrder
      .filter((id) => siteConfig.sectionFlags[id] && id !== "bookshelf")
      .map((id) => ({
        id: `go-section-${id}`,
        label: sectionLabels[id] ?? id.charAt(0).toUpperCase() + id.slice(1),
        icon: id === "projects" ? <FolderOpen className="size-4" /> : <Link className="size-4" />,
        keywords: [id, sectionLabels[id] ?? id],
        onSelect: scrollToSection(id),
      }));

    return [
      {
        label: "Navigate",
        items: [
          {
            id: "go-home",
            label: "Home",
            icon: <Home className="size-4" />,
            keywords: ["landing", "start", "top"],
            onSelect: go("/"),
          },
          ...sections,
          {
            id: "go-bookshelf",
            label: bookshelfConfig.title,
            icon: <FolderOpen className="size-4" />,
            keywords: ["books", "reading", "library", "shelf"],
            onSelect: go(bookshelfConfig.href),
          },
        ],
      },
      {
        label: "Actions",
        items: [
          {
            id: "open-github",
            label: "Open GitHub",
            icon: <FaGithub className="size-4" />,
            badge: "external",
            keywords: ["repo", "source", "repository", "code", "stars"],
            onSelect: () =>
              window.open(bannerClientConfig.openSourceUrl, "_blank"),
          },
          {
            id: "copy-url",
            label: "Copy site URL",
            icon: <Link className="size-4" />,
            keywords: ["link", "share", "address", "copy"],
            onSelect: () => {
              navigator.clipboard
                ?.writeText(siteUrl)
                .then(() => playCopySound())
                .catch(() => {});
            },
          },
          {
            id: "change-theme",
            label: "Change theme…",
            icon: <Contrast className="size-4" />,
            keywords: ["dark", "light", "system", "appearance", "mode"],
            page: "theme",
          },
        ],
      },
    ];
  }, [router]);

  const pages = useMemo<CommandPalettePage[]>(
    () => [
      {
        id: "theme",
        label: "Theme",
        placeholder: "Search themes…",
        items: [
          {
            id: "theme-light",
            label: "Light",
            icon: <Sun className="size-4" />,
            onSelect: () => setTheme("light"),
          },
          {
            id: "theme-dark",
            label: "Dark",
            icon: <Moon className="size-4" />,
            onSelect: () => setTheme("dark"),
          },
          {
            id: "theme-system",
            label: "System",
            icon: <Monitor className="size-4" />,
            onSelect: () => setTheme("system"),
          },
        ],
      },
    ],
    [setTheme],
  );

  return (
    <CommandPalette
      groups={groups}
      pages={pages}
      open={open}
      onOpenChange={onOpenChange}
      recents
      hotkey={false}
    />
  );
}
