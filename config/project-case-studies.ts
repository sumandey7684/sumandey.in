import type { ProjectId } from "@/config/projects";
import type {
  Project,
  ProjectCaseStudy,
  ProjectChallenge,
  ProjectLighthouseReport,
  ProjectLinks,
  ProjectTechnicalDecision,
} from "@/config/types";

export type ProjectCaseStudyId = ProjectId;

export type ProjectCaseStudiesMap = Record<
  ProjectCaseStudyId,
  ProjectCaseStudy
>;

function createPlaceholderLighthouseReport(): ProjectLighthouseReport {
  return {
    mobile: {
      device: "mobile",
      scores: {
        performance: "XX",
        accessibility: "XX",
        bestPractices: "XX",
        seo: "XX",
      },
      auditedAt: "TBD",
      lighthouseVersion: "TBD",
      isPlaceholder: true,
    },
    desktop: {
      device: "desktop",
      scores: {
        performance: "XX",
        accessibility: "XX",
        bestPractices: "XX",
        seo: "XX",
      },
      auditedAt: "TBD",
      lighthouseVersion: "TBD",
      isPlaceholder: true,
    },
  };
}

function createPlaceholderChallenges(): ProjectChallenge[] {
  return [
    {
      title: "Technical challenge to be added",
      description:
        "Document a concrete engineering challenge encountered during development and how it was addressed.",
    },
  ];
}

function createPlaceholderDecisions(): ProjectTechnicalDecision[] {
  return [
    {
      title: "Technical decision to be added",
      decision: "Document a key architectural or implementation choice.",
      rationale: "Explain why this approach was chosen over alternatives.",
    },
  ];
}

function createPlaceholderLearnings(): string[] {
  return ["Key engineering takeaway to be added."];
}

/**
 * Case study configuration keyed by project ID from `config/projects.ts`.
 * Verified dates use ISO `YYYY-MM-DD`; unavailable audit dates/versions use `"TBD"`.
 * Placeholder Lighthouse scores use literal `"XX"` and are never treated as real metrics.
 */
export const projectCaseStudiesConfig: ProjectCaseStudiesMap = {
  astradb: {
    metadata: {
      category: "Vector database and AI retrieval",
      projectType: "systems",
      createdYear: 2026,
      lastUpdated: "2026-05-23",
      deploymentStatus: "not-deployed",
    },
    heroVisual: {
      kind: "architecture",
      src: "/images/projects/astradb/architecture.png",
      alt: "AstraDB verified system architecture diagram",
      caption:
        "Single-binary C++17 vector engine (main.cpp + httplib.h), browser UI, and local Ollama RAG runtime.",
    },
    architectureExplanation:
      "AstraDB runs as a single C++17 process (main.cpp with cpp-httplib) exposing REST endpoints for vector insertion, search, benchmarking, and document RAG. It maintains in-memory HNSW, KD-Tree, and brute-force indices alongside PCA projections, serves a local index.html UI, and calls a local Ollama runtime for nomic-embed-text embeddings and llama3.2 generation.",
    techStack: ["C++17", "cpp-httplib", "Ollama", "HTML"],
    features: [
      {
        title: "Multiple ANN indexing engines",
        description:
          "Implements HNSW multilayer graph indexing, KD-Tree spatial partitioning, and exact brute-force search from scratch in C++17.",
      },
      {
        title: "Local RAG pipeline and REST API",
        description:
          "Integrates Ollama embeddings and generation behind an HTTP REST server built with cpp-httplib.",
      },
      {
        title: "PCA vector visualization",
        description:
          "Includes PCA dimensionality reduction and a web UI for inspecting high-dimensional vector spaces.",
      },
    ],
    problemSolution: {
      problem:
        "Modern AI retrieval stacks often hide how embedding indexing, approximate nearest-neighbor traversal, and RAG orchestration work under the hood.",
      solution:
        "Built a standalone C++17 vector search engine from scratch with HNSW, KD-Tree, brute-force ANN, a local Ollama RAG pipeline, and PCA visualization.",
    },
    lighthouse: createPlaceholderLighthouseReport(),
    challenges: createPlaceholderChallenges(),
    decisions: [
      {
        title: "From-scratch C++17 indexing",
        decision:
          "Implemented HNSW, KD-Tree, and brute-force vector search directly in C++17 without wrapping third-party vector database libraries.",
        rationale:
          "Keeps full control over memory layout, distance metrics, and retrieval internals.",
      },
    ],
    learnings: createPlaceholderLearnings(),
  },
  meshpay: {
    metadata: {
      category: "Distributed systems and payments",
      projectType: "simulation",
      createdYear: 2026,
      lastUpdated: "2026-12-08",
      deploymentStatus: "not-deployed",
    },
    heroVisual: {
      kind: "architecture",
      src: "/images/projects/meshpay/architecture.png",
      alt: "MeshPay verified system architecture diagram",
      caption:
        "Single-JVM Spring Boot 3.3.5 payment mesh with hybrid RSA-OAEP and AES-256-GCM relay and H2 settlement.",
    },
    architectureExplanation:
      "MeshPay is a single-JVM Spring Boot 3.3.5 application with a Thymeleaf dashboard and REST controllers. Payments are encrypted via HybridCryptoService (RSA-OAEP + AES-256-GCM), relayed across VirtualDevice instances in MeshSimulatorService, ingested by BridgeIngestionService, deduplicated by SHA-256(ciphertext) in IdempotencyService, and settled atomically into in-memory H2 repositories.",
    techStack: ["Java 17", "Spring Boot", "H2 Database", "HTML", "JUnit"],
    features: [
      {
        title: "Hybrid encryption before relay",
        description:
          "Encrypts payment payloads with RSA-OAEP and AES-256-GCM so relay nodes only see packetId, ttl, and createdAt.",
      },
      {
        title: "Single settlement per ciphertext",
        description:
          "IdempotencyService claims SHA-256(ciphertext) with ConcurrentHashMap.putIfAbsent so duplicate deliveries return DUPLICATE_DROPPED before decryption.",
      },
      {
        title: "Tamper rejection",
        description:
          "Modified ciphertexts fail AES-GCM authentication tag verification and are rejected as INVALID.",
      },
    ],
    problemSolution: {
      problem:
        "Offline payment relays risk exposing transaction details to intermediary devices, double-settling replayed packets, or accepting tampered payloads.",
      solution:
        "Simulated an offline payment mesh in Spring Boot with hybrid RSA-OAEP and AES-256-GCM encryption, ciphertext-hash idempotency, and deferred bridge settlement.",
    },
    lighthouse: createPlaceholderLighthouseReport(),
    challenges: createPlaceholderChallenges(),
    decisions: [
      {
        title: "Single-JVM simulation scope",
        decision:
          "Used an in-process ConcurrentHashMap for idempotency and an in-memory H2 database rather than distributed locks or live payment rails.",
        rationale:
          "Keeps the demo self-contained and reproducible locally while still verifying concurrent delivery via IdempotencyConcurrencyTest.",
      },
    ],
    learnings: createPlaceholderLearnings(),
  },
  deeptrace: {
    metadata: {
      category: "Network analysis and security",
      projectType: "systems",
      createdYear: 2026,
      lastUpdated: "2026-10-15",
      deploymentStatus: "not-deployed",
      completionStatus: "in-progress",
    },
    heroVisual: {
      kind: "architecture",
      src: "/images/projects/deeptrace/architecture.png",
      alt: "DeepTrace verified system architecture diagram",
      caption:
        "Implemented C++17 DPI Engine v2.0 and FastAPI runner alongside the unintegrated Phase 3 React dashboard shell.",
    },
    architectureExplanation:
      "DeepTrace separates packet inspection from API orchestration: a FastAPI backend (/analyses, /rules, /health) invokes the stdlib-only C++17 DPI Engine v2.0 (dpi_mt.cpp) as a subprocess to parse PCAP files, shard 5-tuple flows across FastPath workers, extract TLS SNI and HTTP Host headers, apply blocking rules, and emit filtered PCAP and text reports. The React 18 Vite dashboard is currently a Phase 3 fixture-only shell not yet wired to the API.",
    techStack: [
      "C++17",
      "CMake",
      "Python",
      "FastAPI",
      "Uvicorn",
      "Pydantic",
      "HTTPX",
      "pytest",
      "React 18",
      "TypeScript",
      "Vite",
      "Tailwind CSS",
    ],
    features: [
      {
        title: "Multi-threaded C++17 DPI engine",
        description:
          "Classifies offline IPv4 TCP and UDP 5-tuple flows from PCAP files using TLS Client Hello SNI and HTTP Host headers.",
      },
      {
        title: "Rule-based filtering and reporting",
        description:
          "Applies blocking rules during inspection and outputs both a filtered PCAP file and a text report.",
      },
      {
        title: "FastAPI runner and dashboard shell",
        description:
          "Exposes an HTTP API via FastAPI to launch the C++ engine, paired with a Phase 3 React visual shell using fixture data.",
      },
    ],
    problemSolution: {
      problem:
        "Classifying application traffic in offline packet captures without decrypting TLS requires parsing raw network headers and unencrypted handshake metadata.",
      solution:
        "Built DPI Engine v2.0 in C++17 to parse Ethernet, IPv4, TCP/UDP, TLS SNI, and HTTP Host headers, wrapped by a FastAPI backend.",
    },
    lighthouse: createPlaceholderLighthouseReport(),
    challenges: createPlaceholderChallenges(),
    decisions: [
      {
        title: "Zero third-party PCAP libraries",
        decision:
          "Implemented offline PCAP parsing and packet inspection using only the C++17 standard library.",
        rationale:
          "Eliminates native libpcap build dependencies while keeping full visibility into header parsing.",
      },
      {
        title: "SNI and Host classification without TLS decryption",
        decision:
          "Identified applications from plaintext TLS Client Hello SNI and HTTP Host headers instead of attempting TLS interception.",
        rationale:
          "Enables passive offline PCAP classification without needing private keys.",
      },
    ],
    learnings: createPlaceholderLearnings(),
  },
  "podcast-buddy": {
    metadata: {
      category: "AI media and audio",
      projectType: "ai-application",
      createdYear: 2026,
      lastUpdated: "2026-06-23",
      deploymentStatus: "not-deployed",
    },
    heroVisual: {
      kind: "architecture",
      src: "/images/projects/podcast-buddy/architecture.png",
      alt: "Podcast Buddy verified system architecture diagram",
      caption:
        "Next.js frontend, FastAPI orchestration services, GNews, Gemini SDK, Edge TTS, and FFmpeg MP3 assembly.",
    },
    architectureExplanation:
      "Podcast Buddy pairs a Next.js frontend (TopicInput, NewsSources, SummaryPanel, AudioPlayer, TranscriptViewer) with a FastAPI backend. Requests flow through dedicated news, Gemini, script, TTS, and audio services that fetch articles from GNews, summarize and script two-host dialogue, synthesize voices via edge-tts, and merge clips with FFmpeg into downloadable MP3 episodes.",
    techStack: ["Python", "TypeScript", "GNews API", "Edge TTS", "FFmpeg", "CSS"],
    features: [
      {
        title: "Topic-based news aggregation",
        description:
          "Fetches current articles via the GNews API and presents editorial source cards alongside structured summaries.",
      },
      {
        title: "Two-host dialogue and audio synthesis",
        description:
          "Generates a conversational two-host script, synthesizes speech with Edge TTS, and merges tracks into an MP3 with FFmpeg.",
      },
      {
        title: "Interactive browser playback",
        description:
          "Delivers playable and downloadable MP3 episodes paired with an interactive transcript viewer.",
      },
    ],
    problemSolution: {
      problem:
        "Keeping up with breaking news across multiple articles takes time and requires active reading.",
      solution:
        "Automated news fetching, summarization, two-host dialogue scripting, and Edge TTS plus FFmpeg audio assembly into on-demand browser podcasts.",
    },
    lighthouse: createPlaceholderLighthouseReport(),
    challenges: createPlaceholderChallenges(),
    decisions: createPlaceholderDecisions(),
    learnings: createPlaceholderLearnings(),
  },
  railgaadi: {
    metadata: {
      category: "Real-time transit and geospatial",
      projectType: "web-app",
      createdYear: 2026,
      lastUpdated: "2026-08-16",
      deploymentStatus: "deployed",
    },
    heroVisual: {
      kind: "screenshot",
      src: "/images/projects/railgaadi/home.jpg",
      alt: "RailGaadi homepage screenshot",
      caption: "RailGaadi homepage and train search interface.",
    },
    architectureDiagram: {
      src: "/images/projects/railgaadi/architecture.png",
      alt: "RailGaadi verified system architecture diagram",
      caption:
        "Next.js 14 App Router, server API routes, optional Upstash Redis provenance cache, and external telemetry providers.",
    },
    architectureExplanation:
      "RailGaadi uses Next.js 14 App Router pages with React Query, Zustand, MapLibre GL, and Turf.js backed by dedicated API routes (/api/search, /api/train/[id], /api/weather, /api/terrain, /api/analytics/[id], and Web Push notifications). Optional Upstash Redis coordinates caching, rate limits, and daily RailRadar budgets so every response carries explicit dataSource provenance alongside MapTiler/CARTO, OpenWeather, OpenTopography, and OSM layers.",
    techStack: [
      "Next.js 14",
      "TypeScript",
      "MapLibre GL",
      "MapTiler",
      "RailRadar API",
      "OpenWeather",
      "OpenTopography",
      "Overpass / OSM",
      "Upstash Redis",
    ],
    features: [
      {
        title: "Catalogue-first train search",
        description:
          "Searches a bundled local train catalogue first and falls back to live RailRadar lookups only on misses to conserve API quota.",
      },
      {
        title: "Live journey map and halt timeline",
        description:
          "Displays status, delay, ETA, MapLibre map, and per-halt time provenance (SCH, ACT, EXP) plus position provenance.",
      },
      {
        title: "Explicit data-source provenance",
        description:
          "Tags API responses as live, cached, fallback, or unavailable alongside route weather, elevation, and OSM terrain layers.",
      },
    ],
    problemSolution: {
      problem:
        "Live rail APIs are quota-budgeted and prone to timeouts, which can cause UIs to silently mix stale, estimated, and live data.",
      solution:
        "Built a Next.js 14 tracking platform with local catalogue search, optional Upstash Redis budget caching, and explicit dataSource badging on every payload.",
    },
    lighthouse: createPlaceholderLighthouseReport(),
    challenges: createPlaceholderChallenges(),
    decisions: [
      {
        title: "Explicit data-source provenance model",
        decision:
          "Attached a dataSource status (live, cached, fallback, unavailable) to every successful API response.",
        rationale:
          "Ensures users can always distinguish live provider measurements from cached or estimated fallback values.",
      },
      {
        title: "Quota budgeting and map fallback",
        decision:
          "Used a bundled local catalogue with optional Upstash Redis shared caching for RailRadar, and a CARTO raster fallback for MapTiler.",
        rationale:
          "Keeps the tracking experience resilient under daily API limits and provider timeouts.",
      },
    ],
    learnings: createPlaceholderLearnings(),
  },
  pdfly: {
    metadata: {
      category: "Browser utility",
      projectType: "developer-tool",
      lastUpdated: "2026-02-10",
    },
    architectureDiagram: {
      src: "/images/projects/pdfly/architecture.png",
      alt: "PDFly verified client-side architecture diagram",
      caption:
        "Browser-only Next.js 16 static export executing all PDF transformations locally via pdf-lib, pdfjs-dist, jsPDF, and pdf-encrypt-lite.",
    },
    architectureExplanation:
      "PDFly is built as a statically exported Next.js 16 application with 11 tool routes under app/tools/ and zero backend API routes. Files selected in FileUploader stay in browser memory and are processed in lib/pdf-operations.ts using pdf-lib, pdfjs-dist, react-pdf, jsPDF, html2canvas, and @pdfsmaller/pdf-encrypt-lite before exporting directly as local Blob downloads.",
    techStack: ["Next.js 16", "React 19", "TypeScript 5", "Tailwind CSS 4"],
    features: [
      {
        title: "10 client-side PDF tools",
        description:
          "Supports merge, split, compress, rotate, PDF to images, images to PDF, page organization, watermarking, encryption, and decryption.",
      },
      {
        title: "Zero-upload local processing",
        description:
          "Runs all PDF transformations directly in the browser so documents never leave the user's device.",
      },
      {
        title: "Static export delivery",
        description:
          "Builds to a static bundle with no backend servers, registration, limits, or watermarks.",
      },
    ],
    problemSolution: {
      problem:
        "Online PDF utilities typically require uploading sensitive documents to third-party servers and introduce transfer delays.",
      solution:
        "Built a statically exported Next.js toolkit that executes all 10 PDF operations locally in the browser.",
    },
    lighthouse: createPlaceholderLighthouseReport(),
    challenges: createPlaceholderChallenges(),
    decisions: [
      {
        title: "Client-only static export",
        decision:
          "Packaged PDFly as a static Next.js export with all processing executed in the browser.",
        rationale:
          "Guarantees document privacy and removes server upload latency and hosting overhead.",
      },
    ],
    learnings: createPlaceholderLearnings(),
  },
  "readme-hub": {
    metadata: {
      category: "Developer productivity",
      projectType: "developer-tool",
      lastUpdated: "2026-05-14",
    },
    architectureDiagram: {
      src: "/images/projects/readme-hub/architecture.png",
      alt: "ReadmeHub verified client-side architecture diagram",
      caption:
        "Client-only React + Vite SPA with localStorage draft store, 15 theme templates, live preview, and Markdown export.",
    },
    architectureExplanation:
      "ReadmeHub is a client-only React, TypeScript, and Vite application with no backend or telemetry. Guided form inputs, template selection, and editor panels update a central client store (src/lib/store.ts) persisted in browser localStorage, which feeds 15 theme layouts in src/lib/templates.ts to render live previews and exportable README.md output.",
    techStack: ["React", "TypeScript", "Vite", "Tailwind CSS"],
    features: [
      {
        title: "15 distinct README themes",
        description:
          "Provides 15 structurally different templates for generating polished Markdown documentation.",
      },
      {
        title: "Project and profile README support",
        description:
          "Generates both repository READMEs and GitHub profile READMEs from one guided form.",
      },
      {
        title: "Local-first editing and export",
        description:
          "Runs entirely client-side with local draft saving and instant Markdown export without sign-up or telemetry.",
      },
    ],
    problemSolution: {
      problem:
        "Writing consistent, well-structured GitHub READMEs from scratch is repetitive, while hosted generators often require accounts.",
      solution:
        "Created a client-side React and Vite README generator with 15 themes, guided forms, and local draft persistence.",
    },
    lighthouse: createPlaceholderLighthouseReport(),
    challenges: createPlaceholderChallenges(),
    decisions: createPlaceholderDecisions(),
    learnings: createPlaceholderLearnings(),
  },
  chatwrapped: {
    metadata: {
      category: "Client-side analytics",
      projectType: "web-app",
      createdYear: 2025,
      lastUpdated: "2025-12-25",
    },
    architectureDiagram: {
      src: "/images/projects/chatwrapped/architecture.png",
      alt: "ChatWrapped verified client-side architecture diagram",
      caption:
        "Browser-only React + Vite analytics pipeline parsing WhatsApp .txt and .zip exports locally with JSZip, Recharts, and html2canvas.",
    },
    architectureExplanation:
      "ChatWrapped runs entirely in the browser as a React 18 and Vite SPA. Exported WhatsApp .txt or .zip files are extracted locally with JSZip, parsed in utils/parser.ts via custom regex rules, aggregated into in-memory chat metrics, and rendered across Dashboard, StoryView, ComparisonView, WordSearch, and Recharts visualizations with optional html2canvas card capture.",
    techStack: ["React", "Next.js", "TypeScript", "Tailwind CSS", "Framer Motion"],
    features: [
      {
        title: "Local WhatsApp export parsing",
        description:
          "Parses exported WhatsApp .txt and .zip files directly in the browser using a custom regex parser.",
      },
      {
        title: "Activity leaderboards and trends",
        description:
          "Visualizes top contacts, peak messaging hours, and conversation trends over time.",
      },
      {
        title: "Response-time and ghost stats",
        description:
          "Highlights reply patterns and chat lulls in a story-style recap.",
      },
    ],
    problemSolution: {
      problem:
        "Analyzing personal chat history with cloud tools requires uploading private conversations to external servers.",
      solution:
        "Built a browser-based WhatsApp chat analyzer that parses exported logs locally and renders visual recap stories.",
    },
    lighthouse: createPlaceholderLighthouseReport(),
    challenges: createPlaceholderChallenges(),
    decisions: [
      {
        title: "In-browser regex parsing",
        decision:
          "Parsed WhatsApp .txt exports client-side with a custom JavaScript regex parser instead of sending files to a backend.",
        rationale:
          "Preserves user privacy by ensuring chat logs never leave the device.",
      },
    ],
    learnings: createPlaceholderLearnings(),
  },
  tale: {
    metadata: {
      category: "Mental wellness and UX",
      projectType: "web-app",
      lastUpdated: "2026-04-02",
    },
    architectureDiagram: {
      src: "/images/projects/tale/architecture.png",
      alt: "Tale verified static prerendered architecture diagram",
      caption:
        "React 19 + Vite 7 + Tailwind 4 + Framer Motion landing application with build-time prerendering and responsive AVIF/WebP assets.",
    },
    architectureExplanation:
      "Tale is a static React 19, TypeScript, Vite 7, and Tailwind CSS 4 landing application with zero backend server. Its build pipeline compiles the component sections (Hero, Journey, Features, Continuity, Dashboard, WebExperience, Trust, Footer) with Framer Motion 12, prerenders static HTML via scripts/prerender.tsx, and serves responsive AVIF/WebP imagery and local fonts.",
    techStack: ["React", "TypeScript", "Vite", "CSS"],
    problemSolution: {
      problem: "Problem statement to be added.",
      solution: "Solution overview to be added.",
    },
    lighthouse: createPlaceholderLighthouseReport(),
    challenges: createPlaceholderChallenges(),
    decisions: createPlaceholderDecisions(),
    learnings: createPlaceholderLearnings(),
  },
};

export function getProjectCaseStudy(
  projectId: Project["id"]
): ProjectCaseStudy | undefined {
  return projectCaseStudiesConfig[projectId as ProjectCaseStudyId];
}

export function resolveProjectLinks(
  project: Pick<Project, "githubUrl" | "liveUrl">,
  caseStudy?: ProjectCaseStudy
): ProjectLinks {
  return {
    githubUrl: caseStudy?.links?.githubUrl ?? project.githubUrl,
    liveUrl: caseStudy?.links?.liveUrl ?? project.liveUrl,
  };
}
