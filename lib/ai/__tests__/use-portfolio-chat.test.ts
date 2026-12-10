import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";
import { fileURLToPath } from "node:url";
import {
  consumePortfolioChatStream,
  getRetryableConversation,
  readChatErrorMessage,
  toProviderMessages,
} from "@/components/ai/use-portfolio-chat";
import { formatStreamStatusMarker } from "@/lib/ai/sse";
import { validateChatRequest } from "@/lib/ai/validation";

const currentDir = path.dirname(fileURLToPath(import.meta.url));
const hookSourcePath = path.resolve(
  currentDir,
  "../../../components/ai/use-portfolio-chat.ts",
);

describe("use-portfolio-chat client helpers", () => {
  it("normalizes client messages into payloads accepted by validateChatRequest for gemini", () => {
    const clientHistory = [
      { id: "u1", role: "user" as const, content: "  Tell me about AstraDB  " },
      {
        id: "a1",
        role: "assistant" as const,
        content: "AstraDB is a C++17 vector search engine.",
      },
      { id: "u2", role: "user" as const, content: "What stack does MeshPay use?" },
    ];

    const providerMessages = toProviderMessages(clientHistory);
    assert.deepEqual(providerMessages, [
      { role: "user", content: "Tell me about AstraDB" },
      { role: "assistant", content: "AstraDB is a C++17 vector search engine." },
      { role: "user", content: "What stack does MeshPay use?" },
    ]);

    const validation = validateChatRequest({
      provider: "gemini",
      messages: providerMessages,
    });
    assert.equal(validation.ok, true);
  });

  it("streams UTF-8 text chunks including split multi-byte characters and stops cleanly on abort", async () => {
    const fullBytes = new TextEncoder().encode("AstraDB -> HNSW — Café");
    const splitIndex = fullBytes.length - 1;

    const stream = new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(fullBytes.slice(0, 10));
        controller.enqueue(fullBytes.slice(10, splitIndex));
        controller.enqueue(fullBytes.slice(splitIndex));
        controller.close();
      },
    });

    const received: string[] = [];
    const total = await consumePortfolioChatStream(stream, (chunk) => {
      received.push(chunk);
    });

    assert.equal(total.text, "AstraDB -> HNSW — Café");
    assert.equal(total.finishReason, "stop");
    assert.equal(received.join(""), total.text);

    const abortController = new AbortController();
    const infiniteStream = new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(new TextEncoder().encode("First chunk "));
      },
    });

    const partial: string[] = [];
    const abortedResult = await consumePortfolioChatStream(
      infiniteStream,
      (chunk) => {
        partial.push(chunk);
        abortController.abort();
      },
      abortController.signal,
    );
    assert.equal(abortedResult.text, "First chunk ");
    assert.equal(abortedResult.finishReason, "aborted");
    assert.deepEqual(partial, ["First chunk "]);
  });

  it("strips a marker split across arbitrary chunks and preserves partial text", async () => {
    const marker = formatStreamStatusMarker("max_tokens");
    const source = new ReadableStream<Uint8Array>({
      start(controller) {
        const encoder = new TextEncoder();
        controller.enqueue(encoder.encode("RailGaadi and PDFly"));
        controller.enqueue(encoder.encode(marker.slice(0, 8)));
        controller.enqueue(encoder.encode(marker.slice(8, -1)));
        controller.enqueue(encoder.encode(marker.slice(-1)));
        controller.close();
      },
    });
    const received: string[] = [];
    const result = await consumePortfolioChatStream(source, (chunk) => {
      received.push(chunk);
    });
    assert.equal(result.text, "RailGaadi and PDFly");
    assert.equal(result.finishReason, "max_tokens");
    assert.equal(received.join(""), result.text);
    assert.equal(received.join("").includes("PORTFOLIO_AI_STATUS"), false);
  });

  it("preserves error-marker text and treats incomplete markers as normal text", async () => {
    const errorMarker = formatStreamStatusMarker("error", "Gemini upstream failed");
    const errorStream = new ReadableStream<Uint8Array>({
      start(controller) {
        const encoder = new TextEncoder();
        controller.enqueue(encoder.encode("partial" + errorMarker));
        controller.close();
      },
    });
    const errorResult = await consumePortfolioChatStream(errorStream, () => {});
    assert.equal(errorResult.text, "partial");
    assert.equal(errorResult.finishReason, "error");
    assert.equal(errorResult.errorMessage, "Gemini upstream failed");

    const incomplete = formatStreamStatusMarker("max_tokens").slice(0, -1);
    const incompleteStream = new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(new TextEncoder().encode("safe " + incomplete));
        controller.close();
      },
    });
    const incompleteResult = await consumePortfolioChatStream(
      incompleteStream,
      () => {},
    );
    assert.equal(incompleteResult.finishReason, "stop");
    assert.equal(incompleteResult.text, "safe " + incomplete);
  });

  it("extracts safe error messages from JSON responses and status fallbacks", async () => {
    const jsonResp = new Response(
      JSON.stringify({ error: "Gemini is temporarily rate limited." }),
      { status: 429, headers: { "Content-Type": "application/json" } },
    );
    assert.equal(
      await readChatErrorMessage(jsonResp),
      "Gemini is temporarily rate limited.",
    );

    const rateResp = new Response("Too many requests", { status: 429 });
    assert.match(await readChatErrorMessage(rateResp), /Too many requests/);
  });

  it("preserves prior history on retry while dropping only a trailing incomplete assistant turn", () => {
    const withTrailingUser = [
      { id: "u1", role: "user" as const, content: "First" },
      { id: "a1", role: "assistant" as const, content: "Reply 1" },
      { id: "u2", role: "user" as const, content: "Second" },
    ];
    assert.equal(getRetryableConversation(withTrailingUser)?.length, 3);

    const withPartialAssistant = [
      ...withTrailingUser,
      { id: "a2", role: "assistant" as const, content: "Partial..." },
    ];
    const retried = getRetryableConversation(withPartialAssistant);
    assert.equal(retried?.length, 3);
    assert.equal(retried?.[2].id, "u2");
  });

  it("uses no browser persistent storage APIs (session-only memory)", () => {
    const sourceWithoutComments = readFileSync(hookSourcePath, "utf8")
      .replace(/\/\*[\s\S]*?\*\//g, "")
      .replace(/\/\/.*$/gm, "");
    assert.equal(/\blocalStorage\b/.test(sourceWithoutComments), false);
    assert.equal(/\bsessionStorage\b/.test(sourceWithoutComments), false);
    assert.equal(/\bdocument\.cookie\b/.test(sourceWithoutComments), false);
  });
});
