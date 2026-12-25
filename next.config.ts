import type { NextConfig } from "next";

// <!-- next-upgrade: security; path="." -->
const isDev = process.env.NODE_ENV === "development";

const securityHeaders = [
  { key: "X-DNS-Prefetch-Control", value: "on" },
  {
    key: "Strict-Transport-Security",
    value: "max-age=63072000; includeSubDomains; preload",
  },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=()",
  },
  {
    key: "Content-Security-Policy",
    value: [
      "default-src 'self'",
      `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""} https://va.vercel-scripts.com https://bestportfolio.in`,
      "style-src 'self' 'unsafe-inline'",
      "img-src 'self' data: blob: https://flagcdn.com https://assets.leetcode.com https://leetcode.com https://bestportfolio.in https://akoder.xyz",
      "font-src 'self' data:",
      "connect-src 'self' https://api.github.com https://va.vercel-scripts.com https://vitals.vercel-insights.com https://bestportfolio.in",
      "frame-ancestors 'self'",
      "base-uri 'self'",
      "form-action 'self'",
    ].join("; "),
  },
];

const nextConfig: NextConfig = {
  outputFileTracingIncludes: {
    "/**": ["./lib/fonts/**/*"],
    "/opengraph-image": ["./public/images/og/new.png"],
  },
  images: {
    formats: ["image/avif", "image/webp"],
    remotePatterns: [
      { hostname: "assets.leetcode.com" },
      { hostname: "leetcode.com" },
      { hostname: "subhasishrath.in" },
      { hostname: "shreyakumar.vercel.app" },
      { hostname: "akoder.xyz" },
    ],
  },
  experimental: {
    agentUpgrade: "security",
    optimizePackageImports: [
      "lucide-react",
      "react-icons",
      "date-fns",
      "motion",
      "radix-ui",
      "@base-ui/react",
      "trazo-stickers",
      "scribbles-icons",
    ],
  },
  async redirects() {
    return [
      { source: "/sponsor", destination: "/", permanent: true },
      { source: "/sponsor/:path*", destination: "/", permanent: true },
      { source: "/sponsors", destination: "/", permanent: true },
      { source: "/sponsors/:path*", destination: "/", permanent: true },
      { source: "/testimonials", destination: "/", permanent: true },
      { source: "/testimonials/:path*", destination: "/", permanent: true },
      { source: "/testimonial", destination: "/", permanent: true },
      { source: "/testimonial/:path*", destination: "/", permanent: true },
    ];
  },
  async headers() {
    const staticAssetCache = [
      {
        key: "Cache-Control",
        value: "public, max-age=604800, stale-while-revalidate=2592000",
      },
    ];
    return [
      {
        source: "/:path*",
        headers: securityHeaders,
      },
      {
        source: "/icons/:path*",
        headers: staticAssetCache,
      },
      {
        source: "/images/:path*",
        headers: staticAssetCache,
      },
    ];
  },
};

export default nextConfig;
