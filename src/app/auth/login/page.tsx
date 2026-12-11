"use client";

import React, { Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  LogIn,
  Smartphone,
} from "lucide-react";
import { useApp } from "@/components/AppProvider";
import { parseAuthIdentifier } from "@/lib/validation";

type LoginMode = "password" | "otp" | "forgot";

function LoginPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, authLoading, refreshAuth, notify } = useApp();

  const initialModeParam = searchParams.get("mode");
  const initialIdentifierParam = searchParams.get("identifier") || "";
  const fromRegister = searchParams.get("from") === "register";
  const safeNextParam = (() => {
    const raw = searchParams.get("next") || "";
    return raw.startsWith("/") && !raw.startsWith("//") && !raw.startsWith("/auth")
      ? raw
      : null;
  })();

  const [mode, setMode] = useState<LoginMode>(() =>
    initialModeParam === "otp" ||
    initialModeParam === "password" ||
    initialModeParam === "forgot"
      ? initialModeParam
      : "password"
  );
  const [identifier, setIdentifier] = useState(() => initialIdentifierParam);
  const [touchedId, setTouchedId] = useState(false);

  // Password login state
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  // OTP login state (always start with otpSent=false so Send 6-Digit OTP is shown & pre-filled)
  const [otpSent, setOtpSent] = useState(false);
  const [otpCode, setOtpCode] = useState("");
  const [otpPreviewCode, setOtpPreviewCode] = useState<string | null>(null);
  const [otpInfoMsg, setOtpInfoMsg] = useState("");

  // Forgot password state
  const [resetSent, setResetSent] = useState(false);
  const [resetCode, setResetCode] = useState("");
  const [resetPreviewCode, setResetPreviewCode] = useState<string | null>(null);
  const [resetInfoMsg, setResetInfoMsg] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showNewPassword, setShowNewPassword] = useState(false);

  const [error, setError] = useState("");
  const [successMsg, setSuccessMsg] = useState(() =>
    fromRegister && initialModeParam === "otp"
      ? "Account created! Click 'Send 6-Digit OTP' below to verify your contact and activate your session."
      : ""
  );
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
    setOtpSent(false);
    setOtpCode("");
    setOtpPreviewCode(null);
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
        if (res.status === 403 && data.requires_verification) {
          setMode("otp");
          setOtpSent(false);
          setOtpCode("");
          setOtpPreviewCode(null);
          if (data.identifier) {
            setIdentifier(data.identifier);
          }
          setSuccessMsg(
            data.error ||
              "Verification required. Click 'Send 6-Digit OTP' below to verify your contact and sign in."
          );
          return;
        }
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

  async function requestLoginOtp(e: React.FormEvent) {
    e.preventDefault();
    if (loading) return;
    setTouchedId(true);
    setError("");
    setSuccessMsg("");

    if (!parsedIdentifier.valid) {
      setError("Please enter a valid email address or 10-digit mobile number.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/otp/request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ identifier: parsedIdentifier.normalized }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to send verification code.");
        return;
      }
      setOtpSent(true);
      setOtpCode("");
      setOtpPreviewCode(data.previewCode || null);
      setOtpInfoMsg(data.message || "Verification code issued.");
    } catch {
      setError("Network error while requesting OTP. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  async function verifyLoginOtp(e: React.FormEvent) {
    e.preventDefault();
    if (loading) return;
    setError("");
    setSuccessMsg("");

    if (!parsedIdentifier.valid) {
      setError("Please enter a valid email address or 10-digit mobile number.");
      return;
    }

    if (!/^\d{6}$/.test(otpCode.trim())) {
      setError("Please enter the 6-digit numeric verification code.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/otp/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({
          identifier: parsedIdentifier.normalized,
          code: otpCode.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Invalid verification code.");
        return;
      }
      const authState = await refreshAuth();
      if (!authState.ok || !authState.user) {
        setError(
          "Verification succeeded, but your browser did not retain the session cookie. Please refresh and try again."
        );
        return;
      }
      notify("Verified and signed in.", "success");
      router.refresh();
      redirectAfterLogin(authState.user);
    } catch {
      setError("Network error while verifying OTP. Please try again.");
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
            {mode === "otp" ? (
              <Smartphone className="h-5 w-5" aria-hidden="true" />
            ) : mode === "forgot" ? (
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

        {/* Mode Switcher */}
        {mode !== "forgot" ? (
          <div
            role="tablist"
            aria-label="Sign in method"
            className="grid grid-cols-2 gap-1 rounded-lg border border-slate-200 bg-slate-50 p-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mode === "password"}
              onClick={() => switchMode("password")}
              className={`min-h-[40px] rounded-md px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                mode === "password"
                  ? "bg-white text-[#0F2744] border border-slate-200"
                  : "text-slate-600 hover:text-[#0F2744]"
              }`}
            >
              Password Login
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === "otp"}
              onClick={() => switchMode("otp")}
              className={`min-h-[40px] rounded-md px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                mode === "otp"
                  ? "bg-white text-[#0F2744] border border-slate-200"
                  : "text-slate-600 hover:text-[#0F2744]"
              }`}
            >
              OTP Verification
            </button>
          </div>
        ) : (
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
              <div className="relative">
                <input
                  id="login-password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="w-full min-h-[44px] rounded-lg border border-slate-300 pl-3.5 pr-11 py-2 text-sm text-[#0F2744] focus:border-[#1D4ED8] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute right-2 top-1/2 -translate-y-1/2 p-2 text-slate-500 hover:text-[#0F2744] cursor-pointer"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 rounded-lg bg-[#1D4ED8] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#1E40AF] disabled:opacity-50 cursor-pointer"
            >
              <LogIn className="h-4 w-4" aria-hidden="true" />
              {loading ? "Signing in..." : "Sign In"}
            </button>
          </form>
        )}

        {/* OTP VERIFICATION LOGIN */}
        {mode === "otp" && (
          <div className="space-y-4">
            {!otpSent ? (
              <form onSubmit={requestLoginOtp} noValidate className="space-y-4">
                <div>
                  <label
                    htmlFor="otp-identifier"
                    className="block text-xs font-semibold text-[#0F2744] mb-1.5"
                  >
                    Registered Email Address or Mobile Number
                  </label>
                  <input
                    id="otp-identifier"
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
                  className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 rounded-lg bg-[#1D4ED8] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#1E40AF] disabled:opacity-50 cursor-pointer"
                >
                  <Smartphone className="h-4 w-4" aria-hidden="true" />
                  {loading ? "Generating OTP..." : "Send 6-Digit OTP"}
                </button>
              </form>
            ) : (
              <form onSubmit={verifyLoginOtp} noValidate className="space-y-4">
                <div className="rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs text-slate-700 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span>
                      Target:{" "}
                      <strong className="text-[#0F2744]">
                        {parsedIdentifier.type === "mobile"
                          ? parsedIdentifier.display
                          : parsedIdentifier.normalized}
                      </strong>
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setOtpSent(false);
                        setOtpPreviewCode(null);
                      }}
                      className="font-semibold text-[#1D4ED8] hover:underline cursor-pointer"
                    >
                      Change
                    </button>
                  </div>
                  <p className="text-[11px] text-slate-600">{otpInfoMsg}</p>
                </div>

                {otpPreviewCode && (
                  <div className="rounded-lg border border-blue-200 bg-[#F5F9FF] px-3.5 py-2.5 text-xs text-[#0F2744] flex items-center justify-between gap-3">
                    <div>
                      <p className="font-semibold">Local Preview Verification Code</p>
                      <p className="font-mono text-base font-bold tracking-widest text-[#1D4ED8] mt-0.5 tabular-nums">
                        {otpPreviewCode}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setOtpCode(otpPreviewCode)}
                      className="rounded-md border border-blue-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-[#1D4ED8] hover:bg-blue-50 whitespace-nowrap cursor-pointer"
                    >
                      Fill Code
                    </button>
                  </div>
                )}

                <div>
                  <label
                    htmlFor="otp-code"
                    className="block text-xs font-semibold text-[#0F2744] mb-1.5"
                  >
                    Enter 6-Digit Verification Code
                  </label>
                  <input
                    id="otp-code"
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    value={otpCode}
                    onChange={(e) =>
                      setOtpCode(e.target.value.replace(/\D/g, "").slice(0, 6))
                    }
                    placeholder="000000"
                    className="w-full min-h-[44px] rounded-lg border border-slate-300 px-3.5 py-2 text-center font-mono text-lg tracking-[0.35em] text-[#0F2744] tabular-nums focus:border-[#1D4ED8] focus:outline-none"
                  />
                </div>

                <div className="flex items-center justify-between text-xs">
                  <button
                    type="button"
                    disabled={loading}
                    onClick={requestLoginOtp}
                    className="font-medium text-[#1D4ED8] hover:underline cursor-pointer"
                  >
                    Resend code
                  </button>
                  <span className="text-[11px] text-slate-500">
                    Valid for 10 minutes
                  </span>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 rounded-lg bg-[#1D4ED8] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#1E40AF] disabled:opacity-50 cursor-pointer"
                >
                  {loading ? "Verifying..." : "Verify & Sign In"}
                </button>
              </form>
            )}
          </div>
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
                  className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 rounded-lg bg-[#1D4ED8] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#1E40AF] disabled:opacity-50 cursor-pointer"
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
                      className="rounded-md border border-blue-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-[#1D4ED8] hover:bg-blue-50 whitespace-nowrap cursor-pointer"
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
                  <div className="relative">
                    <input
                      id="reset-new-password"
                      type={showNewPassword ? "text" : "password"}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="Create a new password"
                      className="w-full min-h-[44px] rounded-lg border border-slate-300 pl-3.5 pr-11 py-2 text-sm text-[#0F2744] focus:border-[#1D4ED8] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowNewPassword((v) => !v)}
                      aria-label={
                        showNewPassword ? "Hide password" : "Show password"
                      }
                      className="absolute right-2 top-1/2 -translate-y-1/2 p-2 text-slate-500 hover:text-[#0F2744] cursor-pointer"
                    >
                      {showNewPassword ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="reset-confirm-password"
                    className="block text-xs font-semibold text-[#0F2744] mb-1.5"
                  >
                    Confirm New Password
                  </label>
                  <input
                    id="reset-confirm-password"
                    type="password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter your new password"
                    className="w-full min-h-[44px] rounded-lg border border-slate-300 px-3.5 py-2 text-sm text-[#0F2744] focus:border-[#1D4ED8] focus:outline-none"
                  />
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 rounded-lg bg-[#1D4ED8] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#1E40AF] disabled:opacity-50 cursor-pointer"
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
