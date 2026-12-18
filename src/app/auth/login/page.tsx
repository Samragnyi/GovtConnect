"use client";

import React, { Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  CheckCircle2,
  KeyRound,
  Lock,
  LogIn,
} from "lucide-react";
import { useApp } from "@/components/AppProvider";
import { PasswordInput } from "@/components/PasswordInput";
import { parseAuthIdentifier } from "@/lib/validation";

type LoginMode = "password" | "forgot";

function LoginPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, authLoading, refreshAuth, notify } = useApp();

  const initialModeParam = searchParams.get("mode");
  const initialIdentifierParam = searchParams.get("identifier") || "";
  const safeNextParam = (() => {
    const raw = searchParams.get("next") || "";
    return raw.startsWith("/") && !raw.startsWith("//") && !raw.startsWith("/auth")
      ? raw
      : null;
  })();

  const [mode, setMode] = useState<LoginMode>(() =>
    initialModeParam === "forgot" ? "forgot" : "password"
  );
  const [identifier, setIdentifier] = useState(() => initialIdentifierParam);
  const [touchedId, setTouchedId] = useState(false);

  // Password login state
  const [password, setPassword] = useState("");

  // Forgot password state
  const [resetSent, setResetSent] = useState(false);
  const [resetCode, setResetCode] = useState("");
  const [resetPreviewCode, setResetPreviewCode] = useState<string | null>(null);
  const [resetInfoMsg, setResetInfoMsg] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [error, setError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");
  const [loading, setLoading] = useState(false);

  const parsedIdentifier = useMemo(
    () => parseAuthIdentifier(identifier),
    [identifier]
  );

  const identifierHint = useMemo(() => {
    if (!identifier.trim()) return null;
    if (parsedIdentifier.valid) {
      return parsedIdentifier.type === "email"
        ? `Email recognized: ${parsedIdentifier.normalized}`
        : `Mobile number recognized: ${parsedIdentifier.display}`;
    }
    if (touchedId) {
      return "Enter a valid email address (e.g. name@example.com) or 10-digit Indian mobile number.";
    }
    return null;
  }, [identifier, parsedIdentifier, touchedId]);

  const redirectAfterLogin = React.useCallback(
    (targetUser: {
      role?: string;
      onboarding_completed?: boolean;
    }) => {
      if (targetUser.role === "admin" || targetUser.role === "verifier") {
        router.replace("/admin");
      } else if (targetUser.onboarding_completed === false) {
        router.replace("/onboarding");
      } else if (safeNextParam) {
        router.replace(safeNextParam);
      } else {
        router.replace("/");
      }
    },
    [router, safeNextParam]
  );

  useEffect(() => {
    if (!authLoading && user) {
      redirectAfterLogin(user);
    }
  }, [authLoading, user, redirectAfterLogin]);

  if (!authLoading && user) {
    return (
      <div className="mx-auto max-w-lg px-4 py-16 text-center text-sm text-slate-600">
        Redirecting to your GovtConnect account...
      </div>
    );
  }

  function switchMode(nextMode: LoginMode) {
    setMode(nextMode);
    setError("");
    setSuccessMsg("");
    setResetSent(false);
    setResetCode("");
    setResetPreviewCode(null);
  }

  async function submitPasswordLogin(e: React.FormEvent) {
    e.preventDefault();
    if (loading) return;
    setTouchedId(true);
    setError("");
    setSuccessMsg("");

    if (!parsedIdentifier.valid) {
      setError("Please enter a valid email address or 10-digit mobile number.");
      return;
    }
    if (!password) {
      setError("Please enter your password.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({
          identifier: parsedIdentifier.normalized,
          password,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Sign in failed. Please check your credentials.");
        return;
      }

      const authState = await refreshAuth();
      if (!authState.ok || !authState.user) {
        setError(
          "Sign in succeeded, but your browser did not retain the session cookie. Please refresh and try again."
        );
        return;
      }
      notify("Signed in successfully.", "success");
      router.refresh();
      redirectAfterLogin(authState.user);
    } catch {
      setError("Network error while signing in. Please check your connection and try again.");
    } finally {
      setLoading(false);
    }
  }

  async function requestPasswordReset(e: React.FormEvent) {
    e.preventDefault();
    if (loading) return;
    setTouchedId(true);
    setError("");
    setSuccessMsg("");

    if (!parsedIdentifier.valid) {
      setError("Please enter your registered email address or 10-digit mobile number.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ identifier: parsedIdentifier.normalized }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to initiate password reset.");
        return;
      }
      setResetSent(true);
      setResetCode("");
      setResetPreviewCode(data.previewCode || null);
      setResetInfoMsg(data.message || "Password reset code issued.");
    } catch {
      setError("Network error while requesting password reset. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  async function completePasswordReset(e: React.FormEvent) {
    e.preventDefault();
    if (loading) return;
    setError("");

    if (!/^\d{6}$/.test(resetCode.trim())) {
      setError("Please enter the 6-digit password reset code.");
      return;
    }
    if (newPassword.length < 8) {
      setError("New password must be at least 8 characters long.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("New password and confirmation do not match.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({
          identifier: parsedIdentifier.normalized,
          code: resetCode.trim(),
          new_password: newPassword,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to reset password.");
        return;
      }
      setPassword("");
      setNewPassword("");
      setConfirmPassword("");
      switchMode("password");
      setSuccessMsg(
        data.message || "Password updated successfully. Sign in with your new password."
      );
      notify("Password updated. Please sign in.", "success");
    } catch {
      setError("Network error while resetting password. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  function fillDemo(demoIdentifier: string) {
    setMode("password");
    setError("");
    setSuccessMsg("");
    setIdentifier(demoIdentifier);
    setPassword("DemoPass@2026");
  }

  return (
    <div className="mx-auto max-w-lg px-4 py-10 sm:py-12">
      <div className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8 space-y-6">
        <div className="text-center space-y-1.5">
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-lg border border-blue-100 bg-blue-50 text-[#1D4ED8] mb-3">
            {mode === "forgot" ? (
              <KeyRound className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Lock className="h-5 w-5" aria-hidden="true" />
            )}
          </div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-[#0F2744]">
            {mode === "forgot"
              ? "Reset Your Password"
              : "Sign in to GovtConnect"}
          </h1>
          <p className="text-sm text-slate-600">
            {mode === "forgot"
              ? "Recover account access using your registered email or mobile number."
              : "Access your personalized benefits dashboard, saved schemes, and application tracker."}
          </p>
        </div>

        {mode === "forgot" && (
          <button
            type="button"
            onClick={() => switchMode("password")}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1D4ED8] hover:underline cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Back to Password Login
          </button>
        )}

        {error && (
          <div
            role="alert"
            className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-800"
          >
            {error}
          </div>
        )}

        {successMsg && (
          <div
            role="status"
            className="flex items-start gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-900"
          >
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-700 mt-0.5" />
            <span>{successMsg}</span>
          </div>
        )}

        {/* PASSWORD LOGIN */}
        {mode === "password" && (
          <form onSubmit={submitPasswordLogin} noValidate className="space-y-4">
            <div>
              <label
                htmlFor="login-identifier"
                className="block text-xs font-semibold text-[#0F2744] mb-1.5"
              >
                Email Address or Mobile Number
              </label>
              <input
                id="login-identifier"
                type="text"
                autoComplete="username"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                onBlur={() => setTouchedId(true)}
                aria-invalid={touchedId && !parsedIdentifier.valid}
                placeholder="you@example.com or 9876543210"
                className="w-full min-h-[44px] rounded-lg border border-slate-300 px-3.5 py-2 text-sm text-[#0F2744] focus:border-[#1D4ED8] focus:outline-none"
              />
              {identifierHint && (
                <p
                  className={`mt-1 text-[11px] ${
                    parsedIdentifier.valid ? "text-emerald-700" : "text-red-700"
                  }`}
                >
                  {identifierHint}
                </p>
              )}
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label
                  htmlFor="login-password"
                  className="block text-xs font-semibold text-[#0F2744]"
                >
                  Password
                </label>
                <button
                  type="button"
                  onClick={() => switchMode("forgot")}
                  className="text-xs font-medium text-[#1D4ED8] hover:underline cursor-pointer"
                >
                  Forgot password?
                </button>
              </div>
              <PasswordInput
                id="login-password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 rounded-lg bg-[#0F2744] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#16365D] disabled:opacity-50 cursor-pointer"
            >
              <LogIn className="h-4 w-4" aria-hidden="true" />
              {loading ? "Signing in..." : "Sign In"}
            </button>
          </form>
        )}

        {/* FORGOT PASSWORD FLOW */}
        {mode === "forgot" && (
          <div className="space-y-4">
            {!resetSent ? (
              <form
                onSubmit={requestPasswordReset}
                noValidate
                className="space-y-4"
              >
                <div>
                  <label
                    htmlFor="reset-identifier"
                    className="block text-xs font-semibold text-[#0F2744] mb-1.5"
                  >
                    Registered Email Address or Mobile Number
                  </label>
                  <input
                    id="reset-identifier"
                    type="text"
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    onBlur={() => setTouchedId(true)}
                    placeholder="you@example.com or 9830000001"
                    className="w-full min-h-[44px] rounded-lg border border-slate-300 px-3.5 py-2 text-sm text-[#0F2744] focus:border-[#1D4ED8] focus:outline-none"
                  />
                  {identifierHint && (
                    <p
                      className={`mt-1 text-[11px] ${
                        parsedIdentifier.valid
                          ? "text-emerald-700"
                          : "text-red-700"
                      }`}
                    >
                      {identifierHint}
                    </p>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 rounded-lg bg-[#0F2744] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#16365D] disabled:opacity-50 cursor-pointer"
                >
                  <KeyRound className="h-4 w-4" aria-hidden="true" />
                  {loading ? "Sending Reset Code..." : "Send Reset Code"}
                </button>
              </form>
            ) : (
              <form
                onSubmit={completePasswordReset}
                noValidate
                className="space-y-4"
              >
                <div className="rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs text-slate-700">
                  <p>{resetInfoMsg}</p>
                </div>

                {resetPreviewCode && (
                  <div className="rounded-lg border border-blue-200 bg-[#F5F9FF] px-3.5 py-2.5 text-xs text-[#0F2744] flex items-center justify-between gap-3">
                    <div>
                      <p className="font-semibold">Local Preview Reset Code</p>
                      <p className="font-mono text-base font-bold tracking-widest text-[#1D4ED8] mt-0.5 tabular-nums">
                        {resetPreviewCode}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setResetCode(resetPreviewCode)}
                      className="rounded-md border border-[#0F2744] bg-white px-2.5 py-1.5 text-[11px] font-semibold text-[#0F2744] hover:bg-[#0F2744] hover:text-white transition-colors whitespace-nowrap cursor-pointer"
                    >
                      Fill Code
                    </button>
                  </div>
                )}

                <div>
                  <label
                    htmlFor="reset-code"
                    className="block text-xs font-semibold text-[#0F2744] mb-1.5"
                  >
                    6-Digit Reset Code
                  </label>
                  <input
                    id="reset-code"
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    value={resetCode}
                    onChange={(e) =>
                      setResetCode(e.target.value.replace(/\D/g, "").slice(0, 6))
                    }
                    placeholder="000000"
                    className="w-full min-h-[44px] rounded-lg border border-slate-300 px-3.5 py-2 text-center font-mono text-lg tracking-[0.35em] text-[#0F2744] tabular-nums focus:border-[#1D4ED8] focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="reset-new-password"
                    className="block text-xs font-semibold text-[#0F2744] mb-1.5"
                  >
                    New Password (minimum 8 characters)
                  </label>
                  <PasswordInput
                    id="reset-new-password"
                    autoComplete="new-password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Create a new password"
                  />
                </div>

                <div>
                  <label
                    htmlFor="reset-confirm-password"
                    className="block text-xs font-semibold text-[#0F2744] mb-1.5"
                  >
                    Confirm New Password
                  </label>
                  <PasswordInput
                    id="reset-confirm-password"
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter your new password"
                  />
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 rounded-lg bg-[#0F2744] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#16365D] disabled:opacity-50 cursor-pointer"
                >
                  {loading ? "Updating Password..." : "Update Password"}
                </button>
              </form>
            )}
          </div>
        )}

        {/* Demo Accounts Box */}
        <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3.5 space-y-2">
          <p className="text-[11px] font-semibold text-[#0F2744]">
            Demonstration Evaluation Accounts (Password: DemoPass@2026)
          </p>
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => fillDemo("citizen@govtconnect.demo")}
              className="rounded-md bg-white border border-slate-200 px-2.5 py-1.5 text-[11px] font-medium text-[#0F2744] hover:border-blue-300 cursor-pointer"
            >
              Demo Citizen (Email)
            </button>
            <button
              type="button"
              onClick={() => fillDemo("9830000001")}
              className="rounded-md bg-white border border-slate-200 px-2.5 py-1.5 text-[11px] font-medium text-[#0F2744] hover:border-blue-300 cursor-pointer"
            >
              Demo Citizen (Mobile)
            </button>
            <button
              type="button"
              onClick={() => fillDemo("verifier@govtconnect.demo")}
              className="rounded-md bg-white border border-slate-200 px-2.5 py-1.5 text-[11px] font-medium text-[#0F2744] hover:border-blue-300 cursor-pointer"
            >
              Content Verifier
            </button>
            <button
              type="button"
              onClick={() => fillDemo("admin@govtconnect.demo")}
              className="rounded-md bg-white border border-slate-200 px-2.5 py-1.5 text-[11px] font-medium text-[#0F2744] hover:border-blue-300 cursor-pointer"
            >
              Platform Admin
            </button>
          </div>
        </div>

        <p className="text-center text-xs text-slate-600 pt-1 border-t border-slate-200">
          New to GovtConnect?{" "}
          <Link
            href="/auth/register"
            className="font-semibold text-[#1D4ED8] hover:underline"
          >
            Create a secure citizen account
          </Link>
        </p>
      </div>
    </div>
  );
}

function LoginPageWithKey() {
  const searchParams = useSearchParams();
  return <LoginPageContent key={searchParams.toString()} />;
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="mx-auto max-w-lg px-4 py-16 text-center text-sm text-slate-600">Loading sign in...</div>}>
      <LoginPageWithKey />
    </Suspense>
  );
}
