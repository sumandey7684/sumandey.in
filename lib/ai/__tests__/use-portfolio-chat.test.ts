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
import { validateChatRequest } from "@/lib/ai/validation";

const currentDir = path.dirname(fileURLToPath(import.meta.url));
const hookSourcePath = path.resolve(
  currentDir,
  "../../../components/ai/use-portfolio-chat.ts",
);

describe("use-portfolio-chat client helpers", () => {
  it("normalizes client messages into payloads accepted by P2 validateChatRequest across provider switches", () => {
    const clientHistory = [
      { id: "u1", role: "user" as const, content: "  Tell me about AstraDB  " },
      {
        id: "a1",
        role: "assistant" as const,
        content: "AstraDB is a C++17 vector search engine.",
        provider: "gemini" as const,
      },
      { id: "u2", role: "user" as const, content: "What stack does MeshPay use?" },
    ];

    const providerMessages = toProviderMessages(clientHistory);
    assert.deepEqual(providerMessages, [
      { role: "user", content: "Tell me about AstraDB" },
      { role: "assistant", content: "AstraDB is a C++17 vector search engine." },
      { role: "user", content: "What stack does MeshPay use?" },
    ]);

    for (const provider of ["gemini", "openai", "claude", "grok"] as const) {
      const validation = validateChatRequest({
        provider,
        messages: providerMessages,
      });
      assert.equal(validation.ok, true);
    }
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

    assert.equal(total, "AstraDB -> HNSW — Café");
    assert.equal(received.join(""), total);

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
    assert.equal(abortedResult, "First chunk ");
    assert.deepEqual(partial, ["First chunk "]);
  });

  it("extracts safe error messages from JSON responses and status fallbacks", async () => {
    const jsonResp = new Response(
      JSON.stringify({ error: "Claude is temporarily overloaded." }),
      { status: 503, headers: { "Content-Type": "application/json" } },
    );
    assert.equal(
      await readChatErrorMessage(jsonResp),
      "Claude is temporarily overloaded.",
    );

    const rateResp = new Response("Too many requests", { status: 429 });
    assert.match(await readChatErrorMessage(rateResp), /Too many requests/);
  });

  it("preserves prior history on retry while dropping only a trailing incomplete assistant turn", () => {
    const withTrailingUser = [
      { id: "u1", role: "user" as const, content: "First" },
      { id: "a1", role: "assistant" as const, content: "Reply 1", provider: "openai" as const },
      { id: "u2", role: "user" as const, content: "Second" },
    ];
    assert.equal(getRetryableConversation(withTrailingUser)?.length, 3);

    const withPartialAssistant = [
      ...withTrailingUser,
      { id: "a2", role: "assistant" as const, content: "Partial...", provider: "claude" as const },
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
