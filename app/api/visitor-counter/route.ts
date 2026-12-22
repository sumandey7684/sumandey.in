import { createHash, randomUUID } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import {
  incrementVisitorCounter,
  recordVisitorEvent,
} from "@/lib/visitor-counter/database";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const responseHeaders = {
  "Cache-Control": "no-store, no-cache, max-age=0, must-revalidate",
  "X-Content-Type-Options": "nosniff",
};

function errorResponse(status: number, error: string) {
  return NextResponse.json(
    { success: false, error },
    { status, headers: responseHeaders },
  );
}

export async function POST(request: NextRequest): Promise<Response> {
  try {
    const existingVisitorId = request.cookies.get("portfolio_visitor_id")?.value;
    const visitorId =
      existingVisitorId && /^[a-f0-9-]{16,128}$/i.test(existingVisitorId)
        ? existingVisitorId
        : randomUUID();
    const visitorHash = createHash("sha256").update(visitorId).digest("hex");
    const count = await incrementVisitorCounter();

    if (count === null) {
      return errorResponse(500, "Visitor counter is unavailable.");
    }

    const numericCount = Number(count);
    if (!Number.isSafeInteger(numericCount) || numericCount < 1) {
      return errorResponse(500, "Visitor counter is unavailable.");
    }

    try {
      await recordVisitorEvent(visitorHash);
    } catch {
      // Analytics history must not break the existing counter response.
    }

    const response = NextResponse.json(
      { success: true, count: numericCount },
      { status: 200, headers: responseHeaders },
    );

    if (!existingVisitorId) {
      response.cookies.set("portfolio_visitor_id", visitorId, {
        httpOnly: true,
        maxAge: 60 * 60 * 24 * 365,
        path: "/",
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
      });
    }

    return response;
  } catch {
    return errorResponse(503, "Unable to record the visit.");
  }
}
