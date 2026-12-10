import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  ANTHROPIC_API_VERSION,
  DEFAULT_CLAUDE_MODEL,
  streamClaudeChat,
} from "@/lib/ai/providers/claude";
import {
  DEFAULT_GEMINI_MODEL,
  streamGeminiChat,
} from "@/lib/ai/providers/gemini";
import { DEFAULT_GROK_MODEL, streamGrokChat } from "@/lib/ai/providers/grok";
import {
  resolveProviderApiKey,
  resolveProviderModel,
} from "@/lib/ai/providers/index";
import { getPortfolioSystemPrompt } from "@/lib/ai/prompt";
import {
  DEFAULT_OPENAI_MODEL,
  streamOpenAIChat,
} from "@/lib/ai/providers/openai";
import { createRateLimiter, getClientIp } from "@/lib/ai/rate-limit";
import {
  AIProviderError,
  iterateSseEvents,
  normalizeConversationMessages,
} from "@/lib/ai/sse";
import {
  MAX_MESSAGE_LENGTH,
  MAX_MESSAGES_PER_REQUEST,
  validateChatRequest,
} from "@/lib/ai/validation";

function makeSseResponse(chunks: string[], status = 200): Response {
  const encoder = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      for (const chunk of chunks) {
        controller.enqueue(encoder.encode(chunk));
      }
      controller.close();
    },
  });
  return new Response(stream, {
    status,
    headers: { "Content-Type": "text/event-stream" },
  });
}

async function collect(generator: AsyncIterable<string>): Promise<string> {
  let out = "";
  for await (const chunk of generator) {
    out += chunk;
  }
  return out;
}

describe("validateChatRequest", () => {
  it("accepts valid multi-turn requests for all four providers", () => {
    for (const provider of ["gemini", "openai", "claude", "grok"] as const) {
      const result = validateChatRequest({
        provider,
        messages: [
          { role: "user", content: "Tell me about AstraDB" },
          { role: "assistant", content: "AstraDB is a C++17 vector database." },
          { role: "user", content: "Is it deployed?" },
        ],
      });
      assert.equal(result.ok, true);
      if (result.ok) {
        assert.equal(result.data.provider, provider);
        assert.equal(result.data.messages.length, 3);
      }
    }
  });

  it("rejects invalid provider, empty messages, trailing assistant, and oversized payloads", () => {
    assert.equal(
      validateChatRequest({
        provider: "unknown",
        messages: [{ role: "user", content: "hi" }],
      }).ok,
      false,
    );

    assert.equal(
      validateChatRequest({ provider: "openai", messages: [] }).ok,
      false,
    );

    assert.equal(
      validateChatRequest({
        provider: "claude",
        messages: [
          { role: "user", content: "hi" },
          { role: "assistant", content: "hello" },
        ],
      }).ok,
      false,
    );

    assert.equal(
      validateChatRequest({
        provider: "grok",
        messages: [{ role: "user", content: "a".repeat(MAX_MESSAGE_LENGTH + 1) }],
      }).ok,
      false,
    );

    const tooMany = Array.from({ length: MAX_MESSAGES_PER_REQUEST + 1 }, () => ({
      role: "user",
      content: "hi",
    }));
    assert.equal(
      validateChatRequest({ provider: "gemini", messages: tooMany }).ok,
      false,
    );
  });
});

describe("normalizeConversationMessages & SSE parser", () => {
  it("drops leading assistant messages and merges consecutive same-role messages", () => {
    const normalized = normalizeConversationMessages([
      { role: "assistant", content: "Welcome" },
      { role: "user", content: "First" },
      { role: "user", content: "Second" },
      { role: "assistant", content: "Answer A" },
      { role: "assistant", content: "Answer B" },
      { role: "user", content: "Follow-up" },
    ]);

    assert.deepEqual(normalized, [
      { role: "user", content: "First\n\nSecond" },
      { role: "assistant", content: "Answer A\n\nAnswer B" },
      { role: "user", content: "Follow-up" },
    ]);
  });

  it("parses SSE events across split chunk boundaries and CRLF line endings", async () => {
    const res = makeSseResponse([
      ": keep-alive\r\nevent: content_block_delta\r\ndata: {\"a\":",
      "1}\r\n\r\ndata: hello\n\n",
    ]);
    assert.ok(res.body);
    const events = [];
    for await (const evt of iterateSseEvents(res.body)) {
      events.push(evt);
    }
    assert.deepEqual(events, [
      { event: "content_block_delta", data: '{"a":1}' },
      { event: "message", data: "hello" },
    ]);
  });
});

describe("createRateLimiter & getClientIp", () => {
  it("enforces sliding window limits and resets once window elapses", () => {
    const limiter = createRateLimiter({ limit: 2, windowMs: 10_000 });
    assert.equal(limiter.check("1.2.3.4", 1_000).allowed, true);
    assert.equal(limiter.check("1.2.3.4", 2_000).allowed, true);

    const blocked = limiter.check("1.2.3.4", 3_000);
    assert.equal(blocked.allowed, false);
    assert.equal(blocked.retryAfterSeconds, 8);

    const allowedAgain = limiter.check("1.2.3.4", 11_001);
    assert.equal(allowedAgain.allowed, true);
  });

  it("extracts first IP from x-forwarded-for or x-real-ip", () => {
    const req1 = new Request("http://localhost/api/portfolio-chat", {
      headers: { "x-forwarded-for": "203.0.113.10, 10.0.0.1" },
    });
    assert.equal(getClientIp(req1), "203.0.113.10");

    const req2 = new Request("http://localhost/api/portfolio-chat", {
      headers: { "x-real-ip": "198.51.100.5" },
    });
    assert.equal(getClientIp(req2), "198.51.100.5");
  });
});

describe("Provider config helpers", () => {
  it("returns 503 AIProviderError when a provider key is missing", () => {
    assert.throws(
      () => resolveProviderApiKey("gemini", {}),
      (err: unknown) =>
        err instanceof AIProviderError &&
        err.status === 503 &&
        err.code === "provider_unconfigured",
    );
  });

  it("uses verified defaults and respects model env overrides", () => {
    assert.equal(resolveProviderModel("gemini", {}), DEFAULT_GEMINI_MODEL);
    assert.equal(resolveProviderModel("openai", {}), DEFAULT_OPENAI_MODEL);
    assert.equal(resolveProviderModel("claude", {}), DEFAULT_CLAUDE_MODEL);
    assert.equal(resolveProviderModel("grok", {}), DEFAULT_GROK_MODEL);
    assert.equal(
      resolveProviderModel("openai", { OPENAI_MODEL: "gpt-6-luna" }),
      "gpt-6-luna",
    );
  });

  it("builds a grounded system prompt containing all nine projects", () => {
    const prompt = getPortfolioSystemPrompt();
    for (const title of [
      "AstraDB",
      "MeshPay",
      "DeepTrace",
      "Podcast Buddy",
      "RailGaadi",
      "PDFly",
      "ReadmeHub",
      "ChatWrapped",
      "Tale",
    ]) {
      assert.match(prompt, new RegExp(title));
    }
    assert.match(prompt, /Projects \(9 total\)/);
  });
});

describe("Isolated provider streaming adapters", () => {
  const sampleHistory = [
    { role: "user" as const, content: "Hi" },
    { role: "assistant" as const, content: "Hello!" },
    { role: "user" as const, content: "Tell me about PDFly" },
  ];

  it("streams Gemini SSE text deltas and skips thought parts", async () => {
    let capturedUrl = "";
    let capturedInit: RequestInit | undefined;

    const mockFetch: typeof fetch = async (input, init) => {
      capturedUrl = String(input);
      capturedInit = init;
      return makeSseResponse([
        'data: {"candidates":[{"content":{"parts":[{"text":"thinking...","thought":true}]}}]}\n\n',
        'data: {"candidates":[{"content":{"parts":[{"text":"PDFly is "}]}}]}\n\n',
        'data: {"candidates":[{"content":{"parts":[{"text":"deployed."}]}}]}\n\n',
      ]);
    };

    const gen = await streamGeminiChat({
      apiKey: "test-gemini-key",
      systemPrompt: "SYSTEM",
      messages: sampleHistory,
      fetchImpl: mockFetch,
    });

    assert.equal(await collect(gen), "PDFly is deployed.");
    assert.match(capturedUrl, /streamGenerateContent\?alt=sse$/);
    const headers = capturedInit?.headers as Record<string, string>;
    assert.equal(headers["x-goog-api-key"], "test-gemini-key");
    const parsedBody = JSON.parse(String(capturedInit?.body));
    assert.equal(parsedBody.contents[1].role, "model");
    assert.equal(parsedBody.system_instruction.parts[0].text, "SYSTEM");
  });

  it("streams OpenAI chat completion SSE deltas with max_completion_tokens", async () => {
    let capturedInit: RequestInit | undefined;

    const mockFetch: typeof fetch = async (_input, init) => {
      capturedInit = init;
      return makeSseResponse([
        'data: {"choices":[{"delta":{"role":"assistant"}}]}\n\n',
        'data: {"choices":[{"delta":{"content":"AstraDB "}}]}\n\n',
        'data: {"choices":[{"delta":{"content":"uses HNSW."}}]}\n\n',
        "data: [DONE]\n\n",
      ]);
    };

    const gen = await streamOpenAIChat({
      apiKey: "test-openai-key",
      systemPrompt: "SYSTEM",
      messages: sampleHistory,
      fetchImpl: mockFetch,
    });

    assert.equal(await collect(gen), "AstraDB uses HNSW.");
    const parsedBody = JSON.parse(String(capturedInit?.body));
    assert.equal(parsedBody.model, DEFAULT_OPENAI_MODEL);
    assert.equal(parsedBody.max_completion_tokens, 1024);
    assert.equal(parsedBody.messages[0].role, "system");
  });

  it("streams Claude Messages API text deltas and ignores thinking deltas", async () => {
    let capturedInit: RequestInit | undefined;

    const mockFetch: typeof fetch = async (_input, init) => {
      capturedInit = init;
      return makeSseResponse([
        'event: content_block_delta\ndata: {"type":"content_block_delta","index":0,"delta":{"type":"thinking_delta","thinking":"hidden"}}\n\n',
        'event: content_block_delta\ndata: {"type":"content_block_delta","index":1,"delta":{"type":"text_delta","text":"MeshPay "}}\n\n',
        'event: content_block_delta\ndata: {"type":"content_block_delta","index":1,"delta":{"type":"text_delta","text":"runs on Spring Boot."}}\n\n',
        'event: message_stop\ndata: {"type":"message_stop"}\n\n',
      ]);
    };

    const gen = await streamClaudeChat({
      apiKey: "test-claude-key",
      systemPrompt: "SYSTEM",
      messages: sampleHistory,
      fetchImpl: mockFetch,
    });

    assert.equal(await collect(gen), "MeshPay runs on Spring Boot.");
    const headers = capturedInit?.headers as Record<string, string>;
    assert.equal(headers.Authorization, "Bearer test-claude-key");
    assert.equal(headers["anthropic-version"], ANTHROPIC_API_VERSION);
  });

  it("streams Grok chat completion SSE deltas and maps upstream 401 safely", async () => {
    let capturedUrl = "";

    const mockFetch: typeof fetch = async (input) => {
      capturedUrl = String(input);
      return makeSseResponse([
        'data: {"choices":[{"delta":{"content":"RailGaadi "}}]}\n\n',
        'data: {"choices":[{"delta":{"content":"tracks Indian trains."}}]}\n\n',
        "data: [DONE]\n\n",
      ]);
    };

    const gen = await streamGrokChat({
      apiKey: "test-grok-key",
      systemPrompt: "SYSTEM",
      messages: sampleHistory,
      fetchImpl: mockFetch,
    });

    assert.equal(await collect(gen), "RailGaadi tracks Indian trains.");
    assert.equal(capturedUrl, "https://api.x.ai/v1/chat/completions");

    const errorFetch: typeof fetch = async () =>
      new Response("invalid secret test-grok-key", { status: 401 });

    await assert.rejects(
      () =>
        streamGrokChat({
          apiKey: "test-grok-key",
          systemPrompt: "SYSTEM",
          messages: sampleHistory,
          fetchImpl: errorFetch,
        }),
      (err: unknown) =>
        err instanceof AIProviderError &&
        err.status === 502 &&
        err.code === "upstream_auth" &&
        !err.message.includes("test-grok-key"),
    );
  });
});
