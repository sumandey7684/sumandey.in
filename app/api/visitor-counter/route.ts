import { NextResponse } from "next/server";
import { incrementVisitorCounter } from "@/lib/visitor-counter/database";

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

export async function POST(): Promise<Response> {
  try {
    const count = await incrementVisitorCounter();

    if (count === null) {
      return errorResponse(500, "Visitor counter is unavailable.");
    }

    const numericCount = Number(count);
    if (!Number.isSafeInteger(numericCount) || numericCount < 1) {
      return errorResponse(500, "Visitor counter is unavailable.");
    }

    return NextResponse.json(
      { success: true, count: numericCount },
      { status: 200, headers: responseHeaders },
    );
  } catch {
    return errorResponse(503, "Unable to record the visit.");
  }
}
