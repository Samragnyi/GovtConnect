import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { signSessionToken, verifySignedSessionToken } from "@/lib/crypto";
import { createSession, deleteSession, getUserBySessionId } from "@/lib/db";
import type { User, UserRole } from "@/lib/types";

export const SESSION_COOKIE_NAME = "gc_session";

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
  response.cookies.set(SESSION_COOKIE_NAME, signed, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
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
  response.cookies.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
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
