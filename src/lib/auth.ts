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
  const isHttps =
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
  allowedRoles?: UserRole[]
): Promise<{ user: User } | { errorResponse: NextResponse }> {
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
