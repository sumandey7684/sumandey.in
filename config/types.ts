import type { MetadataRoute } from "next";
import type { ComponentType, SVGProps } from "react";

export type SectionId =
  | "socials"
  | "skills"
  | "about"
  | "projects"
  | "experience"
  | "services"
  | "workflow"
  | "github"
  | "bookshelf"
  | "certifications"
  | "activity"
  | "contact";

export interface SectionFlags {
  [key: string]: boolean;
}

export interface SectionNoteConfig {
  text: string;
  side: "left" | "right";
}

export interface SiteMetaConfig {
  url: string;
  title: string;
  titleTemplate: string;
  shortTitle: string;
  description: string;
  keywords: string[];
  authors: Array<{ name: string; url: string }>;
  creator: string;
  publisher: string;
  classification: string;
  category: string;
  locale: string;
  ogImage: {
    url: string;
    width: number;
    height: number;
    alt: string;
  };
  twitterCreator: string;
  icon: string;
  appleIcon: string;
  googleVerification: string;
  manifest: MetadataRoute.Manifest;
  robots: MetadataRoute.Robots;
  sitemap: Array<{
    url: string;
    changeFrequency:
      | "always"
      | "hourly"
      | "daily"
      | "weekly"
      | "monthly"
      | "yearly"
      | "never";
    priority: number;
  }>;
}

export interface PersonalInfo {
  fullName: string;
  firstName: string;
  avatar: {
    src: string;
    alt: string;
    fallback: string;
  };
  location: {
    label: string;
    timeZone: string;
  };
  githubUsername: string;
  leetcodeUsername: string;
  tufUsername: string;
}

export interface HeroConfig {
  greeting: string;
  waveEmoji: string | React.ElementType;
  headlineBefore: string;
  highlightedPhrases: [string, string];
  headlineAfter: string;
  description: string;
  descriptionHighlight: string;
}

export interface AboutConfig {
  title: string;
  body: string;
}

export interface FooterConfig {
  quote: string;
  attribution: string;
  credit: string;
  artwork: {
    src: string;
    width: number;
    height: number;
  };
}

export interface TrazoColophonConfig {
  label: string;
  ctaLabel: string;
  href: string;
}

export type AboutGreetings = Record<"morning" | "afternoon" | "evening", string>;

export interface AboutItem {
  id: string;
  lead: string;
  illustration: "browser" | "notebook" | "plane";
  body: string;
}

export type SkillCategory =
  | "all"
  | "language"
  | "frontend"
  | "backend"
  | "databases"
  | "ai"
  | "devops"
  | "workflow-ai";

export interface SkillCategoryConfig {
  id: SkillCategory;
  label: string;
}

export interface SkillItem {
  id: string;
  name: string;
  icon: SkillIcon;
  category: SkillCategory;
  order: number;
  enabled?: boolean;
}

export type SkillIcon =
  | "javascript"
  | "typescript"
  | "python"
  | "cpp"
  | "java"
  | "sql"
  | "react"
  | "nextjs"
  | "html5"
  | "css3"
  | "tailwind"
  | "nodejs"
  | "express"
  | "fastapi"
  | "rest-apis"
  | "postgresql"
  | "mysql"
  | "mongodb"
  | "llms"
  | "gen-ai"
  | "agentic-ai"
  | "prompt-engineering"
  | "rag"
  | "semantic-search"
  | "embeddings"
  | "langchain"
  | "langgraph"
  | "agent-orchestration"
  | "git"
  | "github-actions"
  | "cmake"
  | "docker"
  | "postman"
  | "vercel"
  | "netlify"
  | "bun"
  | "cursor"
  | "ai-sdk"
  | "claude"
  | "zed";

export interface SocialLink {
  id: string;
  platform: string;
  handle: string;
  href?: string;
  icon: SocialIcon;
  order: number;
  enabled?: boolean;
  action?: "copy" | "external" | "mailto";
  copyValue?: string;
  shortcutKey?: string;
  tooltipDefault?: string;
}

export type SocialIcon =
  | "github"
  | "x"
  | "linkedin"
  | "instagram"
  | "discord"
  | "gmail"
  | "leetcode";

export type ProjectStatus = "building" | "new" | "shipped";

export type ProjectDeploymentStatus = "deployed" | "not-deployed";

export type ProjectCompletionStatus = "in-progress" | "completed" | "archived";

export type ProjectType =
  | "web-app"
  | "systems"
  | "ai-application"
  | "developer-tool"
  | "simulation"
  | "cli"
  | "library"
  | "other";

export type ProjectVisualTone = "light" | "dark";

export interface ProjectScreenshotVisual {
  kind: "screenshot";
  src: string;
  alt: string;
  caption?: string;
  tone?: ProjectVisualTone;
  isPlaceholder?: boolean;
}

export interface ProjectArchitectureVisual {
  kind: "architecture";
  src: string;
  alt: string;
  caption?: string;
  tone?: ProjectVisualTone;
  isPlaceholder?: boolean;
}

export type ProjectHeroVisual =
  | ProjectScreenshotVisual
  | ProjectArchitectureVisual;

export interface ProjectArchitectureDiagram {
  src: string;
  alt: string;
  caption?: string;
  tone?: ProjectVisualTone;
  isPlaceholder?: boolean;
}

export type ProjectCoreComponentCategory =
  | "Application Layer"
  | "Processing Layer"
  | "Data Layer"
  | "Integration Layer"
  | "Presentation Layer";

export interface ProjectCoreComponent {
  category: ProjectCoreComponentCategory;
  summary: string;
}

export interface ProjectArchitectureOverviewData {
  paragraphs: string[];
  coreComponents: ProjectCoreComponent[];
}

export interface ProjectTechStackGroup {
  category: string;
  items: string[];
}

export interface ProjectFeature {
  title: string;
  description?: string;
}

export interface ProjectProblemSolution {
  problem: string;
  solution: string;
}

export type ProjectLighthouseDevice = "mobile" | "desktop";

export type ProjectLighthouseScoreValue = number | "XX";

export interface ProjectLighthouseScores {
  performance: ProjectLighthouseScoreValue;
  accessibility: ProjectLighthouseScoreValue;
  bestPractices: ProjectLighthouseScoreValue;
  seo: ProjectLighthouseScoreValue;
}

export interface ProjectLighthouseAudit {
  scores: ProjectLighthouseScores;
  device: ProjectLighthouseDevice;
  auditedAt: string;
  lighthouseVersion?: string;
  reportUrl?: string;
  auditedUrl?: string;
  isPlaceholder?: boolean;
}

export interface ProjectLighthouseReport {
  mobile?: ProjectLighthouseAudit;
  desktop?: ProjectLighthouseAudit;
}

export interface ProjectChallenge {
  title: string;
  description: string;
  resolution?: string;
}

export interface ProjectTechnicalDecision {
  title: string;
  decision: string;
  rationale: string;
  tradeoff?: string;
}

export interface ProjectLinks {
  githubUrl?: string;
  liveUrl?: string;
}

export interface ProjectCaseStudyMetadata {
  category?: string;
  projectType?: ProjectType;
  createdYear?: number;
  lastUpdated?: string;
  deploymentStatus?: ProjectDeploymentStatus;
  completionStatus?: ProjectCompletionStatus;
}

export interface ProjectCaseStudy {
  metadata?: ProjectCaseStudyMetadata;
  heroVisual?: ProjectHeroVisual;
  architectureDiagram?: ProjectArchitectureDiagram;
  architectureExplanation?: string;
  architectureOverview?: ProjectArchitectureOverviewData;
  techStack?: string[];
  techStackGroups?: ProjectTechStackGroup[];
  features?: ProjectFeature[];
  problemSolution?: ProjectProblemSolution;
  lighthouse?: ProjectLighthouseReport;
  challenges?: ProjectChallenge[];
  decisions?: ProjectTechnicalDecision[];
  learnings?: string[];
  links?: ProjectLinks;
}

export interface Project {
  id: string;
  title: string;
  tagline: string;

  description: string;
  content?: string;
  image: string;
  imageAlt: string;
  imageTone: ProjectVisualTone;
  faviconTone?: ProjectVisualTone;
  liveUrl?: string;
  githubUrl?: string;
  npmPackage?: string;

  year: number;
  status: ProjectStatus;
  category: string;

  tags: readonly string[];
  order: number;
  enabled?: boolean;
  caseStudy?: ProjectCaseStudy;
}

export interface ExperienceItem {
  id: string;
  role: string;
  company: string;
  period: string;
  summary: string;
  highlights?: string[];
  order: number;
  enabled?: boolean;
}

export interface ListSectionConfig {
  title: string;
  items: string[];
}

export type WorkflowIcon = "scope" | "communication" | "handoff";

export interface WorkflowItem {
  label: string;
  description: string;
  icon?: WorkflowIcon;
}

export interface PricingAnchor {
  label: string;
  value: string;
  note: string;
}

export interface ContactConfig {
  title: string;
  description: string;
  pricing: PricingAnchor[];
  channels: SocialLink[];
}

export type LinkCardIcon = ComponentType<
  SVGProps<SVGSVGElement> & {
    size?: number | string;
    color?: string;
  }
>;

export interface CertificationsConfig {
  title: string;
  items: Certification[];
}

export interface Book {
  id: string;
  title: string;
  author: string;
  cover: { src: string; width: number; height: number; alt: string };
  /** Original book page and the exact source of the locally stored artwork. */
  sourceUrl: string;
  coverSourceUrl: string;
  spine: {
    src: string;
    height: number;
    width: number;
    sourceUrl?: string;
  };
  order: number;
  enabled?: boolean;
}

export interface Certification {
  id: string;
  url: string;
  title: string;
  domain: string;
  date?: string;
  icon?: LinkCardIcon;
}

export interface SiteNavigationItem {
  id: string;
  label: string;
  href: string;
  icon: "home";
  order: number;
}

export interface PortfolioConfig {
  meta: SiteMetaConfig;
  personal: PersonalInfo;
  sectionOrder: SectionId[];
  sectionFlags: Record<SectionId, boolean>;
  certifications: CertificationsConfig;
  banner: {
    imageSrc: string;
    imageAlt: string;
    openSourceUrl: string;
    openSourceTooltip: string;
    themeToggleLabel: string;
    themeShortcut: string;
    themeTooltip: string;
    switchAudioSrc: string;
  };
  about: AboutConfig;
  services: ListSectionConfig;
  workflow: {
    title: string;
    items: WorkflowItem[];
  };
  contact: ContactConfig;
}


