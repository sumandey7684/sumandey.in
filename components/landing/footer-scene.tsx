"use client";

import {
  Fragment,
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type CSSProperties,
  type ReactNode,
} from "react";
import dynamic from "next/dynamic";
import Image from "next/image";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { GeminiBrandIcon } from "@/components/ai/provider-icons";
import { SiteSticker } from "@/components/shared/site-sticker";
import {
  bannerClientConfig,
  footerClientConfig as footerConfig,
} from "@/config/site-client";
import X from "@/public/x-icon";
import styles from "./footer-scene.module.css";

const footerFriends = [
  {
    name: "Subhasish",
    href: "https://subhasishrath.in/",
    favicon: "https://subhasishrath.in/profile.png",
    fallback: "S",
  },
  {
    name: "Shreya",
    href: "https://shreyakumar.vercel.app/",
    favicon: "https://shreyakumar.vercel.app/favicon.ico?favicon.0b3bf435.ico",
    fallback: "S",
  },
] as const;

const footerInspiration = {
  href: "https://akoder.xyz/",
  favicon: "https://akoder.xyz/favicon.ico",
} as const;

const footerSocialLinks = [
  {
    label: "GitHub",
    href: "https://github.com/sumandey7684",
    icon: "github",
  },
  {
    label: "LinkedIn",
    href: "https://linkedin.com/in/sumandey7684",
    icon: "linkedin",
  },
  {
    label: "X",
    href: "https://x.com/sumxnnn",
    icon: "x",
  },
] as const;

function GitHubIcon({ className }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="currentColor"
      className={className}
    >
      <path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12" />
    </svg>
  );
}

function LinkedInIcon({ className }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="currentColor"
      className={className}
    >
      <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" />
    </svg>
  );
}

function FooterFriends() {
  return (
    <div className="inline-flex h-9 max-w-full items-center gap-2 rounded-full bg-secondary px-3 text-xs font-medium text-muted-foreground ring-1 ring-inset ring-border">
      <span className="whitespace-nowrap">Some Cool Friends I Am Lucky to Have</span>
      <span className="inline-flex shrink-0 items-center gap-1.5">
        {footerFriends.map((friend) => (
          <a
            key={friend.name}
            href={friend.href}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`${friend.name}'s portfolio`}
            className="inline-flex size-5 items-center justify-center overflow-hidden rounded-full bg-muted text-[10px] font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <Image
              src={friend.favicon}
              alt=""
              width={20}
              height={20}
              onError={(event) => {
                event.currentTarget.style.display = "none";
                event.currentTarget.nextElementSibling?.removeAttribute("hidden");
              }}
            />
            <span aria-hidden="true" hidden>
              {friend.fallback}
            </span>
          </a>
        ))}
      </span>
    </div>
  );
}

function FooterInspiration() {
  const [faviconFailed, setFaviconFailed] = useState(false);

  return (
    <a
      href={footerInspiration.href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Taken inspiration from akoder.xyz"
      className="inline-flex h-8 max-w-full items-center gap-2 rounded-full bg-secondary px-2.5 text-xs font-medium text-muted-foreground ring-1 ring-inset ring-border transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      {faviconFailed ? (
        <span
          aria-hidden="true"
          className="inline-flex size-4 shrink-0 items-center justify-center rounded-sm bg-muted text-[10px] font-semibold"
        >
          A
        </span>
      ) : (
        <Image
          src={footerInspiration.favicon}
          alt=""
          width={16}
          height={16}
          unoptimized
          onError={() => setFaviconFailed(true)}
          className="size-4 shrink-0 rounded-sm"
          aria-hidden="true"
        />
      )}
      <span className="truncate">Taken inspiration</span>
    </a>
  );
}

function FooterSource() {
  return (
    <a
      href={bannerClientConfig.openSourceUrl}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="View source code on GitHub"
      className="inline-flex h-8 max-w-full items-center gap-1.5 rounded-full bg-secondary px-2.5 text-xs font-medium text-muted-foreground ring-1 ring-inset ring-border transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      <GitHubIcon className="size-3.5" />
      <span>Source</span>
    </a>
  );
}

function FooterSocialLinks() {
  return (
    <div className="inline-flex h-9 items-center gap-0.5 rounded-full bg-secondary px-2 ring-1 ring-inset ring-border">
      {footerSocialLinks.map((link) => (
        <a
          key={link.label}
          href={link.href}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={link.label}
          className="inline-flex size-8 items-center justify-center rounded-full text-muted-foreground transition-colors duration-200 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring motion-safe:transition-transform motion-safe:duration-200 motion-safe:hover:scale-110"
        >
          {link.icon === "github" ? (
            <GitHubIcon className="size-4" />
          ) : link.icon === "linkedin" ? (
            <LinkedInIcon className="size-4" />
          ) : (
            <X size={16} color="currentColor" className="size-4" />
          )}
          <span className="sr-only"> (opens in a new tab)</span>
        </a>
      ))}
    </div>
  );
}

const askAiPhrases = [
  "Chat with AI...",
  "Talk to AI...",
  "Ask Anything...",
  "AI Assistant...",
  "Meet the AI...",
  "Explore with AI...",
  "Think with AI...",
  "Discover with AI...",
] as const;

const subscribeToHydration = () => () => {};
const getClientHydration = () => true;
const getServerHydration = () => false;

function FooterMeta({ lastUpdated }: { lastUpdated: string }) {
  return (
    <div className={`${styles.item} mt-6 flex w-full justify-end`}>
      <p className="font-mono text-[10px] tracking-[0.06em] text-muted-foreground">
        Last updated {lastUpdated}
      </p>
    </div>
  );
}

function FooterAskAIButton({ onOpen }: { onOpen: () => void }) {
  const reducedMotion = useReducedMotion() ?? false;
  const hydrated = useSyncExternalStore(
    subscribeToHydration,
    getClientHydration,
    getServerHydration,
  );
  const [phraseIndex, setPhraseIndex] = useState(0);

  useEffect(() => {
    if (!hydrated || reducedMotion) return;

    const interval = window.setInterval(() => {
      setPhraseIndex((current) => (current + 1) % askAiPhrases.length);
    }, 2800);

    return () => window.clearInterval(interval);
  }, [hydrated, reducedMotion]);

  const phrase = reducedMotion ? "Ask AI" : askAiPhrases[phraseIndex];

  return (
    <button
      type="button"
      aria-label="Ask AI"
      onClick={(event) => {
        event.stopPropagation();
        onOpen();
      }}
      className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full bg-secondary px-3 text-xs font-medium text-muted-foreground ring-1 ring-inset ring-border transition-colors duration-200 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring motion-safe:transition-transform motion-safe:duration-200 motion-safe:hover:scale-[1.03]"
    >
      <GeminiBrandIcon className="size-4" />
      <span
        aria-hidden="true"
        className="relative inline-grid overflow-hidden"
      >
        {!hydrated ? (
          <span className="col-start-1 row-start-1 whitespace-nowrap">
            {askAiPhrases[0]}
          </span>
        ) : reducedMotion ? (
          <span className="col-start-1 row-start-1">{phrase}</span>
        ) : (
          <AnimatePresence initial={false} mode="wait">
            <motion.span
              key={phrase}
              initial={{ opacity: 0, y: 5, filter: "blur(4px)" }}
              animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
              exit={{ opacity: 0, y: -5, filter: "blur(4px)" }}
              transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
              className="col-start-1 row-start-1 whitespace-nowrap"
            >
              {phrase}
            </motion.span>
          </AnimatePresence>
        )}
      </span>
    </button>
  );
}

const PortfolioChatModal = dynamic(
  () =>
    import("@/components/ai/portfolio-chat-modal").then(
      (mod) => mod.PortfolioChatModal,
    ),
  { ssr: false },
);

const FooterEarth = dynamic(
  () =>
    import("@/components/landing/footer-earth").then((mod) => mod.FooterEarth),
  { ssr: false },
);

export function FooterScene({
  children,
  lastUpdated,
}: {
  children: ReactNode;
  lastUpdated: string;
}) {
  const stackRef = useRef<HTMLDivElement>(null);
  const earthStageRef = useRef<HTMLDivElement>(null);
  const earthParallaxRef = useRef<HTMLDivElement>(null);
  const [stackVisible, setStackVisible] = useState(false);
  const [earthVisible, setEarthVisible] = useState(false);
  const [earthMounted, setEarthMounted] = useState(false);
  const [chatMounted, setChatMounted] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);

  const handleOpenChat = useCallback(() => {
    setChatMounted(true);
    setChatOpen(true);
  }, []);

  useEffect(() => {
    const stackNode = stackRef.current;
    const earthNode = earthStageRef.current;
    if (typeof IntersectionObserver === "undefined") {
      const id = window.requestAnimationFrame(() => {
        setStackVisible(true);
        setEarthVisible(true);
        setEarthMounted(true);
      });
      return () => window.cancelAnimationFrame(id);
    }

    const observers: IntersectionObserver[] = [];

    if (stackNode) {
      const stackObserver = new IntersectionObserver(
        (entries) => {
          if (entries.some((entry) => entry.isIntersecting)) {
            setStackVisible(true);
            stackObserver.disconnect();
          }
        },
        { rootMargin: "0px 0px -120px 0px", threshold: 0.5 },
      );
      stackObserver.observe(stackNode);
      observers.push(stackObserver);
    }

    if (earthNode) {
      const mountObserver = new IntersectionObserver(
        (entries) => {
          if (entries.some((entry) => entry.isIntersecting)) {
            setEarthMounted(true);
            mountObserver.disconnect();
          }
        },
        { rootMargin: "400px 0px" },
      );
      mountObserver.observe(earthNode);
      observers.push(mountObserver);

      const revealObserver = new IntersectionObserver(
        (entries) => {
          if (entries.some((entry) => entry.isIntersecting)) {
            setEarthVisible(true);
            revealObserver.disconnect();
          }
        },
        { rootMargin: "0px 0px -80px 0px", threshold: 0.1 },
      );
      revealObserver.observe(earthNode);
      observers.push(revealObserver);
    }

    return () => {
      for (const observer of observers) observer.disconnect();
    };
  }, []);

  const resetEarth = () => {
    const node = earthParallaxRef.current;
    if (!node) return;
    node.style.setProperty("--earth-x", "0px");
    node.style.setProperty("--earth-y", "0px");
    node.style.setProperty("--earth-r", "0deg");
  };

  return (
    <footer
      data-footer-reveal=""
      className="relative w-full overflow-hidden bg-background"
    >
      <noscript>
        <style>{`[data-footer-reveal] [data-reveal] { opacity: 1 !important; transform: none !important; filter: none !important; }`}</style>
      </noscript>
      <div
        ref={stackRef}
        data-visible={stackVisible ? "true" : undefined}
        className={`${styles.stack} relative z-10 mx-auto flex max-w-[var(--frame-max-w)] flex-col items-center px-6 pt-14 sm:pt-20`}
      >
        <figure className="max-w-sm text-center">
          <blockquote className="text-balance font-serif text-2xl italic leading-snug text-foreground">
            <p>
              <span className="sr-only">{footerConfig.quote}</span>
              <span aria-hidden="true">
                {footerConfig.quote.split(" ").map((word, index) => (
                  <Fragment key={`${word}-${index}`}>
                    {index > 0 && " "}
                    <span
                      data-reveal=""
                      className={`${styles.word} inline-block`}
                      style={{ "--word-delay": `${index * 75}ms` } as CSSProperties}
                    >
                      {word}
                    </span>
                  </Fragment>
                ))}
              </span>
            </p>
          </blockquote>
          <figcaption
            data-reveal=""
            className={`${styles.item} mt-4 font-mono text-[10px] tracking-[0.12em] text-muted-foreground`}
            style={{ "--item-delay": "0ms" } as CSSProperties}
          >
            {footerConfig.attribution}
          </figcaption>
        </figure>

        <div
          data-reveal=""
          className={`${styles.item} mt-5 flex flex-col items-center gap-1 sm:flex-row sm:gap-6`}
          style={{ "--item-delay": "320ms" } as CSSProperties}
        >
          <p className="text-center font-mono text-[11px] leading-relaxed tracking-[0.06em] text-muted-foreground">
            {footerConfig.credit}
            <SiteSticker
              name="coffee"
              size="1.6em"
              loading="lazy"
              className="ml-1.5 align-middle"
              aria-hidden="true"
            />
          </p>
        </div>

        <div
          data-reveal=""
          className={`${styles.item} mt-4 flex flex-wrap items-center justify-center gap-2`}
          style={{ "--item-delay": "480ms" } as CSSProperties}
        >
          {children}
          <FooterSocialLinks />
          <FooterAskAIButton onOpen={handleOpenChat} />
        </div>
        <div
          data-reveal=""
          className={`${styles.item} mt-4 flex flex-col items-center justify-center gap-3`}
          style={{ "--item-delay": "640ms" } as CSSProperties}
        >
          <FooterFriends />
          <div className="flex max-w-full flex-wrap items-center justify-center gap-2">
            <FooterInspiration />
            <FooterSource />
          </div>
        </div>
        <FooterMeta lastUpdated={lastUpdated} />
      </div>

      {chatMounted ? (
        <PortfolioChatModal open={chatOpen} onOpenChange={setChatOpen} />
      ) : null}

      <div
        ref={earthStageRef}
        data-reveal=""
        data-visible={earthVisible ? "true" : undefined}
        onPointerMove={(event) => {
          if (event.pointerType === "touch") return;
          const node = earthParallaxRef.current;
          if (!node) return;
          const bounds = event.currentTarget.getBoundingClientRect();
          const horizontal = (event.clientX - bounds.left) / bounds.width - 0.5;
          const vertical = (event.clientY - bounds.top) / bounds.height - 0.5;
          node.style.setProperty("--earth-x", `${(horizontal * 16).toFixed(2)}px`);
          node.style.setProperty("--earth-y", `${(vertical * 8).toFixed(2)}px`);
          node.style.setProperty("--earth-r", `${(horizontal * 1.2).toFixed(2)}deg`);
        }}
        onPointerLeave={resetEarth}
        onPointerCancel={resetEarth}
        className={`${styles.earthStage} relative mt-2 h-48 select-none overflow-hidden sm:h-52`}
      >
        <div
          aria-hidden="true"
          className="relative left-1/2 h-full w-[calc(100%+24px)] min-w-180 -translate-x-1/2"
        >
          <div
            ref={earthParallaxRef}
            className={`${styles.earthParallax} h-full origin-bottom`}
          >
            {earthMounted ? <FooterEarth /> : null}
          </div>
        </div>

      </div>
    </footer>
  );
}
