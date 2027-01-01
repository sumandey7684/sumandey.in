import { BottomNav } from "@/components/landing/bottom-nav";
import { BackToTop } from "@/components/shared/back-to-top";
import { FrameGutters } from "@/components/shared/frame-gutters";
import { SiteHeader } from "@/components/shared/site-header";
import { SeasonalCanvas } from "@/components/shared/seasonal-canvas";
import { ThemeProvider } from "@/components/shared/theme-provider";
import { TooltipProvider } from "@/components/ui/tooltip";
import { experience } from "@/config/experience";
import { heroConfig } from "@/config/hero";
import { siteConfig } from "@/config/site";
import { skillsConfig } from "@/config/skills";
import { socialsConfig } from "@/config/socials";
import { cn } from "@/lib/utils";

import { MotionProvider } from "@/components/shared/motion-provider";
import { Metadata, Viewport } from "next";
import Script from "next/script";

import {
  DM_Sans,
  Geist_Mono,
  IBM_Plex_Mono,
  IBM_Plex_Sans,
  Instrument_Serif,
} from "next/font/google";
import "./globals.css";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#141414" },
  ],
};

const DmSans = DM_Sans({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
});

const instrumentSerif = Instrument_Serif({
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
  variable: "--font-instrument-serif",
  display: "swap",
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  display: "swap",
});

const ibmPlexSans = IBM_Plex_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-ibm-plex-sans",
  display: "swap",
});

const ibmPlexMono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-ibm-plex-mono",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(siteConfig.meta.url),
  title: {
    default: siteConfig.meta.title,
    template: siteConfig.meta.titleTemplate,
  },
  description: siteConfig.meta.description,
  keywords: siteConfig.meta.keywords,
  authors: siteConfig.meta.authors,
  creator: siteConfig.meta.creator,
  publisher: siteConfig.meta.publisher,
  classification: siteConfig.meta.classification,
  category: siteConfig.meta.category,
  alternates: {
    canonical: siteConfig.meta.url,
  },
  openGraph: {
    type: "website",
    locale: siteConfig.meta.locale,
    url: siteConfig.meta.url,
    title: siteConfig.meta.title,
    description: siteConfig.meta.description,
    siteName: siteConfig.meta.shortTitle,
    images: [siteConfig.meta.ogImage.url],
  },
  twitter: {
    card: "summary_large_image",
    title: siteConfig.meta.title,
    description: siteConfig.meta.description,
    creator: siteConfig.meta.twitterCreator,
    images: [siteConfig.meta.ogImage.url],
  },
  icons: {
    icon: [
      { url: siteConfig.meta.icon, type: "image/svg+xml" },
      { url: "/favicon.ico?v=2", sizes: "any" },
    ],
    shortcut: "/favicon.ico?v=2",
    apple: siteConfig.meta.appleIcon,
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  verification: {
    google: siteConfig.meta.googleVerification || undefined,
  },
};

const primaryExperience = experience[0];

const knowsAbout = [...skillsConfig]
  .filter((skill) => skill.enabled !== false && skill.category !== "all")
  .sort((a, b) => a.order - b.order)
  .map((skill) => skill.name);

const sameAs = socialsConfig.flatMap((profile) =>
  profile.enabled !== false && profile.action === "external" && profile.href
    ? [profile.href]
    : [],
);

const themeInitScript = `
(function () {
  var root = document.documentElement;
  var theme = "system";

  try {
    theme = localStorage.getItem("theme") || theme;
  } catch (_) {}

  if (theme === "system") {
    theme = window.matchMedia("(prefers-color-scheme: dark)").matches
      ? "dark"
      : "light";
  }

  root.classList.remove("light", "dark");
  root.classList.add(theme);
  root.style.colorScheme = theme === "light" || theme === "dark" ? theme : "";
})();
`;

const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebSite",
      "@id": `${siteConfig.meta.url}/#website`,
      url: siteConfig.meta.url,
      name: siteConfig.meta.title,
      description: siteConfig.meta.description,
      inLanguage: "en-US",
      author: {
        "@id": `${siteConfig.meta.url}/#person`,
      },
      publisher: {
        "@id": `${siteConfig.meta.url}/#person`,
      },
    },
    {
      "@type": "Person",
      "@id": `${siteConfig.meta.url}/#person`,
      name: siteConfig.personal.fullName,
      url: siteConfig.meta.url,
      ...(primaryExperience
        ? {
            jobTitle: primaryExperience.role,
            worksFor: {
              "@type": "Organization",
              name: primaryExperience.company,
              url: primaryExperience.companyUrl,
            },
          }
        : {}),
      description: heroConfig.description,
      knowsAbout,
      sameAs,
      image: `${siteConfig.meta.url}${siteConfig.personal.avatar.src}`,
    },
  ],
};

export default function RootLayout({
  children,
  modal,
}: Readonly<{
  children: React.ReactNode;
  modal?: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      data-motion-mode={process.env.NODE_ENV === "development" ? "development" : "production"}
      className={cn(
        "bg-background font-sans",
        DmSans.variable,
        instrumentSerif.variable,
        ibmPlexSans.variable,
        ibmPlexMono.variable,
      )}
      suppressHydrationWarning
    >
      <head>
        <script
          id="theme-init"
          dangerouslySetInnerHTML={{ __html: themeInitScript }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      </head>
      <body
        className={`${geistMono.variable} antialiased`}
      >

        <noscript>
          <style>{`.no-js-visible { opacity: 1 !important; transform: none !important; filter: none !important; stroke-dashoffset: 0 !important; stroke-dasharray: none !important; }`}</style>
        </noscript>
        <MotionProvider>
          <ThemeProvider>
            <TooltipProvider>
            <a href="#main-content" className="skip-to-content">
              Skip to main content
            </a>
            <div data-site-chrome="" className="contents">
              <SeasonalCanvas />
              <SiteHeader />
              <FrameGutters />
            </div>
            <div data-site-frame="" className="relative mx-auto w-full max-w-[var(--frame-max-w)]">
              <div data-site-surface="" className="relative w-full border-x bg-muted/20">
                {children}
              </div>
              <div data-site-chrome="" className="contents">
                <BottomNav />
                <BackToTop />
              </div>
            </div>
            {modal}
            </TooltipProvider>
          </ThemeProvider>
        </MotionProvider>
        <Script
          async
          src="https://bestportfolio.in/badge.js"
          data-portfolio="suman-dey"
        />
      </body>
    </html>
  );
}
