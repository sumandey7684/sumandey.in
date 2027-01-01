import {
  bannerClientConfig,
  footerClientConfig,
  personalClientConfig,
  siteUrl,
  trazoColophonConfig as trazoColophon,
} from "@/config/site-client";
import { socialsConfig } from "@/config/socials";
import type {
  AboutGreetings,
  AboutItem,
  FooterConfig,
  PortfolioConfig,
  TrazoColophonConfig,
} from "@/config/types";

export const aboutGreetings: AboutGreetings = {
  morning: "Good morning !",
  afternoon: "Good afternoon !",
  evening: "Good evening !",
};

export const aboutItems: AboutItem[] = [
  {
    id: "build",
    lead: "I'm Suman. I build SaaS products",
    illustration: "browser",
    body: "from the first rough idea to product flows, data models, and the moment real people use them.",
  },
  {
    id: "share",
    lead: "I share the decisions, mistakes, and lessons",
    illustration: "notebook",
    body: "along the way, because the process is often more useful than a polished launch announcement.",
  },
  {
    id: "learn",
    lead: "Right now, I'm shipping small, useful software",
    illustration: "plane",
    body: "and becoming a sharper product engineer with every release.",
  },
];

export const footerConfig: FooterConfig = footerClientConfig;

export const trazoColophonConfig: TrazoColophonConfig = trazoColophon;

export const siteConfig: PortfolioConfig = {
  meta: {
    url: siteUrl,
    title: "Suman Dey | Software Engineer & AI Engineer",
    titleTemplate: "%s | Suman Dey",
    shortTitle: "Suman Dey",
    description:
      "Explore Suman Dey's portfolio featuring software engineering projects, AI experiments, technical skills, and experience building real-world applications.",
    keywords: [
      "Suman Dey",
      "sumandey7684",
      "AI/ML Intern",
      "Full Stack Developer",
      "Next.js",
      "React",
      "TypeScript",
      "Python",
      "C++",
      "Tailwind CSS",
      "LLMs",
      "RAG",
      "LangChain",
      "LangGraph",
      "India",
      "Portfolio",
    ],
    authors: [{ name: "Suman Dey", url: siteUrl }],
    creator: "Suman Dey",
    publisher: "Suman Dey",
    classification: "Portfolio",
    category: "technology",
    locale: "en_US",
    ogImage: {
      url: "/opengraph-image?v=5",
      width: 1200,
      height: 630,
      alt: "Suman Dey portfolio graphic with pixel-style Suman Dey lettering, software engineer label, design.code:ship tagline, website, and social handle",
    },
    twitterCreator: "@sumxnnn",
    icon: "/favicon.svg?v=2",
    appleIcon: "/apple-touch-icon.png?v=2",
    googleVerification: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION ?? "",
    manifest: {
      name: "Suman Dey | Portfolio",
      short_name: "Suman Dey",
      description: "Suman Dey's software engineering portfolio and project case studies.",
      start_url: "/",
      display: "standalone",
      background_color: "#fafafa",
      theme_color: "#18181b",
      icons: [
        {
          src: "/favicon.ico?v=2",
          sizes: "48x48",
          type: "image/x-icon",
        },
        {
          src: "/android-chrome-192x192.png?v=2",
          sizes: "192x192",
          type: "image/png",
        },
        {
          src: "/android-chrome-512x512.png?v=2",
          sizes: "512x512",
          type: "image/png",
        },
      ],
    },
    robots: {
      rules: {
        userAgent: "*",
        allow: "/",
        disallow: ["/api/"],
      },
      sitemap: `${siteUrl}/sitemap.xml`,
    },
    sitemap: [
      { url: siteUrl, changeFrequency: "monthly", priority: 1 },
    ],
  },
  personal: personalClientConfig,
  sectionOrder: [
    "about",
    "socials",
    "experience",
    "projects",
    "education",
    "skills",
    "activity",
    "certifications",
    "bookshelf",
  ],
  sectionFlags: {
    socials: true,
    skills: true,
    about: true,
    projects: true,
    bookshelf: true,
    certifications: true,
    activity: true,
    experience: true,
    education: true,
    services: false,
    workflow: false,
    github: false,
    contact: false,
  },
  banner: bannerClientConfig,
  about: {
    title: "Hello there !",
    body: aboutItems.map(({ lead, body }) => `${lead} ${body}`).join(" "),
  },
  services: {
    title: "What I build best",
    items: [
      "Founder-led SaaS MVPs with auth, onboarding, payments, dashboards, and admin tools.",
      "Internal tools and back-office workflows that need clear roles, clean data models, and fast delivery.",
      "Next.js products that need one strong feature shipped or a messy flow rebuilt without overengineering.",
    ],
  },
  workflow: {
    title: "How I run a project",
    items: [
      {
        label: "Scope",
        description:
          "We agree on one core workflow, fixed deliverables, and what is explicitly out of scope.",
        icon: "scope",
      },
      {
        label: "Communication",
        description:
          "You get short async updates, working demos, and clear blockers instead of vague progress.",
        icon: "communication",
      },
      {
        label: "Handoff",
        description:
          "I ship clean code, deployment support, and next-step recommendations after the first release.",
        icon: "handoff",
      },
    ],
  },
  contact: {
    title: "Follow the build, not just the launch",
    description:
      "On X, I share product progress, technical decisions, failed ideas, and the lessons that only appear after shipping.",
    pricing: [
      {
        label: "Minimum engagement",
        value: "$700",
        note: "A good fit for smaller scoped builds, feature sprints, or setup work.",
      },
      {
        label: "Typical MVP range",
        value: "$2.5k-$5k",
        note: "Most founder MVP builds land here once scope, integrations, and handoff are clear.",
      },
      {
        label: "How pricing works",
        value: "Final quote depends on scope",
        note: "Complex workflows, billing, roles, and admin tooling push projects higher.",
      },
    ],
    channels: socialsConfig.filter((item) =>
      ["email", "x"].includes(item.id),
    ),
  },
  certifications: {
    title: "Certificates",
    items: [
      {
        id: "certificate-1",
        url: "https://www.coursera.org/account/accomplishments/verify/Z7340KJQ1DPB",
        title: "Python for Data Science, AI & Development",
        domain: "IBM",
        iconSrc: "/certification-logos/ibm.svg",
      },
      {
        id: "certificate-2",
        url: "https://www.coursera.org/account/accomplishments/verify/9WKB719IP5XK",
        title: "Google AI Essentials",
        domain: "Google",
        iconSrc: "/certification-logos/google.svg",
      },
      {
        id: "certificate-3",
        url: "https://www.coursera.org/account/accomplishments/verify/QXR6M340JQRV",
        title: "Generative AI Essentials: Overview and Impact",
        domain: "University of Michigan",
        iconSrc: "/certification-logos/university-of-michigan.svg",
      },
      {
        id: "certificate-4",
        url: "https://www.coursera.org/account/accomplishments/verify/M7535L9JRRIL",
        title: "Graphic Design",
        domain: "University of Colorado Boulder",
        iconSrc: "/certification-logos/university-of-colorado-boulder.svg",
      },
      {
        id: "certificate-5",
        url: "https://www.coursera.org/account/accomplishments/verify/M784SAEM0ALZ",
        title: "Introduction to Generative AI",
        domain: "Google Cloud Training Online",
        iconSrc: "/certification-logos/google-cloud.svg",
      },
      {
        id: "certificate-6",
        url: "https://academy.claude.com/verify/4cbda3a121061eb741a69fdc95822192",
        title: "Claude Academy: AI Fluency: Framework and foundations",
        domain: "Anthropic",
        iconSrc: "/certification-logos/anthropic.svg",
      },
    ],
  },
};
