"use client";

import React, { Suspense, useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  CheckCircle2,
  KeyRound,
  LogIn,
} from "lucide-react";
import { useApp } from "@/components/AppProvider";
import { PasswordInput } from "@/components/PasswordInput";
import { parseAuthIdentifier } from "@/lib/validation";

type LoginMode = "password" | "forgot";

function LoginPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, authLoading, language, refreshAuth, notify } = useApp();
  const pick = React.useCallback(
    (en: string, hi: string, bn: string) =>
      language === "hi" ? hi : language === "bn" ? bn : en,
    [language]
  );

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
        ? pick(
            `Email recognized: ${parsedIdentifier.normalized}`,
            `ईमेल पहचाना गया: ${parsedIdentifier.normalized}`,
            `ইমেইল শনাক্ত হয়েছে: ${parsedIdentifier.normalized}`
          )
        : pick(
            `Mobile number recognized: ${parsedIdentifier.display}`,
            `मोबाइल नंबर पहचाना गया: ${parsedIdentifier.display}`,
            `মোবাইল নম্বর শনাক্ত হয়েছে: ${parsedIdentifier.display}`
          );
    }
    if (touchedId) {
      return pick(
        "Enter a valid email address (e.g. name@example.com) or 10-digit Indian mobile number.",
        "एक मान्य ईमेल पता (जैसे name@example.com) या 10 अंकों का भारतीय मोबाइल नंबर दर्ज करें।",
        "একটি বৈধ ইমেইল ঠিকানা (যেমন name@example.com) অথবা ১০ সংখ্যার ভারতীয় মোবাইল নম্বর লিখুন।"
      );
    }
    return null;
  }, [identifier, parsedIdentifier, pick, touchedId]);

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
        {pick(
          "Redirecting to your GovtConnect account...",
          "आपके GovtConnect खाते पर भेजा जा रहा है...",
          "আপনার GovtConnect অ্যাকাউন্টে নিয়ে যাওয়া হচ্ছে..."
        )}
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
      setError(
        pick(
          "Please enter a valid email address or 10-digit mobile number.",
          "कृपया एक मान्य ईमेल पता या 10 अंकों का मोबाइल नंबर दर्ज करें।",
          "অনুগ্রহ করে একটি বৈধ ইমেইল ঠিকানা বা ১০ সংখ্যার মোবাইল নম্বর লিখুন।"
        )
      );
      return;
    }
    if (!password) {
      setError(
        pick(
          "Please enter your password.",
          "कृपया अपना पासवर्ड दर्ज करें।",
          "অনুগ্রহ করে আপনার পাসওয়ার্ড লিখুন।"
        )
      );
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
        setError(
          data.error ||
            pick(
              "Sign in failed. Please check your credentials.",
              "साइन इन विफल रहा। कृपया अपना विवरण जांचें।",
              "সাইন ইন ব্যর্থ হয়েছে। অনুগ্রহ করে আপনার তথ্য যাচাই করুন।"
            )
        );
        return;
      }

      const authState = await refreshAuth();
      if (!authState.ok || !authState.user) {
        setError(
          pick(
            "Sign in succeeded, but your browser did not retain the session cookie. Please refresh and try again.",
            "साइन इन सफल हुआ, लेकिन ब्राउज़र ने सत्र कुकी सहेजी नहीं। कृपया रीफ़्रेश करके पुनः प्रयास करें।",
            "সাইন ইন সফল হয়েছে, কিন্তু ব্রাউজার সেশন কুকি সংরক্ষণ করেনি। অনুগ্রহ করে রিফ্রেশ করে আবার চেষ্টা করুন।"
          )
        );
        return;
      }
      notify(
        pick(
          "Signed in successfully.",
          "सफलतापूर्वक साइन इन हो गया।",
          "সফলভাবে সাইন ইন হয়েছে।"
        ),
        "success"
      );
      router.refresh();
      redirectAfterLogin(authState.user);
    } catch {
      setError(
        pick(
          "Network error while signing in. Please check your connection and try again.",
          "साइन इन करते समय नेटवर्क त्रुटि हुई। कृपया अपना कनेक्शन जांचें और पुनः प्रयास करें।",
          "সাইন ইন করার সময় নেটওয়ার্ক ত্রুটি হয়েছে। অনুগ্রহ করে সংযোগ পরীক্ষা করে আবার চেষ্টা করুন।"
        )
      );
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
      setError(
        pick(
          "Please enter your registered email address or 10-digit mobile number.",
          "कृपया अपना पंजीकृत ईमेल पता या 10 अंकों का मोबाइल नंबर दर्ज करें।",
          "অনুগ্রহ করে আপনার নিবন্ধিত ইমেইল ঠিকানা বা ১০ সংখ্যার মোবাইল নম্বর লিখুন।"
        )
      );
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
        setError(
          data.error ||
            pick(
              "Unable to initiate password reset.",
              "पासवर्ड रीसेट शुरू नहीं हो सका।",
              "পাসওয়ার্ড রিসেট শুরু করা যায়নি।"
            )
        );
        return;
      }
      setResetSent(true);
      setResetCode("");
      setResetPreviewCode(data.previewCode || null);
      setResetInfoMsg(
        data.message ||
          pick(
            "Password reset code issued.",
            "पासवर्ड रीसेट कोड जारी किया गया।",
            "পাসওয়ার্ড রিসেট কোড পাঠানো হয়েছে।"
          )
      );
    } catch {
      setError(
        pick(
          "Network error while requesting password reset. Please try again.",
          "पासवर्ड रीसेट का अनुरोध करते समय नेटवर्क त्रुटि हुई। कृपया पुनः प्रयास करें।",
          "পাসওয়ার্ড রিসেটের অনুরোধের সময় নেটওয়ার্ক ত্রুটি হয়েছে। অনুগ্রহ করে আবার চেষ্টা করুন।"
        )
      );
    } finally {
      setLoading(false);
    }
  }

  async function completePasswordReset(e: React.FormEvent) {
    e.preventDefault();
    if (loading) return;
    setError("");

    if (!/^\d{6}$/.test(resetCode.trim())) {
      setError(
        pick(
          "Please enter the 6-digit password reset code.",
          "कृपया 6 अंकों का पासवर्ड रीसेट कोड दर्ज करें।",
          "অনুগ্রহ করে ৬ সংখ্যার পাসওয়ার্ড রিসেট কোড লিখুন।"
        )
      );
      return;
    }
    if (newPassword.length < 8) {
      setError(
        pick(
          "New password must be at least 8 characters long.",
          "नया पासवर्ड कम से कम 8 अक्षरों का होना चाहिए।",
          "নতুন পাসওয়ার্ড কমপক্ষে ৮ অক্ষরের হতে হবে।"
        )
      );
      return;
    }
    if (newPassword !== confirmPassword) {
      setError(
        pick(
          "New password and confirmation do not match.",
          "नया पासवर्ड और पुष्टि पासवर्ड मेल नहीं खाते।",
          "নতুন পাসওয়ার্ড এবং নিশ্চিতকরণ পাসওয়ার্ড মিলছে না।"
        )
      );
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
        setError(
          data.error ||
            pick(
              "Unable to reset password.",
              "पासवर्ड रीसेट नहीं हो सका।",
              "পাসওয়ার্ড রিসেট করা যায়নি।"
            )
        );
        return;
      }
      setPassword("");
      setNewPassword("");
      setConfirmPassword("");
      switchMode("password");
      setSuccessMsg(
        data.message ||
          pick(
            "Password updated successfully. Sign in with your new password.",
            "पासवर्ड सफलतापूर्वक अपडेट हो गया। अपने नए पासवर्ड से साइन इन करें।",
            "পাসওয়ার্ড সফলভাবে আপডেট হয়েছে। নতুন পাসওয়ার্ড দিয়ে সাইন ইন করুন।"
          )
      );
      notify(
        pick(
          "Password updated. Please sign in.",
          "पासवर्ड अपडेट हो गया। कृपया साइन इन करें।",
          "পাসওয়ার্ড আপডেট হয়েছে। অনুগ্রহ করে সাইন ইন করুন।"
        ),
        "success"
      );
    } catch {
      setError(
        pick(
          "Network error while resetting password. Please try again.",
          "पासवर्ड रीसेट करते समय नेटवर्क त्रुटि हुई। कृपया पुनः प्रयास करें।",
          "পাসওয়ার্ড রিসেট করার সময় নেটওয়ার্ক ত্রুটি হয়েছে। অনুগ্রহ করে আবার চেষ্টা করুন।"
        )
      );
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
          {mode === "forgot" ? (
            <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-lg border border-blue-100 bg-blue-50 text-[#1D4ED8] mb-3">
              <KeyRound className="h-5 w-5" aria-hidden="true" />
            </div>
          ) : (
            <Image
              src="/images/govtconnect-emblem.png"
              alt="GovtConnect"
              width={52}
              height={52}
              className="mx-auto h-13 w-13 rounded-full object-contain mb-3"
            />
          )}
          <h1 className="font-display text-2xl font-bold tracking-tight text-[#0F2744]">
            {mode === "forgot"
              ? pick("Reset Your Password", "अपना पासवर्ड रीसेट करें", "আপনার পাসওয়ার্ড রিসেট করুন")
              : pick("Sign in to GovtConnect", "GovtConnect में साइन इन करें", "GovtConnect-এ সাইন ইন করুন")}
          </h1>
          <p className="text-sm text-slate-600">
            {mode === "forgot"
              ? pick(
                  "Recover account access using your registered email or mobile number.",
                  "अपने पंजीकृत ईमेल या मोबाइल नंबर से खाते तक पहुंच वापस पाएं।",
                  "আপনার নিবন্ধিত ইমেইল বা মোবাইল নম্বর ব্যবহার করে অ্যাকাউন্ট পুনরুদ্ধার করুন।"
                )
              : pick(
                  "Access your personalized benefits dashboard, saved schemes, and application tracker.",
                  "अपने डैशबोर्ड, सहेजी गई योजनाओं और आवेदन ट्रैकर तक पहुंचें।",
                  "আপনার ড্যাশবোর্ড, সংরক্ষিত প্রকল্প এবং আবেদন ট্র্যাকারে প্রবেশ করুন।"
                )}
          </p>
        </div>

        {mode === "forgot" && (
          <button
            type="button"
            onClick={() => switchMode("password")}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1D4ED8] hover:underline cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            {pick(
              "Back to Password Login",
              "पासवर्ड लॉगिन पर वापस जाएं",
              "পাসওয়ার্ড লগইনে ফিরে যান"
            )}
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
                {pick(
                  "Email Address or Mobile Number",
                  "ईमेल पता या मोबाइल नंबर",
                  "ইমেইল ঠিকানা বা মোবাইল নম্বর"
                )}
              </label>
              <input
                id="login-identifier"
                type="text"
                autoComplete="username"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                onBlur={() => setTouchedId(true)}
                aria-invalid={touchedId && !parsedIdentifier.valid}
                placeholder={pick(
                  "you@example.com or 9876543210",
                  "you@example.com या 9876543210",
                  "you@example.com বা 9876543210"
                )}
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
                  {pick("Password", "पासवर्ड", "পাসওয়ার্ড")}
                </label>
                <button
                  type="button"
                  onClick={() => switchMode("forgot")}
                  className="text-xs font-medium text-[#1D4ED8] hover:underline cursor-pointer"
                >
                  {pick("Forgot password?", "पासवर्ड भूल गए?", "পাসওয়ার্ড ভুলে গেছেন?")}
                </button>
              </div>
              <PasswordInput
                id="login-password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={pick(
                  "Enter your password",
                  "अपना पासवर्ड दर्ज करें",
                  "আপনার পাসওয়ার্ড লিখুন"
                )}
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 rounded-lg bg-[#0F2744] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#16365D] disabled:opacity-50 cursor-pointer"
            >
              <LogIn className="h-4 w-4" aria-hidden="true" />
              {loading
                ? pick("Signing in...", "साइन इन हो रहा है...", "সাইন ইন হচ্ছে...")
                : pick("Sign In", "साइन इन करें", "সাইন ইন করুন")}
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
                    {pick(
                      "Registered Email Address or Mobile Number",
                      "पंजीकृत ईमेल पता या मोबाइल नंबर",
                      "নিবন্ধিত ইমেইল ঠিকানা বা মোবাইল নম্বর"
                    )}
                  </label>
                  <input
                    id="reset-identifier"
                    type="text"
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    onBlur={() => setTouchedId(true)}
                    placeholder={pick(
                      "you@example.com or 9830000001",
                      "you@example.com या 9830000001",
                      "you@example.com বা 9830000001"
                    )}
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
                  {loading
                    ? pick(
                        "Sending Reset Code...",
                        "रीसेट कोड भेजा जा रहा है...",
                        "রিসেট কোড পাঠানো হচ্ছে..."
                      )
                    : pick("Send Reset Code", "रीसेट कोड भेजें", "রিসেট কোড পাঠান")}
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
                      <p className="font-semibold">
                        {pick(
                          "Local Preview Reset Code",
                          "लोकल प्रीव्यू रीसेट कोड",
                          "লোকাল প্রিভিউ রিসেট কোড"
                        )}
                      </p>
                      <p className="font-mono text-base font-bold tracking-widest text-[#1D4ED8] mt-0.5 tabular-nums">
                        {resetPreviewCode}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setResetCode(resetPreviewCode)}
                      className="rounded-md border border-[#0F2744] bg-white px-2.5 py-1.5 text-[11px] font-semibold text-[#0F2744] hover:bg-[#0F2744] hover:text-white transition-colors whitespace-nowrap cursor-pointer"
                    >
                      {pick("Fill Code", "कोड भरें", "কোড বসান")}
                    </button>
                  </div>
                )}

                <div>
                  <label
                    htmlFor="reset-code"
                    className="block text-xs font-semibold text-[#0F2744] mb-1.5"
                  >
                    {pick(
                      "6-Digit Reset Code",
                      "6 अंकों का रीसेट कोड",
                      "৬ সংখ্যার রিসেট কোড"
                    )}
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
                    {pick(
                      "New Password (minimum 8 characters)",
                      "नया पासवर्ड (कम से कम 8 अक्षर)",
                      "নতুন পাসওয়ার্ড (কমপক্ষে ৮ অক্ষর)"
                    )}
                  </label>
                  <PasswordInput
                    id="reset-new-password"
                    autoComplete="new-password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder={pick(
                      "Create a new password",
                      "नया पासवर्ड बनाएं",
                      "একটি নতুন পাসওয়ার্ড দিন"
                    )}
                  />
                </div>

                <div>
                  <label
                    htmlFor="reset-confirm-password"
                    className="block text-xs font-semibold text-[#0F2744] mb-1.5"
                  >
                    {pick(
                      "Confirm New Password",
                      "नए पासवर्ड की पुष्टि करें",
                      "নতুন পাসওয়ার্ড নিশ্চিত করুন"
                    )}
                  </label>
                  <PasswordInput
                    id="reset-confirm-password"
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder={pick(
                      "Re-enter your new password",
                      "अपना नया पासवर्ड फिर से दर्ज करें",
                      "আপনার নতুন পাসওয়ার্ড পুনরায় লিখুন"
                    )}
                  />
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 rounded-lg bg-[#0F2744] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#16365D] disabled:opacity-50 cursor-pointer"
                >
                  {loading
                    ? pick(
                        "Updating Password...",
                        "पासवर्ड अपडेट हो रहा है...",
                        "পাসওয়ার্ড আপডেট হচ্ছে..."
                      )
                    : pick("Update Password", "पासवर्ड अपडेट करें", "পাসওয়ার্ড আপডেট করুন")}
                </button>
              </form>
            )}
          </div>
        )}

        {/* Demo Accounts Box */}
        <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3.5 space-y-2">
          <p className="text-[11px] font-semibold text-[#0F2744]">
            {pick(
              "Demonstration Evaluation Accounts (Password: DemoPass@2026)",
              "डेमो मूल्यांकन खाते (पासवर्ड: DemoPass@2026)",
              "ডেমো মূল্যায়ন অ্যাকাউন্ট (পাসওয়ার্ড: DemoPass@2026)"
            )}
          </p>
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => fillDemo("citizen@govtconnect.demo")}
              className="rounded-md bg-white border border-slate-200 px-2.5 py-1.5 text-[11px] font-medium text-[#0F2744] hover:border-blue-300 cursor-pointer"
            >
              {pick("Demo Citizen (Email)", "डेमो नागरिक (ईमेल)", "ডেমো নাগরিক (ইমেইল)")}
            </button>
            <button
              type="button"
              onClick={() => fillDemo("9830000001")}
              className="rounded-md bg-white border border-slate-200 px-2.5 py-1.5 text-[11px] font-medium text-[#0F2744] hover:border-blue-300 cursor-pointer"
            >
              {pick("Demo Citizen (Mobile)", "डेमो नागरिक (मोबाइल)", "ডেমো নাগরিক (মোবাইল)")}
            </button>
            <button
              type="button"
              onClick={() => fillDemo("verifier@govtconnect.demo")}
              className="rounded-md bg-white border border-slate-200 px-2.5 py-1.5 text-[11px] font-medium text-[#0F2744] hover:border-blue-300 cursor-pointer"
            >
              {pick("Content Verifier", "सामग्री सत्यापनकर्ता", "তথ্য যাচাইকারী")}
            </button>
            <button
              type="button"
              onClick={() => fillDemo("admin@govtconnect.demo")}
              className="rounded-md bg-white border border-slate-200 px-2.5 py-1.5 text-[11px] font-medium text-[#0F2744] hover:border-blue-300 cursor-pointer"
            >
              {pick("Platform Admin", "प्लेटफ़ॉर्म व्यवस्थापक", "প্ল্যাটফর্ম অ্যাডমিন")}
            </button>
          </div>
        </div>

        <p className="text-center text-xs text-slate-600 pt-1 border-t border-slate-200">
          {pick("New to GovtConnect?", "GovtConnect पर नए हैं?", "GovtConnect-এ নতুন?")}{" "}
          <Link
            href="/auth/register"
            className="font-semibold text-[#1D4ED8] hover:underline"
          >
            {pick(
              "Create a secure citizen account",
              "एक सुरक्षित नागरिक खाता बनाएं",
              "একটি সুরক্ষিত নাগরিক অ্যাকাউন্ট তৈরি করুন"
            )}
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

function LoginFallback() {
  const { language } = useApp();
  const label =
    language === "hi"
      ? "साइन इन लोड हो रहा है..."
      : language === "bn"
      ? "সাইন ইন লোড হচ্ছে..."
      : "Loading sign in...";
  return (
    <div className="mx-auto max-w-lg px-4 py-16 text-center text-sm text-slate-600">
      {label}
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<LoginFallback />}>
      <LoginPageWithKey />
    </Suspense>
  );
}
