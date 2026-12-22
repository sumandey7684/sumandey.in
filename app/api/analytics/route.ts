import { NextResponse, type NextRequest } from "next/server";
import {
  readNeonAnalytics,
  readVisitorCounter,
} from "@/lib/visitor-counter/database";
import type { NeonAnalyticsSnapshot } from "@/lib/visitor-counter/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function isAnalyticsRange(value: string): value is "7" | "30" {
  return value === "7" || value === "30";
}

function errorResponse(status: number, error: string, retryAfter?: string) {
  const headers: Record<string, string> = {
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff",
  };
  if (retryAfter) headers["Retry-After"] = retryAfter;

  return NextResponse.json({ error }, { status, headers });
}

export async function GET(request: NextRequest) {
  const requestedRange = request.nextUrl.searchParams.get("range") ?? "7";
  if (!isAnalyticsRange(requestedRange)) {
    return errorResponse(400, "Range must be 7 or 30 days.");
  }

  try {
    const data = await readNeonAnalytics(Number(requestedRange) as 7 | 30);
    let lifetimeVisits: number | null = null;

    try {
      const rawCount = await readVisitorCounter();
      const numericCount = Number(rawCount);
      if (Number.isSafeInteger(numericCount) && numericCount >= 0) {
        lifetimeVisits = numericCount;
      }
    } catch {
      // Keep analytics available while showing the counter as unavailable.
    }

    const response: NeonAnalyticsSnapshot = { ...data, lifetimeVisits };
    return NextResponse.json(response, {
      headers: {
        "Cache-Control": "no-store, no-cache, max-age=0, must-revalidate",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return errorResponse(503, "Neon analytics are unavailable.");
  }
}
