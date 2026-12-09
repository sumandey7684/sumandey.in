import type { ProjectId } from "@/config/projects";
import type {
  Project,
  ProjectCaseStudy,
  ProjectLinks,
} from "@/config/types";

export type ProjectCaseStudyId = ProjectId;

export type ProjectCaseStudiesMap = Record<
  ProjectCaseStudyId,
  ProjectCaseStudy
>;

/**
 * Case study configuration keyed by project ID from `config/projects.ts`.
 * `createdYear` mirrors each project's configured `year` in `config/projects.ts`.
 * Verified `lastUpdated` dates use ISO `YYYY-MM-DD`.
 * `deploymentStatus` and `completionStatus` are tracked independently.
 */
export const projectCaseStudiesConfig: ProjectCaseStudiesMap = {
  astradb: {
    metadata: {
      category: "Vector database and AI retrieval",
      projectType: "systems",
      createdYear: 2026,
      lastUpdated: "2026-05-23",
      deploymentStatus: "not-deployed",
      completionStatus: "completed",
    },
    heroVisual: {
      kind: "architecture",
      src: "/images/projects/astradb/architecture.png",
      alt: "AstraDB verified system architecture diagram",
      caption:
        "Single-binary C++17 vector engine (main.cpp + httplib.h), browser UI, and local Ollama RAG runtime.",
    },
    architectureOverview: {
      paragraphs: [
        "AstraDB is a C++17 vector search engine built around a single-binary local execution model. Its core system combines main.cpp and the header-only cpp-httplib server to expose REST endpoints for vector ingestion, nearest-neighbor search, benchmarking, and document retrieval.",
        "The system supports approximate and exact similarity queries through custom HNSW multilayer graph, KD-Tree, and brute-force indexing engines backed by in-memory vector storage and PCA projection. Incoming requests route through the embedded HTTP server directly to the selected index and evaluation harness.",
        "For local retrieval-augmented generation, it integrates with an external Ollama runtime over HTTP, using nomic-embed-text for text embeddings and llama3.2 for grounded response generation.",
      ],
      coreComponents: [
        {
          category: "Application Layer",
          summary:
            "Single-process C++17 REST server in main.cpp powered by httplib.h, handling vector, benchmark, and document API routes.",
        },
        {
          category: "Processing Layer",
          summary:
            "Internal HNSW, KD-Tree, and brute-force ANN search algorithms, cosine/Euclidean distance metrics, PCA dimensionality reduction, and the local RAG prompt pipeline.",
        },
        {
          category: "Data Layer",
          summary:
            "In-memory storage holding float vectors, indexed graph and tree structures, document chunks, and projection coordinates.",
        },
        {
          category: "Integration Layer",
          summary:
            "External local Ollama HTTP runtime supplying nomic-embed-text embeddings and llama3.2 text generation.",
        },
        {
          category: "Presentation Layer",
          summary:
            "Bundled index.html browser interface for running searches, benchmarks, RAG queries, and interactive 2D/3D vector inspection.",
        },
      ],
    },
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
    challenges: [
      {
        title: "Implementing comparable ANN indices in one C++17 binary",
        description:
          "Supporting HNSW graph traversal, KD-Tree spatial partitioning, and exact brute-force baselines inside a single self-contained process without third-party vector libraries.",
        resolution:
          "Unified vector storage and cosine/Euclidean distance metrics in main.cpp behind shared REST endpoints and an integrated latency/recall benchmark harness.",
      },
    ],
    decisions: [
      {
        title: "From-scratch C++17 indexing",
        decision:
          "Implemented HNSW, KD-Tree, and brute-force vector search directly in C++17 without wrapping third-party vector database libraries.",
        rationale:
          "Keeps full control over memory layout, distance metrics, and retrieval internals.",
      },
      {
        title: "Header-only HTTP server and local Ollama runtime",
        decision:
          "Used single-header cpp-httplib alongside local Ollama models (nomic-embed-text and llama3.2) instead of external hosted APIs.",
        rationale:
          "Keeps compilation and execution self-contained on a single machine with no external API keys.",
      },
    ],
    learnings: [
      "Implementing HNSW, KD-Tree, and brute-force search over the same in-memory vector store makes latency-versus-recall tradeoffs concrete across dataset sizes and dimensions.",
      "Keeping HTTP routing, indexing, and benchmarking in a single C++17 binary with cpp-httplib simplifies profiling and avoids serialization overhead between the API layer and search structures.",
      "Decoupling embedding generation and text generation behind a local Ollama HTTP runtime allows swapping models without recompiling the vector engine.",
    ],
  },
  meshpay: {
    metadata: {
      category: "Distributed systems and payments",
      projectType: "simulation",
      createdYear: 2026,
      lastUpdated: "2026-12-08",
      deploymentStatus: "not-deployed",
      completionStatus: "completed",
    },
    heroVisual: {
      kind: "architecture",
      src: "/images/projects/meshpay/architecture.png",
      alt: "MeshPay verified system architecture diagram",
      caption:
        "Single-JVM Spring Boot 3.3.5 payment mesh with hybrid RSA-OAEP and AES-256-GCM relay and H2 settlement.",
    },
    architectureOverview: {
      paragraphs: [
        "MeshPay is a Java 17 Spring Boot 3.3.5 payment simulation built around a single-JVM execution model. Its core system uses UpiMeshApplication, REST and MVC controllers, and modular Spring services to simulate offline peer-to-peer payment routing and deferred settlement.",
        "The system supports confidential packet relay, replay prevention, and atomic ledger settlement through HybridCryptoService (RSA-OAEP and AES-256-GCM), MeshSimulatorService, and IdempotencyService. Encrypted packets hop across simulated VirtualDevice nodes before BridgeIngestionService validates SHA-256 ciphertext hashes and forwards unique payloads to SettlementService.",
      ],
      coreComponents: [
        {
          category: "Application Layer",
          summary:
            "Spring Boot 3.3.5 entry point (UpiMeshApplication) with ApiController, DashboardController, and AppConfig exposing simulation and status endpoints.",
        },
        {
          category: "Processing Layer",
          summary:
            "Internal services including HybridCryptoService, ServerKeyHolder, MeshSimulatorService, VirtualDevice, BridgeIngestionService, IdempotencyService, and SettlementService.",
        },
        {
          category: "Data Layer",
          summary:
            "In-memory H2 database accessed via AccountRepository and TransactionRepository, paired with an in-process ConcurrentHashMap tracking settled ciphertext hashes.",
        },
        {
          category: "Presentation Layer",
          summary:
            "Server-rendered Thymeleaf interface (dashboard.html) for injecting transactions, stepping mesh relays, and inspecting settlement state.",
        },
      ],
    },
    techStack: [
      "Java 17",
      "Spring Boot 3.3.5",
      "Thymeleaf",
      "H2 Database",
      "JUnit",
    ],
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
    challenges: [
      {
        title: "Exactly-once settlement under concurrent bridge delivery",
        description:
          "When multiple bridge nodes upload copies of the same relayed ciphertext simultaneously, naive check-then-set logic can settle a payment twice.",
        resolution:
          "Claimed SHA-256(ciphertext) atomically via ConcurrentHashMap.putIfAbsent before decryption, verified with IdempotencyConcurrencyTest across three concurrent bridge threads.",
      },
    ],
    decisions: [
      {
        title: "Single-JVM simulation scope",
        decision:
          "Used an in-process ConcurrentHashMap for idempotency and an in-memory H2 database rather than distributed locks or live payment rails.",
        rationale:
          "Keeps the demo self-contained and reproducible locally while still verifying concurrent delivery via IdempotencyConcurrencyTest.",
      },
      {
        title: "Hybrid RSA-OAEP plus AES-256-GCM envelope",
        decision:
          "Encrypted payment instructions with an ephemeral AES-256-GCM key wrapped by the server RSA-OAEP public key.",
        rationale:
          "Hides transaction fields from intermediary VirtualDevice relays while detecting ciphertext tampering via the GCM authentication tag.",
      },
    ],
    learnings: [
      "Claiming SHA-256(ciphertext) atomically via ConcurrentHashMap.putIfAbsent before decryption prevents duplicate settlement races across concurrent bridge uploads without holding database locks during crypto work.",
      "Wrapping per-message AES-256-GCM keys with RSA-OAEP lets intermediary relay devices forward packets using only routing metadata (packetId, ttl, createdAt) while still catching payload tampering via the GCM tag.",
      "Scoping a distributed protocol simulation to a single JVM with H2 and concurrency tests makes race conditions reproducible locally before introducing external message brokers.",
    ],
  },
  deeptrace: {
    metadata: {
      category: "Network analysis and security",
      projectType: "systems",
      createdYear: 2026,
      lastUpdated: "2026-10-15",
      deploymentStatus: "not-deployed",
      completionStatus: "completed",
    },
    heroVisual: {
      kind: "architecture",
      src: "/images/projects/deeptrace/architecture.png",
      alt: "DeepTrace verified system architecture diagram",
      caption:
        "Implemented C++17 DPI Engine v2.0 and FastAPI runner alongside the unintegrated Phase 3 React dashboard shell.",
    },
    architectureOverview: {
      paragraphs: [
        "DeepTrace is a C++17 and Python network inspection system built around an offline multi-threaded packet processing engine managed by a FastAPI service. Its core system pairs a stdlib-only C++17 DPI binary with FastAPI routers and subprocess orchestration to analyze PCAP captures without decrypting TLS traffic.",
        "The system supports passive protocol classification and rule-based traffic filtering through PCAP parsing, 5-tuple flow sharding across ThreadSafeQueue workers, TLS Client Hello SNI extraction, and HTTP Host inspection. The FastAPI backend executes the compiled binary via engine_runner.py and parses generated output artifacts into structured JSON responses.",
        "For local visual exploration, the repository includes a separate React 18 and Vite frontend shell that currently runs on static fixture data (frontend/src/lib/fixtures.ts) and is not yet wired to the FastAPI backend.",
      ],
      coreComponents: [
        {
          category: "Application Layer",
          summary:
            "FastAPI service (backend/app/main.py) with Pydantic models and /analyses, /rules, and /health routers coordinating inspection runs.",
        },
        {
          category: "Processing Layer",
          summary:
            "Internal C++17 DPI Engine v2.0 (dpi_mt.cpp, packet_parser.cpp, load_balancer.cpp, fast_path.cpp, sni_extractor.cpp, connection_tracker.cpp, rule_manager.cpp) plus Python runner and parser services (engine_runner.py, pcap_reader.py, report_parser.py).",
        },
        {
          category: "Data Layer",
          summary:
            "Local filesystem PCAP inputs, rule configuration files, and generated offline artifacts (filtered .pcap captures and text inspection reports).",
        },
        {
          category: "Presentation Layer",
          summary:
            "Phase 3 React 18, TypeScript, Vite, and Tailwind CSS dashboard shell (DashboardPage.tsx, KpiCard.tsx, ChartPanel.tsx) currently backed by static fixtures.",
        },
      ],
    },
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
    challenges: [
      {
        title: "Multi-threaded flow consistency without libpcap",
        description:
          "Parsing raw PCAP files and distributing packets across worker threads while keeping packets of the same 5-tuple flow ordered for TLS handshake and HTTP header inspection.",
        resolution:
          "Implemented binary PCAP and Ethernet/IPv4/TCP-UDP parsers using only the C++17 standard library and sharded flows deterministically across FastPath worker queues via LoadBalancer.",
      },
    ],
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
    learnings: [
      "Sharding packets by 5-tuple hash across worker queues preserves per-flow ordering for TLS Client Hello SNI and HTTP Host extraction without serializing the entire capture through one thread.",
      "Writing binary PCAP and Ethernet/IPv4/TCP-UDP parsers with only the C++17 standard library removes native libpcap build friction and exposes exact byte-offset framing edge cases.",
      "Separating the compiled C++ inspection binary from the FastAPI runner via structured file artifacts keeps the packet engine independently testable from HTTP orchestration and UI fixtures.",
    ],
  },
  "podcast-buddy": {
    metadata: {
      category: "AI media and audio",
      projectType: "ai-application",
      createdYear: 2026,
      lastUpdated: "2026-06-23",
      deploymentStatus: "not-deployed",
      completionStatus: "completed",
    },
    heroVisual: {
      kind: "architecture",
      src: "/images/projects/podcast-buddy/architecture.png",
      alt: "Podcast Buddy verified system architecture diagram",
      caption:
        "Next.js frontend, FastAPI orchestration services, GNews, Gemini SDK, Edge TTS, and FFmpeg MP3 assembly.",
    },
    architectureOverview: {
      paragraphs: [
        "Podcast Buddy is a Python and TypeScript AI media application built around a decoupled Next.js frontend and FastAPI backend. Its core system uses modular FastAPI routes and service modules to orchestrate live news collection, script generation, voice synthesis, and audio post-processing.",
        "The system supports topic-driven podcast creation through chained backend services (news_service.py, gemini_service.py, script_service.py, tts_service.py, and audio_service.py). User queries submitted from the frontend trigger article fetching, two-host dialogue scripting, multi-voice clip generation, and final MP3 assembly with synchronized transcripts.",
        "For content sourcing and media synthesis, it integrates with external APIs and local CLI tools, using the GNews API for live news articles, Google GenAI (Gemini SDK) for summarization and dialogue scripting, Microsoft Edge TTS for speech synthesis, and a local FFmpeg CLI for audio merging.",
      ],
      coreComponents: [
        {
          category: "Application Layer",
          summary:
            "FastAPI backend (backend/app/main.py) exposing /podcast, /news, /gemini, /tts, and /health routes with Pydantic request and response models.",
        },
        {
          category: "Processing Layer",
          summary:
            "Internal Python orchestration pipeline (podcast_service.py, news_service.py, gemini_service.py, script_service.py, tts_service.py, audio_service.py) and dialogue prompt templates.",
        },
        {
          category: "Integration Layer",
          summary:
            "External GNews API, Google GenAI Gemini SDK, Microsoft Edge TTS service, and local FFmpeg CLI binary for concatenating episode MP3 files.",
        },
        {
          category: "Presentation Layer",
          summary:
            "Next.js App Router frontend (TopicInput, TrendingTopics, NewsSources, SummaryPanel, AudioPlayer, TranscriptViewer) communicating via frontend/lib/api.ts.",
        },
      ],
    },
    techStack: [
      "Next.js",
      "React",
      "TypeScript",
      "Tailwind CSS",
      "Python",
      "FastAPI",
      "Pydantic",
      "GNews API",
      "Google GenAI",
      "Edge TTS",
      "FFmpeg",
    ],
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
    challenges: [
      {
        title: "Reliable multi-clip audio merging across external services",
        description:
          "Coordinating per-turn TTS audio clips, escaping filesystem paths safely for FFmpeg concatenation, and preventing stalled subprocesses during episode generation.",
        resolution:
          "Isolated concat manifests inside per-request TemporaryDirectory folders in audio_service.py with path escaping, missing-segment checks, and a 60-second FFmpeg execution timeout.",
      },
    ],
    decisions: [
      {
        title: "Structured summary-to-dialogue scripting",
        decision:
          "Normalized Gemini summaries into four explicit sections (main events, key facts, future implications, expert opinions) in script_service.py with safe defaults before formatting HOST_A and HOST_B turns.",
        rationale:
          "Guarantees consistent two-host transcripts and predictable TTS segments even when upstream article summaries are sparse.",
      },
      {
        title: "Decoupled FastAPI media pipeline",
        decision:
          "Kept GNews fetching, Gemini calls, Edge TTS synthesis, and FFmpeg CLI merging inside dedicated Python services behind FastAPI rather than Next.js API routes.",
        rationale:
          "Simplifies invoking local FFmpeg binaries and testing each stage independently with pytest.",
      },
    ],
    learnings: [
      "Normalizing LLM summaries into fixed sections with safe defaults before formatting HOST_A and HOST_B dialogue turns prevents malformed upstream responses from breaking downstream TTS synthesis.",
      "Isolating per-request FFmpeg concat manifests inside TemporaryDirectory scopes with escaped paths and explicit subprocess timeouts keeps multi-clip MP3 assembly predictable under failure.",
      "Running news ingestion, Gemini calls, Edge TTS, and FFmpeg behind dedicated FastAPI services makes each stage independently testable compared to coupling CLI binaries into Next.js API routes.",
    ],
  },
  railgaadi: {
    metadata: {
      category: "Real-time transit and geospatial",
      projectType: "web-app",
      createdYear: 2026,
      lastUpdated: "2026-08-16",
      deploymentStatus: "deployed",
      completionStatus: "completed",
    },
    heroVisual: {
      kind: "architecture",
      src: "/images/projects/railgaadi/architecture.png",
      alt: "RailGaadi verified system architecture diagram",
      caption:
        "Next.js 14 App Router, server API routes, optional Upstash Redis provenance cache, and external telemetry providers.",
    },
    architectureOverview: {
      paragraphs: [
        "RailGaadi is a Next.js 14 and TypeScript transit tracking platform built around App Router pages and server-side API route handlers. Its core system coordinates train search, live journey telemetry, geospatial context, and explicit data provenance across every API response.",
        "The system supports quota-aware tracking and resilient fallbacks through a bundled local train catalogue, request rate limiting, and explicit dataSource tagging (live, cached, fallback, or unavailable). Client views synchronize journey state via React Query and Zustand while rendering interactive routes with MapLibre GL and Turf.js.",
        "For live telemetry, mapping, and alerts, it integrates with external providers, using the RailRadar API for live train status, MapTiler with CARTO raster fallback for map tiles, OpenWeather, OpenTopography, and Overpass/OSM for environmental context, and Web Push (VAPID) for journey notifications.",
      ],
      coreComponents: [
        {
          category: "Application Layer",
          summary:
            "Next.js 14 App Router server route handlers under app/api/ (/search, /train/[id], /analytics/[id], /weather, /terrain, /notifications/*, and /cron/notifications).",
        },
        {
          category: "Processing Layer",
          summary:
            "Internal server modules in lib/ (journey-loader.ts, journey-state.ts, geo.ts, railradar-budget.ts, rate-limit.ts, push-delivery.ts) paired with client hooks (useLiveJourney.ts, useTrainSearch.ts).",
        },
        {
          category: "Data Layer",
          summary:
            "Bundled static train catalogue (lib/trains-db.ts), optional external Upstash Redis (lib/redis.ts, lib/cache.ts) for shared caching and daily API budgets, and Zustand stores (favorites, journey, search).",
        },
        {
          category: "Integration Layer",
          summary:
            "External RailRadar API, MapTiler vector tiles (with CARTO fallback), OpenWeather API, OpenTopography API, Overpass/OSM, and Web Push (VAPID) delivery.",
        },
        {
          category: "Presentation Layer",
          summary:
            "App Router pages (/, /train/[id], /favorites, /share/[id]) with MapLibre GL map layers, halt timelines (Timeline.tsx), and DataSourceBadge.tsx.",
        },
      ],
    },
    techStack: [
      "Next.js 14",
      "React",
      "TypeScript",
      "Tailwind CSS",
      "MapLibre GL",
      "Turf.js",
      "TanStack Query",
      "Zustand",
      "Upstash Redis",
      "Web Push",
      "Vitest",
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
    challenges: [
      {
        title: "Honest tracking under strict RailRadar API quotas and timeouts",
        description:
          "Live train telemetry, weather, elevation, and map tile providers can rate-limit or time out independently during an active journey session.",
        resolution:
          "Added daily RailRadar budget tracking, local catalogue search, optional Upstash Redis shared caching, CARTO raster map fallback, and explicit dataSource provenance on every response.",
      },
    ],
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
    learnings: [
      "Attaching an explicit dataSource field (live, cached, fallback, unavailable) to every API payload prevents quota limits or provider timeouts from silently mixing estimated and live telemetry in the UI.",
      "Checking a bundled local train catalogue before hitting external endpoints, paired with optional Upstash Redis daily budget caching, protects strict RailRadar API quotas during repeated searches.",
      "Pairing MapTiler vector tiles with a CARTO raster fallback keeps route maps usable when an external tile provider throttles or fails.",
    ],
  },
  pdfly: {
    metadata: {
      category: "Browser utility",
      projectType: "developer-tool",
      createdYear: 2025,
      lastUpdated: "2026-02-10",
      deploymentStatus: "deployed",
      completionStatus: "completed",
    },
    heroVisual: {
      kind: "architecture",
      src: "/images/projects/pdfly/architecture.png",
      alt: "PDFly verified client-side architecture diagram",
      caption:
        "Browser-only Next.js 16 static export executing all PDF transformations locally via pdf-lib, pdfjs-dist, jsPDF, and pdf-encrypt-lite.",
    },
    architectureOverview: {
      paragraphs: [
        "PDFly is a Next.js 16 and TypeScript browser utility built around a client-side static export model with no backend servers or API routes. Its core system routes selected files directly from local file inputs into browser-executed transformation functions.",
        "The system supports merge, split, compress, rotate, organize, watermark, encryption, decryption, and format conversion through lib/pdf-operations.ts. Documents remain inside browser memory as ArrayBuffers and Blobs, executing on client libraries (pdf-lib, pdfjs-dist, react-pdf, jsPDF, html2canvas, and @pdfsmaller/pdf-encrypt-lite) before triggering local downloads.",
      ],
      coreComponents: [
        {
          category: "Application Layer",
          summary:
            "Statically exported Next.js 16 App Router bundle (app/layout.tsx, app/page.tsx, and tool routes under app/tools/) served without server-side API endpoints.",
        },
        {
          category: "Processing Layer",
          summary:
            "Internal client-side PDF engine in lib/pdf-operations.ts combining pdf-lib, pdfjs-dist, react-pdf, jsPDF, html2canvas, and @pdfsmaller/pdf-encrypt-lite in browser memory.",
        },
        {
          category: "Presentation Layer",
          summary:
            "Interactive tool views and shared UI components (FileUploader.tsx, ProcessingStatus.tsx, LoadingOverlay.tsx, Navbar.tsx) built with React 19 and Tailwind CSS 4.",
        },
      ],
    },
    techStack: [
      "Next.js 16",
      "React 19",
      "TypeScript 5",
      "Tailwind CSS 4",
      "pdf-lib",
      "pdfjs-dist",
      "react-pdf",
      "jsPDF",
      "html2canvas",
      "pdf-encrypt-lite",
    ],
    features: [
      {
        title: "11 client-side PDF tools",
        description:
          "Supports merge, split, compress, rotate, PDF to images, images to PDF, HTML to PDF, page organization, watermarking, encryption, and decryption.",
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
        "Built a statically exported Next.js toolkit that executes all 11 PDF operations locally in the browser.",
    },
    challenges: [
      {
        title: "Bundling Node-aware PDF libraries for static browser export",
        description:
          "Libraries such as pdfjs-dist and react-pdf reference optional Node modules (canvas and encoding) that can break Next.js static browser builds.",
        resolution:
          "Configured next.config.ts with output: 'export' and webpack resolve aliases disabling canvas and encoding so every PDF tool bundles cleanly for browser execution.",
      },
    ],
    decisions: [
      {
        title: "Client-only static export",
        decision:
          "Packaged PDFly as a static Next.js export (output: 'export') with all processing executed in browser memory.",
        rationale:
          "Guarantees document privacy and removes server upload latency and backend hosting overhead.",
      },
      {
        title: "Specialized browser PDF library composition",
        decision:
          "Combined pdf-lib for structural manipulation, pdfjs-dist/react-pdf for page rendering, jsPDF/html2canvas for conversions, and @pdfsmaller/pdf-encrypt-lite for password protection.",
        rationale:
          "Covers encryption, rendering, and page editing natively in the browser without a single monolithic dependency.",
      },
    ],
    learnings: [
      "Configuring output: 'export' alongside webpack resolve aliases for optional Node modules (canvas and encoding) is essential when bundling pdfjs-dist and react-pdf for pure browser execution.",
      "Composing focused browser libraries (pdf-lib for structure, pdfjs-dist for rendering, jsPDF/html2canvas for conversion, pdf-encrypt-lite for passwords) avoids forcing one library to handle every PDF operation.",
      "Processing ArrayBuffers and Blobs strictly in client memory removes server upload latency and backend storage overhead while keeping document contents on the user's device.",
    ],
  },
  "readme-hub": {
    metadata: {
      category: "Developer productivity",
      projectType: "developer-tool",
      createdYear: 2025,
      lastUpdated: "2026-05-14",
      deploymentStatus: "deployed",
      completionStatus: "completed",
    },
    links: {
      liveUrl: "https://readme-hub.sumandey.in/",
    },
    heroVisual: {
      kind: "architecture",
      src: "/images/projects/readme-hub/architecture.png",
      alt: "ReadmeHub verified client-side architecture diagram",
      caption:
        "Client-only React + Vite SPA with localStorage draft store, 15 theme templates, live preview, and Markdown export.",
    },
    architectureOverview: {
      paragraphs: [
        "README Hub is a React, TypeScript, and Vite single-page application built around a local-first client execution model with zero backend services or telemetry. Its core system binds guided form inputs and live editor controls to a centralized client state store and Markdown template generator.",
        "The system supports project and GitHub profile README authoring across 15 distinct layouts through src/lib/store.ts, src/lib/templates.ts, and src/lib/tech-icons.ts. Updates from form or editor views flow directly into live Markdown rendering and one-click clipboard or file export.",
      ],
      coreComponents: [
        {
          category: "Application Layer",
          summary:
            "Client-side React and Vite SPA entry (src/App.tsx) routing between home, template gallery, guided form, and live editor pages.",
        },
        {
          category: "Processing Layer",
          summary:
            "Internal template and composition engine (src/lib/templates.ts, src/lib/tech-icons.ts, src/lib/constants.ts) generating structured Markdown across 15 theme layouts.",
        },
        {
          category: "Data Layer",
          summary:
            "Client state store (src/lib/store.ts) with browser localStorage persistence for saving and restoring drafts locally.",
        },
        {
          category: "Presentation Layer",
          summary:
            "Page views (home.tsx, templates.tsx, form.tsx, editor.tsx) and interactive components (editor-panels.tsx, tech-picker.tsx, preview.tsx, robust-image.tsx) styled with Radix UI and Tailwind CSS.",
        },
      ],
    },
    techStack: [
      "React",
      "TypeScript",
      "Vite",
      "Tailwind CSS",
      "Radix UI",
      "React Markdown",
      "Wouter",
    ],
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
    challenges: [
      {
        title: "Sharing one form state across 15 themes and two README modes",
        description:
          "Supporting both repository READMEs and GitHub profile READMEs without losing user edits when switching templates or toggling sections.",
        resolution:
          "Modeled separate typed ProjectFields, ProfileFields, and SectionToggles inside a single localStorage-backed store (src/lib/store.ts) consumed by all 15 template generators.",
      },
    ],
    decisions: [
      {
        title: "Local-first draft persistence without accounts",
        decision:
          "Stored form state, theme selection, and section toggles in browser localStorage via src/lib/store.ts instead of introducing user auth or a database.",
        rationale:
          "Eliminates onboarding friction and keeps drafts private in the user's browser.",
      },
      {
        title: "Pure TypeScript Markdown template functions",
        decision:
          "Generated all 15 README layouts and badge sections directly in src/lib/templates.ts and src/lib/tech-icons.ts.",
        rationale:
          "Keeps preview updates instant on every keystroke and guarantees clean downloadable README.md output.",
      },
    ],
    learnings: [
      "Separating typed ProjectFields, ProfileFields, and SectionToggles inside one localStorage-backed store lets users switch across all 15 themes and both README modes without losing draft edits.",
      "Generating Markdown through pure TypeScript template functions keeps live preview updates synchronous on every keystroke and produces deterministic README.md downloads.",
    ],
  },
  chatwrapped: {
    metadata: {
      category: "Client-side analytics",
      projectType: "web-app",
      createdYear: 2025,
      lastUpdated: "2025-12-25",
      deploymentStatus: "deployed",
      completionStatus: "completed",
    },
    heroVisual: {
      kind: "architecture",
      src: "/images/projects/chatwrapped/architecture.png",
      alt: "ChatWrapped verified client-side architecture diagram",
      caption:
        "Browser-only React + Vite analytics pipeline parsing WhatsApp .txt and .zip exports locally with JSZip, Recharts, and html2canvas.",
    },
    architectureOverview: {
      paragraphs: [
        "ChatWrapped is a React 18, TypeScript, and Vite analytics application built around a browser-only client execution model with zero server uploads. Its core system ingests exported WhatsApp .txt and .zip chat archives locally and transforms them into interactive summary views.",
        "The system supports message parsing, sender leaderboards, peak-hour heatmaps, and response-delay metrics through local JSZip archive extraction and custom regex parsing in utils/parser.ts. Parsed messages are aggregated strictly in browser memory and passed directly to chart, story, and export components.",
      ],
      coreComponents: [
        {
          category: "Application Layer",
          summary:
            "Client-side React 18 and Vite SPA (index.tsx, App.tsx) managing file ingestion, active view state, and local processing lifecycle.",
        },
        {
          category: "Processing Layer",
          summary:
            "Internal JSZip archive extraction, custom WhatsApp regex parser and metric aggregator in utils/parser.ts, and client-side card capture via html2canvas.",
        },
        {
          category: "Data Layer",
          summary:
            "Ephemeral in-memory structured message arrays and computed analytics state (types.ts) scoped strictly to the browser session.",
        },
        {
          category: "Presentation Layer",
          summary:
            "Interactive UI and chart views (FileUpload.tsx, Dashboard.tsx, StatCard.tsx, ActivityChart.tsx, HourlyHeatmap.tsx, StoryView.tsx, ComparisonView.tsx, WordSearch.tsx) built with Recharts and Tailwind CSS.",
        },
      ],
    },
    techStack: [
      "React 18",
      "TypeScript",
      "Vite",
      "Tailwind CSS",
      "JSZip",
      "Recharts",
      "html2canvas",
    ],
    features: [
      {
        title: "Local WhatsApp export parsing",
        description:
          "Parses exported WhatsApp .txt and .zip files directly in the browser using JSZip and a custom regex parser.",
      },
      {
        title: "Activity leaderboards and trends",
        description:
          "Visualizes top contacts, peak messaging hours, word search, and conversation trends over time with Recharts.",
      },
      {
        title: "Response-time stats and card export",
        description:
          "Highlights reply patterns and chat lulls in a story-style recap with client-side html2canvas image capture.",
      },
    ],
    problemSolution: {
      problem:
        "Analyzing personal chat history with cloud tools requires uploading private conversations to external servers.",
      solution:
        "Built a browser-based WhatsApp chat analyzer that extracts and parses exported logs locally and renders visual recap stories.",
    },
    challenges: [
      {
        title: "Normalizing inconsistent iOS and Android WhatsApp export formats",
        description:
          "WhatsApp exports vary across platforms and locales, mixing bracketed iOS timestamps, hyphenated Android lines, 12-hour/24-hour clocks, date separators, and multi-line messages.",
        resolution:
          "Built a unified TIMESTAMP_PATTERN regex and line-continuation parser in utils/parser.ts paired with JSZip extraction for zipped exports.",
      },
    ],
    decisions: [
      {
        title: "In-browser regex parsing and ephemeral memory state",
        decision:
          "Parsed WhatsApp .txt and .zip exports client-side with JSZip and custom JavaScript regex rules instead of sending files to a backend.",
        rationale:
          "Preserves user privacy by ensuring chat logs never leave the device.",
      },
      {
        title: "Client-side card rendering with html2canvas",
        decision:
          "Generated shareable summary cards directly from rendered DOM components via html2canvas rather than a server image renderer.",
        rationale:
          "Keeps the entire workflow zero-server and works offline once loaded.",
      },
    ],
    learnings: [
      "Parsing real WhatsApp exports requires handling locale and OS variations together, including bracketed iOS timestamps, hyphenated Android lines, 12-hour and 24-hour clocks, and multi-line message continuations.",
      "Extracting .zip archives with JSZip and aggregating chat metrics strictly in ephemeral browser memory enables full analytics and html2canvas card exports without uploading private conversations.",
    ],
  },
  tale: {
    metadata: {
      category: "Mental wellness and UX",
      projectType: "web-app",
      createdYear: 2025,
      lastUpdated: "2026-04-02",
      deploymentStatus: "deployed",
      completionStatus: "completed",
    },
    heroVisual: {
      kind: "architecture",
      src: "/images/projects/tale/architecture.png",
      alt: "Tale verified static prerendered architecture diagram",
      caption:
        "React 19 + Vite 7 + Tailwind 4 + Framer Motion landing application with build-time prerendering and responsive AVIF/WebP assets.",
    },
    architectureOverview: {
      paragraphs: [
        "Tale is a React 19, TypeScript, and Vite 7 web application built around a build-time static prerendering architecture with zero backend servers. Its core system compiles modular narrative sections into static HTML and optimized media bundles during build execution.",
        "The system supports fast initial loads and fluid scroll transitions through scripts/prerender.tsx, Framer Motion 12 choreography, and responsive AVIF/WebP assets with local fonts. All application views ship as static files ready for direct CDN delivery.",
      ],
      coreComponents: [
        {
          category: "Application Layer",
          summary:
            "React 19 and Vite 7 SPA entry (src/main.tsx, src/App.tsx) paired with the build-time static HTML prerender script (scripts/prerender.tsx).",
        },
        {
          category: "Processing Layer",
          summary:
            "Vite 7, TypeScript 5.9, and Tailwind CSS 4 build pipeline compiling application bundles, prerendered markup, and optimized AVIF/WebP visual assets.",
        },
        {
          category: "Presentation Layer",
          summary:
            "Narrative landing sections (Navbar.tsx, Hero.tsx, Journey.tsx, Features.tsx, Continuity.tsx, Dashboard.tsx, WebExperience.tsx, Trust.tsx, Footer.tsx) built with Framer Motion 12 and Radix Slot primitives.",
        },
      ],
    },
    techStack: [
      "React 19",
      "TypeScript",
      "Vite 7",
      "Tailwind CSS 4",
      "Framer Motion",
      "Radix UI",
    ],
    features: [
      {
        title: "Build-time static HTML prerendering",
        description:
          "Renders the React application tree to static HTML via scripts/prerender.tsx during build so the first paint arrives immediately without a server runtime.",
      },
      {
        title: "Idle-deferred below-the-fold sections",
        description:
          "Lazy-loads narrative sections using React.lazy, Suspense, and requestIdleCallback to prioritize above-the-fold hero rendering.",
      },
      {
        title: "Responsive AVIF and WebP visual delivery",
        description:
          "Serves multi-resolution AVIF and WebP hero artwork via <picture> elements with high fetch priority and calm Framer Motion transitions.",
      },
    ],
    problemSolution: {
      problem:
        "Single-page React landing sites often delay first meaningful paint with client-only rendering and heavy unoptimized hero media, disrupting calm anxiety-recovery flows.",
      solution:
        "Built a statically prerendered React 19 and Vite 7 landing experience that pairs build-time HTML generation, idle-deferred sections, and responsive AVIF/WebP imagery.",
    },
    challenges: [
      {
        title: "Balancing rich narrative motion with fast first-paint delivery",
        description:
          "Shipping a full-bleed visual hero and nine motion-choreographed sections in a plain Vite SPA without blocking initial render or shipping a backend framework.",
        resolution:
          "Combined build-time renderToString prerendering in scripts/prerender.tsx, React.lazy sections deferred via requestIdleCallback in src/App.tsx, and responsive AVIF/WebP <picture> sources.",
      },
    ],
    decisions: [
      {
        title: "Custom build-time prerendering over a full SSR framework",
        decision:
          "Added a lightweight scripts/prerender.tsx step using react-dom/server renderToString to inject rendered HTML into dist/index.html.",
        rationale:
          "Delivers prerendered static HTML and clean SEO markup while preserving Vite 7's minimal static bundle footprint.",
      },
      {
        title: "Idle-scheduled lazy loading for lower sections",
        decision:
          "Deferred mounting of below-the-fold sections with React.lazy and requestIdleCallback (with a 1200ms timeout fallback).",
        rationale:
          "Keeps main-thread work focused on painting the Hero and Navbar immediately on load.",
      },
    ],
    learnings: [
      "Running a lightweight react-dom/server renderToString prerender script into dist/index.html delivers static HTML first paint and crawlable markup without adopting a full SSR framework.",
      "Deferring below-the-fold sections with React.lazy and requestIdleCallback (with a timeout fallback) keeps initial main-thread work focused on painting the hero and navigation.",
      "Serving multi-resolution AVIF and WebP hero assets through <picture> elements reduces transfer size while preserving visual clarity across viewport widths.",
    ],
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
