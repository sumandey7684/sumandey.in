import { NextResponse } from "next/server";
import { streamPortfolioChat } from "@/lib/ai/providers";
import {
  getClientIp,
  portfolioChatRateLimiter,
} from "@/lib/ai/rate-limit";
import { AIProviderError } from "@/lib/ai/sse";
import { validateChatRequest } from "@/lib/ai/validation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_BODY_BYTES = 64 * 1024;

function jsonError(
  status: number,
  code: string,
  error: string,
  extraHeaders?: Record<string, string>,
): NextResponse {
  return NextResponse.json(
    { error, code },
    {
      status,
      headers: {
        "Cache-Control": "no-store",
        "X-Content-Type-Options": "nosniff",
        ...extraHeaders,
      },
    },
  );
}

export async function POST(request: Request): Promise<Response> {
  const ip = getClientIp(request);
  const rateLimit = portfolioChatRateLimiter.check(ip);

  if (!rateLimit.allowed) {
    return jsonError(
      429,
      "rate_limited",
      "Too many requests. Please wait a moment before sending another message.",
      {
        "Retry-After": String(rateLimit.retryAfterSeconds),
        "X-RateLimit-Remaining": "0",
      },
    );
  }

  const contentType = request.headers.get("content-type") ?? "";
  if (!contentType.toLowerCase().includes("application/json")) {
    return jsonError(
      415,
      "invalid_request",
      "Content-Type must be application/json.",
    );
  }

  let rawText: string;
  try {
    rawText = await request.text();
  } catch {
    return jsonError(400, "invalid_request", "Unable to read request body.");
  }

  if (Buffer.byteLength(rawText, "utf8") > MAX_BODY_BYTES) {
    return jsonError(
      413,
      "invalid_request",
      "Request payload exceeds the maximum allowed size.",
    );
  }

  let parsedBody: unknown;
  try {
    parsedBody = JSON.parse(rawText);
  } catch {
    return jsonError(
      400,
      "invalid_request",
      "Request body must be valid JSON.",
    );
  }

  const validation = validateChatRequest(parsedBody);
  if (!validation.ok) {
    return jsonError(400, "invalid_request", validation.error);
  }

  try {
    const { stream, provider } = await streamPortfolioChat({
      provider: validation.data.provider,
      messages: validation.data.messages,
      requestSignal: request.signal,
    });

    return new Response(stream, {
      status: 200,
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Cache-Control": "no-store, no-transform",
        "X-Content-Type-Options": "nosniff",
        "X-AI-Provider": provider,
        "X-RateLimit-Remaining": String(rateLimit.remaining),
      },
    });
  } catch (error) {
    if (request.signal.aborted) {
      return new Response(null, { status: 499 });
    }

    if (error instanceof AIProviderError) {
      return jsonError(error.status, error.code, error.message);
    }

    return jsonError(
      502,
      "upstream_error",
      "The selected AI provider could not complete the request. Please try again or switch providers.",
    );
  }
}
