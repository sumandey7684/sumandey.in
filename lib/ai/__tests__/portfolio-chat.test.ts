import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { getPortfolioSystemPrompt } from "@/lib/ai/prompt";
import {
  DEFAULT_GEMINI_MODEL,
  streamGeminiChat,
} from "@/lib/ai/providers/gemini";
import {
  resolveProviderApiKey,
  resolveProviderModel,
} from "@/lib/ai/providers/index";
import { createRateLimiter, getClientIp } from "@/lib/ai/rate-limit";
import {
  AIProviderError,
  createTextStreamResponse,
  DEFAULT_MAX_OUTPUT_TOKENS,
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
  it("accepts valid multi-turn requests for gemini and defaults omitted provider to gemini", () => {
    const explicit = validateChatRequest({
      provider: "gemini",
      messages: [
        { role: "user", content: "Tell me about AstraDB" },
        { role: "assistant", content: "AstraDB is a C++17 vector database." },
        { role: "user", content: "Is it deployed?" },
      ],
    });
    assert.equal(explicit.ok, true);
    if (explicit.ok) {
      assert.equal(explicit.data.provider, "gemini");
      assert.equal(explicit.data.messages.length, 3);
    }

    const omitted = validateChatRequest({
      messages: [{ role: "user", content: "Summarize Suman's stack" }],
    });
    assert.equal(omitted.ok, true);
    if (omitted.ok) {
      assert.equal(omitted.data.provider, "gemini");
    }
  });

  it("rejects unsupported providers (openai, claude, grok, unknown), empty messages, trailing assistant, and oversized payloads", () => {
    for (const unsupported of ["openai", "claude", "grok", "unknown"]) {
      assert.equal(
        validateChatRequest({
          provider: unsupported,
          messages: [{ role: "user", content: "hi" }],
        }).ok,
        false,
      );
    }

    assert.equal(
      validateChatRequest({ provider: "gemini", messages: [] }).ok,
      false,
    );

    assert.equal(
      validateChatRequest({
        provider: "gemini",
        messages: [
          { role: "user", content: "hi" },
          { role: "assistant", content: "hello" },
        ],
      }).ok,
      false,
    );

    assert.equal(
      validateChatRequest({
        provider: "gemini",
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
      ": keep-alive\r\nevent: message\r\ndata: {\"a\":",
      "1}\r\n\r\ndata: hello\n\n",
    ]);
    assert.ok(res.body);
    const events = [];
    for await (const evt of iterateSseEvents(res.body)) {
      events.push(evt);
    }
    assert.deepEqual(events, [
      { event: "message", data: '{"a":1}' },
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

describe("Gemini provider config helpers", () => {
  it("returns 503 AIProviderError when GEMINI_API_KEY is missing", () => {
    assert.throws(
      () => resolveProviderApiKey("gemini", {}),
      (err: unknown) =>
        err instanceof AIProviderError &&
        err.status === 503 &&
        err.code === "provider_unconfigured",
    );
  });

  it("uses verified Gemini default and respects GEMINI_MODEL override", () => {
    assert.equal(resolveProviderModel("gemini", {}), DEFAULT_GEMINI_MODEL);
    assert.equal(
      resolveProviderModel("gemini", { GEMINI_MODEL: "gemini-2.5-flash" }),
      "gemini-2.5-flash",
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

describe("Gemini streaming adapter", () => {
  const sampleHistory = [
    { role: "user" as const, content: "Hi" },
    { role: "assistant" as const, content: "Hello!" },
    { role: "user" as const, content: "Tell me about PDFly" },
  ];

  it("streams Gemini SSE text deltas, skips thought parts, and maps upstream 401 safely", async () => {
    let capturedUrl = "";
    let capturedInit: RequestInit | undefined;

    const mockFetch: typeof fetch = async (input, init) => {
      capturedUrl = String(input);
      capturedInit = init;
      return makeSseResponse([
        'data: {"candidates":[{"content":{"parts":[{"text":"thinking...","thought":true}]}}]}\n\n',
        'data: {"candidates":[{"content":{"parts":[{"text":"PDFly is "}]}}]}\n\n',
        'data: {"candidates":[{"content":{"parts":[{"text":"deployed."}]},"finishReason":"STOP"}]}\n\n',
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
    assert.equal(parsedBody.generationConfig.maxOutputTokens, 4096);

    const errorFetch: typeof fetch = async () =>
      new Response("invalid secret test-gemini-key", { status: 401 });

    await assert.rejects(
      () =>
        streamGeminiChat({
          apiKey: "test-gemini-key",
          systemPrompt: "SYSTEM",
          messages: sampleHistory,
          fetchImpl: errorFetch,
        }),
      (err: unknown) =>
        err instanceof AIProviderError &&
        err.status === 502 &&
        err.code === "upstream_auth" &&
        !err.message.includes("test-gemini-key"),
    );
  });

  it("preserves partial text and reports MAX_TOKENS", async () => {
    const gen = await streamGeminiChat({
      apiKey: "test-gemini-key",
      systemPrompt: "SYSTEM",
      messages: sampleHistory,
      fetchImpl: async () =>
        makeSseResponse([
          'data: {"candidates":[{"content":{"parts":[{"text":"RailGaadi and PDFly"}]}}]}\n\n',
          'data: {"candidates":[{"finishReason":"MAX_TOKENS"}]}\n\n',
        ]),
    });

    await assert.rejects(
      () => collect(gen),
      (err: unknown) =>
        err instanceof AIProviderError && err.code === "max_tokens",
    );

    const partials: string[] = [];
    const secondGen = await streamGeminiChat({
      apiKey: "test-gemini-key",
      systemPrompt: "SYSTEM",
      messages: sampleHistory,
      fetchImpl: async () =>
        makeSseResponse([
          'data: {"candidates":[{"content":{"parts":[{"text":"RailGaadi and PDFly"}]}}]}\n\n',
          'data: {"candidates":[{"finishReason":"MAX_TOKENS"}]}\n\n',
        ]),
    });
    try {
      for await (const chunk of secondGen) partials.push(chunk);
    } catch (error) {
      assert.ok(error instanceof AIProviderError);
    }
    assert.equal(partials.join(""), "RailGaadi and PDFly");
  });

  it("rejects unexpected and missing finish reasons", async () => {
    for (const finishReason of ["SAFETY", undefined]) {
      const gen = await streamGeminiChat({
        apiKey: "test-gemini-key",
        systemPrompt: "SYSTEM",
        messages: sampleHistory,
        fetchImpl: async () =>
          makeSseResponse([
            `data: {"candidates":[${finishReason ? `{"finishReason":"${finishReason}"}` : "{}"}]}\n\n`,
          ]),
      });
      await assert.rejects(
        () => collect(gen),
        (err: unknown) =>
          err instanceof AIProviderError && err.code === "upstream_error",
      );
    }
  });

  it("uses the 4096-token default and emits terminal stream markers", async () => {
    assert.equal(DEFAULT_MAX_OUTPUT_TOKENS, 4096);

    async function* maxTokensChunks() {
      yield "partial answer";
      throw new AIProviderError({
        message: "incomplete",
        status: 200,
        code: "max_tokens",
        provider: "gemini",
      });
    }

    const response = createTextStreamResponse(maxTokensChunks());
    assert.equal(
      await new Response(response).text(),
      "partial answer\u001e__PORTFOLIO_AI_STATUS__:max_tokens\u001f",
    );

    async function* normalChunks() {
      yield "complete";
    }
    assert.equal(
      await new Response(createTextStreamResponse(normalChunks())).text(),
      "complete",
    );

    async function* timeoutChunks() {
      yield "partial";
      throw new DOMException("timed out", "TimeoutError");
    }
    assert.equal(
      await new Response(createTextStreamResponse(timeoutChunks())).text(),
      "partial\u001e__PORTFOLIO_AI_STATUS__:error:Gemini timed out while responding. Please try again.\u001f",
    );

    async function* upstreamChunks() {
      yield "partial";
      throw new AIProviderError({
        message: "Gemini upstream failed",
        status: 502,
        code: "upstream_error",
        provider: "gemini",
      });
    }
    assert.equal(
      await new Response(createTextStreamResponse(upstreamChunks())).text(),
      "partial\u001e__PORTFOLIO_AI_STATUS__:error:Gemini upstream failed\u001f",
    );

    async function* abortedChunks() {
      yield "partial";
      throw new DOMException("aborted", "AbortError");
    }
    assert.equal(
      await new Response(createTextStreamResponse(abortedChunks())).text(),
      "partial",
    );
  });
});
