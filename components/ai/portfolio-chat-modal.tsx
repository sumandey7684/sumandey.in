"use client";

import {
  AI_PROVIDER_LIST,
  AI_PROVIDER_META,
  AIProviderIcon,
} from "@/components/ai/provider-icons";
import { usePortfolioChat } from "@/components/ai/use-portfolio-chat";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { AIProviderId, ChatMessage } from "@/lib/ai/types";
import { cn } from "@/lib/utils";
import {
  AlertCircle,
  ArrowUp,
  RotateCcw,
  Square,
  Trash2,
} from "lucide-react";
import {
  type KeyboardEvent,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import ReactMarkdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";

export interface PortfolioChatModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  provider: AIProviderId;
  onProviderChange: (provider: AIProviderId) => void;
}

const STARTER_PROMPTS = [
  {
    label: "AstraDB architecture",
    prompt:
      "Walk through AstraDB's C++17 architecture, ANN indices, and local RAG pipeline.",
  },
  {
    label: "MindBrain internship",
    prompt:
      "What did Suman build during his AI/ML internship at MindBrain Innovation?",
  },
  {
    label: "Live deployed projects",
    prompt:
      "Which of Suman's portfolio projects are deployed live right now, and what does each do?",
  },
  {
    label: "Core technical stack",
    prompt:
      "Summarize Suman's technical stack across languages, web frameworks, and AI tooling.",
  },
] as const;

const assistantMarkdownComponents: Components = {
  p: ({ children }) => (
    <p className="mb-3 leading-relaxed last:mb-0">{children}</p>
  ),
  ul: ({ children }) => (
    <ul className="mb-3 list-disc space-y-1 pl-5 last:mb-0">{children}</ul>
  ),
  ol: ({ children }) => (
    <ol className="mb-3 list-decimal space-y-1 pl-5 last:mb-0">{children}</ol>
  ),
  li: ({ children }) => <li className="leading-relaxed">{children}</li>,
  h1: ({ children }) => (
    <h3 className="mb-2 mt-4 text-sm font-semibold tracking-tight text-foreground first:mt-0">
      {children}
    </h3>
  ),
  h2: ({ children }) => (
    <h3 className="mb-2 mt-4 text-sm font-semibold tracking-tight text-foreground first:mt-0">
      {children}
    </h3>
  ),
  h3: ({ children }) => (
    <h4 className="mb-1.5 mt-3 text-sm font-medium tracking-tight text-foreground first:mt-0">
      {children}
    </h4>
  ),
  strong: ({ children }) => (
    <strong className="font-medium text-foreground">{children}</strong>
  ),
  a: ({ href, children }) => {
    const isExternal =
      typeof href === "string" &&
      (href.startsWith("https://") || href.startsWith("http://"));
    return (
      <a
        href={href}
        target={isExternal ? "_blank" : undefined}
        rel={isExternal ? "noopener noreferrer" : undefined}
        className="font-medium text-foreground underline decoration-border underline-offset-4 transition-colors hover:decoration-foreground focus-visible:rounded-xs focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
      >
        {children}
      </a>
    );
  },
  code: ({ className, children }) => {
    const isBlock = Boolean(className && className.includes("language-"));
    if (isBlock) {
      return (
        <code className="font-mono text-xs leading-relaxed text-foreground">
          {children}
        </code>
      );
    }
    return (
      <code className="rounded-sm bg-muted px-1.5 py-0.5 font-mono text-[12px] text-foreground">
        {children}
      </code>
    );
  },
  pre: ({ children }) => (
    <pre className="mb-3 overflow-x-auto rounded-lg bg-muted/60 p-3 font-mono text-xs leading-relaxed ring-1 ring-inset ring-border last:mb-0">
      {children}
    </pre>
  ),
  blockquote: ({ children }) => (
    <blockquote className="mb-3 border-l-2 border-border pl-3 text-muted-foreground last:mb-0">
      {children}
    </blockquote>
  ),
  table: ({ children }) => (
    <div className="mb-3 overflow-x-auto rounded-lg ring-1 ring-inset ring-border last:mb-0">
      <table className="w-full border-collapse text-left text-xs">
        {children}
      </table>
    </div>
  ),
  th: ({ children }) => (
    <th className="border-b border-border bg-muted/50 px-3 py-2 font-medium text-foreground">
      {children}
    </th>
  ),
  td: ({ children }) => (
    <td className="border-b border-border/60 px-3 py-2 text-muted-foreground last:border-b-0">
      {children}
    </td>
  ),
};

interface MessageRowProps {
  message: ChatMessage;
  isActiveStreaming: boolean;
}

function MessageRow({ message, isActiveStreaming }: MessageRowProps) {
  if (message.role === "user") {
    return (
      <div className="flex justify-end">
        <div className="max-w-[85%] rounded-xl bg-secondary px-3.5 py-2.5 text-sm leading-relaxed whitespace-pre-wrap text-secondary-foreground ring-1 ring-inset ring-border/70 sm:max-w-[78%]">
          {message.content}
        </div>
      </div>
    );
  }

  const providerMeta = message.provider
    ? AI_PROVIDER_META[message.provider]
    : null;

  return (
    <div className="space-y-1.5">
      <div className="flex items-center gap-2 text-muted-foreground">
        {message.provider ? (
          <AIProviderIcon provider={message.provider} className="size-3.5" />
        ) : null}
        <span className="font-mono text-[11px] text-muted-foreground">
          {providerMeta ? providerMeta.label : "Assistant"}
        </span>
      </div>

      <div className="text-sm text-foreground/95">
        <ReactMarkdown
          remarkPlugins={[remarkGfm]}
          components={assistantMarkdownComponents}
        >
          {message.content}
        </ReactMarkdown>
        {isActiveStreaming ? (
          <span
            aria-hidden="true"
            className="ml-1 inline-block h-3.5 w-1.5 translate-y-0.5 rounded-[1px] bg-foreground/70 animate-pulse motion-reduce:animate-none"
          />
        ) : null}
      </div>
    </div>
  );
}

/**
 * Shared, centered portfolio AI chat modal modeled on `ProjectCaseStudyModal`.
 *
 * Uses the existing Radix Dialog primitive, dashed hairline section dividers,
 * quiet semantic surface tokens, and session-only in-memory conversation state.
 */
export function PortfolioChatModal({
  open,
  onOpenChange,
  provider,
  onProviderChange,
}: PortfolioChatModalProps) {
  const {
    messages,
    status,
    isBusy,
    error,
    canRetry,
    statusAnnouncement,
    setProvider,
    sendMessage,
    stopGeneration,
    retryLast,
    clearConversation,
  } = usePortfolioChat({
    provider,
    onProviderChange,
  });

  const [draft, setDraft] = useState("");
  const [confirmClear, setConfirmClear] = useState(false);

  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const transcriptRef = useRef<HTMLDivElement>(null);
  const providerButtonsRef = useRef<Array<HTMLButtonElement | null>>([]);
  const isNearBottomRef = useRef(true);

  const activeProviderMeta = AI_PROVIDER_META[provider];

  const handleOpenChange = useCallback(
    (nextOpen: boolean) => {
      if (!nextOpen) {
        setConfirmClear(false);
        if (isBusy) {
          stopGeneration();
        }
      }
      onOpenChange(nextOpen);
    },
    [isBusy, onOpenChange, stopGeneration],
  );

  // Auto-size the multiline composer up to 120px.
  useEffect(() => {
    const node = textareaRef.current;
    if (!node) return;
    node.style.height = "auto";
    node.style.height = `${Math.min(node.scrollHeight, 120)}px`;
  }, [draft, open]);

  // Keep transcript pinned to bottom while streaming unless the visitor scrolled up.
  useEffect(() => {
    const node = transcriptRef.current;
    if (!node || !isNearBottomRef.current) return;
    node.scrollTop = node.scrollHeight;
  }, [messages, status, error]);

  // Focus composer shortly after opening the modal on desktop/keyboard activation.
  useEffect(() => {
    if (!open) return;
    const frameId = window.requestAnimationFrame(() => {
      textareaRef.current?.focus();
    });
    return () => window.cancelAnimationFrame(frameId);
  }, [open]);

  const handleTranscriptScroll = useCallback(() => {
    const node = transcriptRef.current;
    if (!node) return;
    const distanceFromBottom =
      node.scrollHeight - node.scrollTop - node.clientHeight;
    isNearBottomRef.current = distanceFromBottom < 72;
  }, []);

  const handleSubmit = useCallback(() => {
    const trimmed = draft.trim();
    if (!trimmed || isBusy) return;
    setDraft("");
    setConfirmClear(false);
    isNearBottomRef.current = true;
    void sendMessage(trimmed);
  }, [draft, isBusy, sendMessage]);

  const handleStarterPrompt = useCallback(
    (promptText: string) => {
      if (isBusy) return;
      setConfirmClear(false);
      isNearBottomRef.current = true;
      void sendMessage(promptText);
    },
    [isBusy, sendMessage],
  );

  const handleComposerKeyDown = useCallback(
    (event: KeyboardEvent<HTMLTextAreaElement>) => {
      if (
        event.key === "Enter" &&
        !event.shiftKey &&
        !event.nativeEvent.isComposing
      ) {
        event.preventDefault();
        handleSubmit();
      }
    },
    [handleSubmit],
  );

  const handleProviderKeyDown = useCallback(
    (event: KeyboardEvent<HTMLButtonElement>, currentIndex: number) => {
      const total = AI_PROVIDER_LIST.length;
      let nextIndex: number | null = null;

      if (event.key === "ArrowRight" || event.key === "ArrowDown") {
        nextIndex = (currentIndex + 1) % total;
      } else if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
        nextIndex = (currentIndex - 1 + total) % total;
      } else if (event.key === "Home") {
        nextIndex = 0;
      } else if (event.key === "End") {
        nextIndex = total - 1;
      }

      if (nextIndex === null) return;
      event.preventDefault();
      const target = AI_PROVIDER_LIST[nextIndex];
      setProvider(target.id);
      providerButtonsRef.current[nextIndex]?.focus();
    },
    [setProvider],
  );

  const handleConfirmClear = useCallback(() => {
    clearConversation();
    setConfirmClear(false);
    textareaRef.current?.focus();
  }, [clearConversation]);

  const lastMessage =
    messages.length > 0 ? messages[messages.length - 1] : null;
  const isWaitingForFirstToken =
    status === "submitting" ||
    (status === "streaming" && lastMessage?.role !== "assistant");

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent
        onOpenAutoFocus={(event) => {
          event.preventDefault();
          textareaRef.current?.focus();
        }}
        className="flex h-[min(90dvh,46rem)] max-h-[calc(100dvh-1.5rem)] w-[calc(100%-1.5rem)] max-w-2xl flex-col gap-0 overflow-hidden p-0 sm:h-[min(86dvh,46rem)] sm:max-h-[calc(100dvh-3rem)] sm:w-[calc(100%-2rem)] sm:p-0"
      >
        <DialogHeader className="shrink-0 space-y-1 border-b border-dashed border-border px-4 py-3.5 pr-12 sm:px-6 sm:py-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <DialogTitle className="text-base font-medium tracking-tight text-foreground">
                Portfolio assistant
              </DialogTitle>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-secondary px-2 py-0.5 font-mono text-[11px] text-muted-foreground ring-1 ring-inset ring-border">
                <AIProviderIcon provider={provider} className="size-3" />
                <span>{activeProviderMeta.label}</span>
              </span>
            </div>

            {messages.length > 0 ? (
              confirmClear ? (
                <div className="flex items-center gap-1.5">
                  <Button
                    type="button"
                    variant="destructive"
                    size="xs"
                    onClick={handleConfirmClear}
                    aria-label="Confirm clear conversation"
                  >
                    Clear chat
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="xs"
                    onClick={() => setConfirmClear(false)}
                    aria-label="Cancel clear conversation"
                  >
                    Cancel
                  </Button>
                </div>
              ) : (
                <Button
                  type="button"
                  variant="ghost"
                  size="xs"
                  onClick={() => setConfirmClear(true)}
                  aria-label="Clear conversation"
                  className="text-muted-foreground hover:text-foreground"
                >
                  <Trash2 aria-hidden="true" className="size-3.5" />
                  <span>Clear</span>
                </Button>
              )
            ) : null}
          </div>

          <DialogDescription className="text-xs leading-snug text-muted-foreground sm:text-sm">
            Ask about Suman Dey&apos;s projects, architecture, internship, and
            technical stack
          </DialogDescription>
        </DialogHeader>

        <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-dashed border-border px-4 py-2 sm:px-6">
          <div
            role="radiogroup"
            aria-label="Select AI provider"
            className="grid w-full grid-cols-4 gap-1 sm:inline-flex sm:w-auto sm:items-center"
          >
            {AI_PROVIDER_LIST.map((item, index) => {
              const selected = item.id === provider;
              return (
                <button
                  key={item.id}
                  ref={(node) => {
                    providerButtonsRef.current[index] = node;
                  }}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  tabIndex={selected ? 0 : -1}
                  onClick={() => setProvider(item.id)}
                  onKeyDown={(event) => handleProviderKeyDown(event, index)}
                  className={cn(
                    "inline-flex min-h-9 cursor-pointer items-center justify-center gap-1.5 rounded-lg px-2.5 text-xs font-medium transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring sm:min-h-8 sm:px-3",
                    selected
                      ? "bg-secondary text-foreground ring-1 ring-inset ring-border"
                      : "text-muted-foreground hover:bg-muted/60 hover:text-foreground",
                  )}
                >
                  <AIProviderIcon provider={item.id} className="size-3.5" />
                  <span>{item.shortLabel}</span>
                </button>
              );
            })}
          </div>

          <span className="hidden font-mono text-[11px] tabular-nums text-muted-foreground sm:inline">
            {messages.length > 0
              ? `${messages.length} ${messages.length === 1 ? "message" : "messages"}`
              : "Session only"}
          </span>
        </div>

        <div
          ref={transcriptRef}
          onScroll={handleTranscriptScroll}
          role="region"
          tabIndex={0}
          aria-label="Conversation transcript"
          className="min-h-0 flex-1 overflow-y-auto px-4 py-4 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-ring sm:px-6 sm:py-5"
        >
          {messages.length === 0 ? (
            <div className="flex h-full flex-col justify-between gap-6">
              <div className="max-w-lg space-y-2 pt-1">
                <p className="text-sm font-medium text-foreground">
                  Grounded in verified portfolio data
                </p>
                <p className="text-sm leading-relaxed text-muted-foreground">
                  Switch between Gemini, OpenAI, Claude, and Grok at any point
                  without losing context. Conversation history stays in memory
                  for this session and resets when you refresh.
                </p>
              </div>

              <div className="space-y-2">
                <p className="font-mono text-[11px] text-muted-foreground">
                  Suggested questions
                </p>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {STARTER_PROMPTS.map((starter) => (
                    <button
                      key={starter.label}
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleStarterPrompt(starter.prompt)}
                      className="group flex cursor-pointer flex-col items-start gap-1 rounded-lg bg-card p-3 text-left ring-1 ring-inset ring-border transition-colors duration-150 hover:bg-muted/50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:pointer-events-none disabled:opacity-50"
                    >
                      <span className="text-xs font-medium text-foreground">
                        {starter.label}
                      </span>
                      <span className="line-clamp-2 text-xs leading-relaxed text-muted-foreground">
                        {starter.prompt}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-5">
              {messages.map((message, index) => {
                const isLast = index === messages.length - 1;
                const isActiveStreaming =
                  isLast &&
                  message.role === "assistant" &&
                  status === "streaming";
                return (
                  <MessageRow
                    key={message.id}
                    message={message}
                    isActiveStreaming={isActiveStreaming}
                  />
                );
              })}

              {isWaitingForFirstToken ? (
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <AIProviderIcon provider={provider} className="size-3.5" />
                  <span className="font-mono text-[11px]">
                    Thinking with {activeProviderMeta.label}
                  </span>
                  <span
                    aria-hidden="true"
                    className="inline-block size-1.5 rounded-full bg-muted-foreground/70 animate-pulse motion-reduce:animate-none"
                  />
                </div>
              ) : null}

              {!error && canRetry ? (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-muted/40 px-3.5 py-2.5 text-xs text-muted-foreground ring-1 ring-inset ring-border">
                  <span>Ready to send your last message with {activeProviderMeta.label}</span>
                  <Button
                    type="button"
                    variant="outline"
                    size="xs"
                    onClick={() => void retryLast()}
                    aria-label={`Send last message with ${activeProviderMeta.label}`}
                    className="shrink-0 bg-background text-foreground"
                  >
                    <RotateCcw aria-hidden="true" className="size-3" />
                    <span>Send with {activeProviderMeta.label}</span>
                  </Button>
                </div>
              ) : null}

              {error ? (
                <div
                  role="alert"
                  className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-destructive/10 px-3.5 py-2.5 text-xs text-destructive ring-1 ring-inset ring-destructive/20"
                >
                  <div className="flex min-w-0 flex-1 items-start gap-2">
                    <AlertCircle
                      aria-hidden="true"
                      className="mt-0.5 size-4 shrink-0"
                    />
                    <span className="leading-relaxed">{error}</span>
                  </div>
                  {canRetry ? (
                    <Button
                      type="button"
                      variant="outline"
                      size="xs"
                      onClick={() => void retryLast()}
                      aria-label={`Retry with ${activeProviderMeta.label}`}
                      className="shrink-0 bg-background text-foreground"
                    >
                      <RotateCcw aria-hidden="true" className="size-3" />
                      <span>Retry</span>
                    </Button>
                  ) : null}
                </div>
              ) : null}
            </div>
          )}
        </div>

        <div className="sr-only" role="status" aria-live="polite" aria-atomic="true">
          {statusAnnouncement}
        </div>

        <form
          onSubmit={(event) => {
            event.preventDefault();
            handleSubmit();
          }}
          className="shrink-0 border-t border-dashed border-border bg-background px-4 py-3 sm:px-6 sm:py-3.5"
        >
          <div className="flex items-end gap-2 rounded-lg bg-muted/30 p-2 ring-1 ring-inset ring-border transition-colors focus-within:ring-2 focus-within:ring-ring">
            <textarea
              ref={textareaRef}
              rows={1}
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              onKeyDown={handleComposerKeyDown}
              placeholder={`Ask ${activeProviderMeta.label} about Suman's work`}
              aria-label="Message the portfolio assistant"
              disabled={isBusy}
              className="max-h-30 min-h-9 flex-1 resize-none bg-transparent px-1.5 py-1.5 text-sm leading-relaxed text-foreground placeholder:text-muted-foreground focus:outline-none disabled:cursor-not-allowed disabled:opacity-60"
            />

            {isBusy ? (
              <Button
                type="button"
                variant="outline"
                size="icon-lg"
                onClick={stopGeneration}
                aria-label="Stop generating"
                className="shrink-0 rounded-lg"
              >
                <Square aria-hidden="true" className="size-3.5 fill-current" />
              </Button>
            ) : (
              <Button
                type="submit"
                variant="default"
                size="icon-lg"
                disabled={draft.trim().length === 0}
                aria-label="Send message"
                className="shrink-0 rounded-lg"
              >
                <ArrowUp aria-hidden="true" className="size-4" />
              </Button>
            )}
          </div>

          <div className="mt-2 hidden items-center justify-between font-mono text-[11px] text-muted-foreground sm:flex">
            <span>Enter to send, Shift+Enter for new line</span>
            <span>History clears on refresh</span>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
