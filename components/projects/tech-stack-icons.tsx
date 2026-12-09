import { createElement, type ComponentType, type ReactElement } from "react";
import {
  AudioLines,
  BarChart3,
  Bell,
  Camera,
  Code2,
  Compass,
  Database,
  FileArchive,
  FileCode2,
  FileOutput,
  FileSearch,
  FileText,
  Layers,
  Lock,
  Newspaper,
  Route,
  Server,
} from "lucide-react";
import { FaJava } from "react-icons/fa6";
import {
  SiCmake,
  SiCplusplus,
  SiFastapi,
  SiFfmpeg,
  SiFramer,
  SiGooglegemini,
  SiHtml5,
  SiJavascript,
  SiJunit5,
  SiMaplibre,
  SiMarkdown,
  SiNextdotjs,
  SiOllama,
  SiPydantic,
  SiPytest,
  SiPython,
  SiRadixui,
  SiReact,
  SiReactquery,
  SiSpring,
  SiSpringboot,
  SiTailwindcss,
  SiThymeleaf,
  SiTypescript,
  SiUpstash,
  SiVite,
  SiVitest,
} from "react-icons/si";

export type TechStackIconComponent = ComponentType<{ className?: string }>;

function wrapLucide(
  Icon: ComponentType<{ className?: string; strokeWidth?: number }>,
): TechStackIconComponent {
  return function WrappedLucideIcon({ className }) {
    return <Icon className={className} strokeWidth={1.75} aria-hidden="true" />;
  };
}

function wrapBrand(
  Icon: ComponentType<{ className?: string }>,
): TechStackIconComponent {
  return function WrappedBrandIcon({ className }) {
    return <Icon className={className} aria-hidden="true" />;
  };
}

const TECH_STACK_ICONS: Record<string, TechStackIconComponent> = {
  // Languages
  "c++": wrapBrand(SiCplusplus),
  "c++17": wrapBrand(SiCplusplus),
  "java": wrapBrand(FaJava),
  "java 17": wrapBrand(FaJava),
  "python": wrapBrand(SiPython),
  "typescript": wrapBrand(SiTypescript),
  "javascript": wrapBrand(SiJavascript),
  "html": wrapBrand(SiHtml5),
  "html5": wrapBrand(SiHtml5),

  // Frameworks & runtimes
  "next.js": wrapBrand(SiNextdotjs),
  "react": wrapBrand(SiReact),
  "vite": wrapBrand(SiVite),
  "tailwind css": wrapBrand(SiTailwindcss),
  "spring boot": wrapBrand(SiSpringboot),
  "spring data jpa": wrapBrand(SiSpring),
  "thymeleaf": wrapBrand(SiThymeleaf),
  "fastapi": wrapBrand(SiFastapi),
  "pydantic": wrapBrand(SiPydantic),
  "radix ui": wrapBrand(SiRadixui),
  "framer motion": wrapBrand(SiFramer),
  "wouter": wrapLucide(Route),
  "react markdown": wrapBrand(SiMarkdown),

  // Data, state, caching & messaging
  "h2 database": wrapLucide(Database),
  "upstash redis": wrapBrand(SiUpstash),
  "tanstack query": wrapBrand(SiReactquery),
  "zustand": wrapLucide(Layers),
  "web push": wrapLucide(Bell),

  // Geospatial & visualization
  "maplibre gl": wrapBrand(SiMaplibre),
  "turf.js": wrapLucide(Compass),
  "recharts": wrapLucide(BarChart3),

  // AI, media & networking
  "ollama": wrapBrand(SiOllama),
  "google gemini": wrapBrand(SiGooglegemini),
  "google genai": wrapBrand(SiGooglegemini),
  "gnews api": wrapLucide(Newspaper),
  "edge tts": wrapLucide(AudioLines),
  "ffmpeg": wrapBrand(SiFfmpeg),
  "cpp-httplib": wrapLucide(Server),

  // Browser document & archive utilities
  "pdf-lib": wrapLucide(FileText),
  "pdfjs-dist": wrapLucide(FileSearch),
  "react-pdf": wrapLucide(FileCode2),
  "jspdf": wrapLucide(FileOutput),
  "html2canvas": wrapLucide(Camera),
  "pdf-encrypt-lite": wrapLucide(Lock),
  "jszip": wrapLucide(FileArchive),

  // Build & testing
  "cmake": wrapBrand(SiCmake),
  "junit": wrapBrand(SiJunit5),
  "pytest": wrapBrand(SiPytest),
  "vitest": wrapBrand(SiVitest),
};

const FALLBACK_TECH_ICON = wrapLucide(Code2);

/**
 * Resolves a consistent icon component for a technology tag name.
 * Strips trailing version numbers when an exact match is not present
 * so versioned labels still map cleanly to their canonical icon.
 */
export function getTechStackIcon(name: string): TechStackIconComponent {
  const normalized = name.trim().toLowerCase();
  if (TECH_STACK_ICONS[normalized]) {
    return TECH_STACK_ICONS[normalized];
  }

  const withoutVersion = normalized.replace(/\s+\d+(?:\.\d+)*$/, "");
  return TECH_STACK_ICONS[withoutVersion] ?? FALLBACK_TECH_ICON;
}

export function TechStackIcon({
  name,
  className,
}: {
  name: string;
  className?: string;
}): ReactElement {
  return createElement(getTechStackIcon(name), { className });
}
