import { NextResponse, type NextRequest } from "next/server";

const AUTH_REALM = "Private analytics";

function getConfiguredCredentials() {
  const username = process.env.ANALYTICS_DASHBOARD_USER;
  const password = process.env.ANALYTICS_DASHBOARD_PASSWORD;

  if (!username || !password) return null;
  return { username, password };
}

function unauthorizedResponse() {
  return new NextResponse("Authentication required.", {
    status: 401,
    headers: {
      "WWW-Authenticate": `Basic realm="${AUTH_REALM}", charset="UTF-8"`,
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

function configurationErrorResponse() {
  return NextResponse.json(
    { error: "Analytics authentication is not configured." },
    {
      status: 503,
      headers: {
        "Cache-Control": "no-store",
        "X-Content-Type-Options": "nosniff",
      },
    },
  );
}

function decodeBasicCredentials(encoded: string) {
  try {
    const binary = atob(encoded);
    const bytes = Uint8Array.from(binary, (character) => character.charCodeAt(0));
    const decoded = new TextDecoder().decode(bytes);
    const separator = decoded.indexOf(":");

    if (separator < 0) return null;

    return {
      username: decoded.slice(0, separator),
      password: decoded.slice(separator + 1),
    };
  } catch {
    return null;
  }
}

async function digest(value: string) {
  return new Uint8Array(
    await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value)),
  );
}

function constantTimeEqual(left: Uint8Array, right: Uint8Array) {
  if (left.length !== right.length) return false;

  let difference = 0;
  for (let index = 0; index < left.length; index += 1) {
    difference |= left[index] ^ right[index];
  }

  return difference === 0;
}

async function secretsMatch(left: string, right: string) {
  const [leftDigest, rightDigest] = await Promise.all([digest(left), digest(right)]);
  return constantTimeEqual(leftDigest, rightDigest);
}

export async function getAnalyticsAuthResponse(request: NextRequest) {
  const configured = getConfiguredCredentials();
  if (!configured) return configurationErrorResponse();

  const authorization = request.headers.get("authorization");
  if (!authorization) return unauthorizedResponse();

  const [scheme, encoded] = authorization.trim().split(/\s+/, 2);
  if (scheme?.toLowerCase() !== "basic" || !encoded) {
    return unauthorizedResponse();
  }

  const supplied = decodeBasicCredentials(encoded);
  if (!supplied) return unauthorizedResponse();

  const [usernameMatches, passwordMatches] = await Promise.all([
    secretsMatch(supplied.username, configured.username),
    secretsMatch(supplied.password, configured.password),
  ]);

  return usernameMatches && passwordMatches ? null : unauthorizedResponse();
}
