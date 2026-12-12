import { cookies, headers } from "next/headers";
import { NextResponse } from "next/server";
import { signSessionToken, verifySignedSessionToken } from "@/lib/crypto";
import { createSession, deleteSession, getUserBySessionId } from "@/lib/db";
import type { User, UserRole } from "@/lib/types";

export const SESSION_COOKIE_NAME = "gc_session";

async function getCookieAttributes() {
  const headerStore = await headers();
  const forwardedProto = (headerStore.get("x-forwarded-proto") || "").toLowerCase();
  const origin = (headerStore.get("origin") || "").toLowerCase();
  const referer = (headerStore.get("referer") || "").toLowerCase();
  const isProdRuntime =
    process.env.APP_ENV === "production" ||
    process.env.VERCEL_ENV === "production";
  const isHttps =
    isProdRuntime ||
    forwardedProto.includes("https") ||
    origin.startsWith("https://") ||
    referer.startsWith("https://");

  if (isHttps) {
    return {
      httpOnly: true,
      sameSite: "none" as const,
      secure: true,
      partitioned: true,
      path: "/",
    };
  }

  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: false,
    path: "/",
  };
}

/**
 * Verifies Origin header against Host / X-Forwarded-Host on state-changing requests
 * to prevent cross-site request forgery when using cookie-based authentication.
 */
export async function verifySameOriginMutation(
  request: Request
): Promise<boolean> {
  const secFetchSite = request.headers.get("sec-fetch-site")?.trim().toLowerCase();
  if (secFetchSite === "cross-site") {
    return false;
  }

  const origin = request.headers.get("origin");
  if (!origin) return true; // Same-origin fetch/curl without explicit Origin header
  try {
    const originHost = new URL(origin).host.toLowerCase();
    const expectedHost = (
      request.headers.get("x-forwarded-host") ||
      request.headers.get("host") ||
      ""
    )
      .split(",")[0]
      .trim()
      .toLowerCase();

    if (!expectedHost) return true;
    return originHost === expectedHost;
  } catch {
    return false;
  }
}

export async function getCurrentUser(): Promise<User | null> {
  const cookieStore = await cookies();
  const raw = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!raw) return null;
  const sessionId = verifySignedSessionToken(raw);
  if (!sessionId) return null;
  return getUserBySessionId(sessionId);
}

export async function attachSessionCookie(
  response: NextResponse,
  userId: string
): Promise<void> {
  const session = createSession(userId);
  const signed = signSessionToken(session.id);
  const attrs = await getCookieAttributes();
  response.cookies.set(SESSION_COOKIE_NAME, signed, {
    ...attrs,
    maxAge: 60 * 60 * 24 * 7,
  });
}

export async function clearSessionCookie(response: NextResponse): Promise<void> {
  const cookieStore = await cookies();
  const raw = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (raw) {
    const sessionId = verifySignedSessionToken(raw);
    if (sessionId) {
      deleteSession(sessionId);
    }
  }
  const attrs = await getCookieAttributes();
  response.cookies.set(SESSION_COOKIE_NAME, "", {
    ...attrs,
    maxAge: 0,
  });
}

export async function requireApiUser(
  allowedRoles?: UserRole[],
  request?: Request
): Promise<{ user: User } | { errorResponse: NextResponse }> {
  if (request && ["POST", "PUT", "PATCH", "DELETE"].includes(request.method)) {
    const sameOrigin = await verifySameOriginMutation(request);
    if (!sameOrigin) {
      return {
        errorResponse: NextResponse.json(
          { error: "Cross-origin mutation rejected." },
          { status: 403 }
        ),
      };
    }
  }

  const user = await getCurrentUser();
  if (!user) {
    return {
      errorResponse: NextResponse.json(
        { error: "Authentication required. Please sign in to continue." },
        { status: 401 }
      ),
    };
  }
  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return {
      errorResponse: NextResponse.json(
        { error: "Insufficient permissions for this action." },
        { status: 403 }
      ),
    };
  }
  return { user };
}
