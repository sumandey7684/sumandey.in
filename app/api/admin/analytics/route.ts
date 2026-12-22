import { NextResponse, type NextRequest } from "next/server";
import { getAnalyticsAuthResponse } from "@/lib/analytics/auth";
import {
  AnalyticsConfigurationError,
  getAnalyticsSnapshot,
  isAnalyticsRange,
  VercelAnalyticsError,
} from "@/lib/analytics/vercel";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function errorResponse(
  status: number,
  error: string,
  retryAfter?: string,
) {
  const headers: Record<string, string> = {
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff",
  };
  if (retryAfter) headers["Retry-After"] = retryAfter;

  return NextResponse.json({ error }, { status, headers });
}

export async function GET(request: NextRequest) {
  const authResponse = await getAnalyticsAuthResponse(request);
  if (authResponse) return authResponse;

  const requestedRange = request.nextUrl.searchParams.get("range") ?? "7";
  if (!isAnalyticsRange(requestedRange)) {
    return errorResponse(400, "Range must be 7 or 30 days.");
  }

  try {
    const data = await getAnalyticsSnapshot(Number(requestedRange) as 7 | 30);
    return NextResponse.json(data, {
      headers: {
        "Cache-Control": "private, max-age=60, stale-while-revalidate=60",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    if (error instanceof AnalyticsConfigurationError) {
      return errorResponse(503, "Analytics is not configured.");
    }

    if (error instanceof VercelAnalyticsError) {
      if (error.status === 429) {
        return errorResponse(
          429,
          "Analytics is temporarily rate limited.",
          error.retryAfter,
        );
      }

      if (error.status === 401 || error.status === 403) {
        return errorResponse(502, "Analytics provider authorization failed.");
      }

      return errorResponse(502, "Analytics provider is unavailable.");
    }

    return errorResponse(502, "Analytics provider is unavailable.");
  }
}
