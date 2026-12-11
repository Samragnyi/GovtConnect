"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check, Eye, EyeOff, ShieldCheck, UserPlus } from "lucide-react";
import { useApp } from "@/components/AppProvider";
import { LANGUAGE_OPTIONS, type SupportedLanguage } from "@/lib/i18n";
import {
  containsSensitiveGovernmentId,
  isValidEmail,
  normalizeMobileNumber,
} from "@/lib/validation";

export default function RegisterPage() {
  const router = useRouter();
  const { user, authLoading, language, setLanguage, refreshAuth, notify } = useApp();

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [mobileNumber, setMobileNumber] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [preferredLanguage, setPreferredLanguage] =
    useState<SupportedLanguage>(language);
  const [consentAccepted, setConsentAccepted] = useState(false);
  const [optionalDataConsent, setOptionalDataConsent] = useState(true);
  const [error, setError] = useState("");
  const [existingAccountInfo, setExistingAccountInfo] = useState<{
    identifier?: string;
    requiresVerification?: boolean;
  } | null>(null);
  const [loading, setLoading] = useState(false);

  const emailError = useMemo(() => {
    if (!email.trim()) return null;
    if (containsSensitiveGovernmentId(email)) {
      return "Do not enter Aadhaar or PAN numbers.";
    }
    return isValidEmail(email) ? null : "Please enter a valid email address.";
  }, [email]);

  const mobileError = useMemo(() => {
    if (!mobileNumber.trim()) return null;
    if (containsSensitiveGovernmentId(mobileNumber)) {
      return "Do not enter 12-digit Aadhaar numbers here.";
    }
    return normalizeMobileNumber(mobileNumber)
      ? null
      : "Enter a valid 10-digit Indian mobile number (e.g. 9876543210).";
  }, [mobileNumber]);

  const passwordHasLength = password.length >= 8;
  const passwordHasMix = /[A-Za-z]/.test(password) && /\d/.test(password);

  useEffect(() => {
    if (!authLoading && user) {
      if (user.role === "admin" || user.role === "verifier") {
        router.replace("/admin");
      } else {
        router.replace(user.onboarding_completed ? "/" : "/onboarding");
      }
    }
  }, [authLoading, user, router]);

  if (!authLoading && user) {
    return (
      <div className="mx-auto max-w-lg px-4 py-16 text-center text-sm text-slate-600">
        Redirecting to your GovtConnect account...
      </div>
    );
  }

  function handleLanguageChange(nextLang: SupportedLanguage) {
    setPreferredLanguage(nextLang);
    setLanguage(nextLang);
  }

  async function submitRegister(e: React.FormEvent) {
    e.preventDefault();
    if (loading) return;
    setError("");
    setExistingAccountInfo(null);

    if (fullName.trim().length < 2) {
      setError("Please enter your full name or preferred display name (min. 2 characters).");
      return;
    }
    if (containsSensitiveGovernmentId(fullName)) {
      setError("Do not include Aadhaar or PAN numbers in your name.");
      return;
    }
    if (!email.trim() && !mobileNumber.trim()) {
      setError("Please provide an email address, a 10-digit mobile number, or both.");
      return;
    }
    if (emailError) {
      setError(emailError);
      return;
    }
    if (mobileError) {
      setError(mobileError);
      return;
    }
    if (!passwordHasLength) {
      setError("Password must be at least 8 characters long.");
      return;
    }
    if (!consentAccepted) {
      setError("Please accept the Privacy Policy and Terms of Use to register.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({
          full_name: fullName.trim(),
          email: email.trim(),
          mobile_number: mobileNumber.trim(),
          password,
          preferred_language: preferredLanguage,
          consent_accepted: consentAccepted,
          optional_data_consent: optionalDataConsent,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to create account right now.");
        if (data.existing_account) {
          setExistingAccountInfo({
            identifier: data.identifier,
            requiresVerification: Boolean(data.requires_verification),
          });
        }
        return;
      }

      if (data.authenticated === true) {
        const authState = await refreshAuth();
        if (!authState.ok || !authState.user) {
          setError(
            "Your account was created, but we could not confirm your session. Please sign in to continue."
          );
          return;
        }
        notify("Account created and signed in!", "success");
        router.refresh();
        router.replace(authState.user.onboarding_completed ? "/" : "/onboarding");
        return;
      }

      // Path B: Verification required before establishing session
      const targetIdentifier =
        data.verification_identifier ||
        email.trim().toLowerCase() ||
        normalizeMobileNumber(mobileNumber) ||
        mobileNumber.trim();

      notify(
        "Account created! Please complete 6-digit OTP verification to sign in.",
        "info"
      );
      const params = new URLSearchParams({
        mode: "otp",
        from: "register",
      });
      if (targetIdentifier) {
        params.set("identifier", targetIdentifier);
      }
      router.replace(`/auth/login?${params.toString()}`);
    } catch {
      setError("Network error while creating your account. Please check your connection and try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-lg px-4 py-10 sm:py-12">
      <div className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8 space-y-6">
        <div className="text-center space-y-1.5">
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-lg border border-blue-100 bg-blue-50 text-[#1D4ED8] mb-3">
            <ShieldCheck className="h-5 w-5" aria-hidden="true" />
          </div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-[#0F2744]">
            Create Your GovtConnect Account
          </h1>
          <p className="text-sm text-slate-600">
            Save schemes, track official applications, and get personalized benefit matches.
          </p>
        </div>

        {/* Privacy First Assurance */}
        <div className="rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs text-slate-700 leading-relaxed">
          <strong className="text-[#0F2744]">Privacy Guarantee:</strong>{" "}
          No Aadhaar number, PAN, bank account, or sensitive government ID is required to create a GovtConnect account.
        </div>

        {error && (
          <div
            role="alert"
            className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-800 space-y-1.5"
          >
            <p>{error}</p>
            {existingAccountInfo && (
              <p>
                <Link
                  href={
                    existingAccountInfo.requiresVerification
                      ? `/auth/login?mode=otp${
                          existingAccountInfo.identifier
                            ? `&identifier=${encodeURIComponent(existingAccountInfo.identifier)}`
                            : ""
                        }`
                      : `/auth/login${
                          existingAccountInfo.identifier
                            ? `?identifier=${encodeURIComponent(existingAccountInfo.identifier)}`
                            : ""
                        }`
                  }
                  className="font-semibold text-[#1D4ED8] underline"
                >
                  {existingAccountInfo.requiresVerification
                    ? "Verify your existing account with OTP →"
                    : "Sign in to your existing account →"}
                </Link>
              </p>
            )}
          </div>
        )}

        <form onSubmit={submitRegister} noValidate className="space-y-4">
          <div>
            <label
              htmlFor="reg-fullname"
              className="block text-xs font-semibold text-[#0F2744] mb-1.5"
            >
              Full Name or Preferred Display Name
            </label>
            <input
              id="reg-fullname"
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="e.g. Ananya Sen"
              className="w-full min-h-[44px] rounded-lg border border-slate-300 px-3.5 py-2 text-sm text-[#0F2744] focus:border-[#1D4ED8] focus:outline-none"
            />
          </div>

          <div className="rounded-lg border border-slate-200 p-3.5 space-y-3">
            <p className="text-xs font-semibold text-[#0F2744]">
              Contact Details{" "}
              <span className="font-normal text-slate-500">
                (Provide email, mobile number, or both)
              </span>
            </p>

            <div>
              <label
                htmlFor="reg-email"
                className="block text-xs font-medium text-[#0F2744] mb-1"
              >
                Email Address
              </label>
              <input
                id="reg-email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                aria-invalid={Boolean(emailError)}
                placeholder="you@example.com"
                className="w-full min-h-[44px] rounded-lg border border-slate-300 px-3.5 py-2 text-sm text-[#0F2744] focus:border-[#1D4ED8] focus:outline-none"
              />
              {emailError && (
                <p className="mt-1 text-[11px] text-red-700">{emailError}</p>
              )}
            </div>

            <div>
              <label
                htmlFor="reg-mobile"
                className="block text-xs font-medium text-[#0F2744] mb-1"
              >
                Mobile Number (+91)
              </label>
              <input
                id="reg-mobile"
                type="tel"
                autoComplete="tel"
                value={mobileNumber}
                onChange={(e) => setMobileNumber(e.target.value)}
                aria-invalid={Boolean(mobileError)}
                placeholder="10-digit mobile number (e.g. 9876543210)"
                className="w-full min-h-[44px] rounded-lg border border-slate-300 px-3.5 py-2 text-sm text-[#0F2744] focus:border-[#1D4ED8] focus:outline-none"
              />
              {mobileError && (
                <p className="mt-1 text-[11px] text-red-700">{mobileError}</p>
              )}
            </div>
          </div>

          <div>
            <label
              htmlFor="reg-password"
              className="block text-xs font-semibold text-[#0F2744] mb-1.5"
            >
              Password
            </label>
            <div className="relative">
              <input
                id="reg-password"
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Create a strong password (min. 8 characters)"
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
            <div className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-slate-600">
              <span
                className={`inline-flex items-center gap-1 ${
                  passwordHasLength ? "text-emerald-700 font-medium" : ""
                }`}
              >
                <Check className="h-3 w-3" aria-hidden="true" />
                At least 8 characters
              </span>
              <span
                className={`inline-flex items-center gap-1 ${
                  passwordHasMix ? "text-emerald-700 font-medium" : ""
                }`}
              >
                <Check className="h-3 w-3" aria-hidden="true" />
                Letters & numbers recommended
              </span>
            </div>
          </div>

          <div>
            <label
              htmlFor="reg-language"
              className="block text-xs font-semibold text-[#0F2744] mb-1.5"
            >
              Preferred Language
            </label>
            <select
              id="reg-language"
              value={preferredLanguage}
              onChange={(e) =>
                handleLanguageChange(e.target.value as SupportedLanguage)
              }
              className="w-full min-h-[44px] rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-[#0F2744] focus:border-[#1D4ED8] focus:outline-none"
            >
              {LANGUAGE_OPTIONS.map((opt) => (
                <option key={opt.code} value={opt.code}>
                  {opt.nativeLabel} ({opt.label})
                </option>
              ))}
            </select>
          </div>

          {/* Consent Management */}
          <div className="rounded-lg border border-blue-200 bg-[#F5F9FF] p-3.5 space-y-2.5">
            <label className="flex items-start gap-2.5 text-xs text-slate-800 cursor-pointer">
              <input
                type="checkbox"
                checked={consentAccepted}
                onChange={(e) => setConsentAccepted(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-slate-300 text-[#1D4ED8]"
              />
              <span>
                I agree to the GovtConnect{" "}
                <strong className="text-[#0F2744]">Privacy Policy & Terms of Use</strong>.
                My profile details are processed solely to match eligible public schemes, and I can export or permanently delete my account at any time.
              </span>
            </label>

            <label className="flex items-start gap-2.5 text-[11px] text-slate-600 cursor-pointer pt-2 border-t border-blue-100">
              <input
                type="checkbox"
                checked={optionalDataConsent}
                onChange={(e) => setOptionalDataConsent(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-slate-300 text-[#1D4ED8]"
              />
              <span>
                Optional: Allow using optional demographic and household attributes (such as social category or marital status) to improve scheme recommendations. You can change or withdraw this anytime in Profile Settings.
              </span>
            </label>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 rounded-lg bg-[#1D4ED8] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#1E40AF] disabled:opacity-50 cursor-pointer"
          >
            <UserPlus className="h-4 w-4" aria-hidden="true" />
            {loading ? "Creating Account..." : "Create Account & Continue"}
          </button>
        </form>

        <p className="text-center text-xs text-slate-600 pt-1 border-t border-slate-200">
          Already registered?{" "}
          <Link
            href="/auth/login"
            className="font-semibold text-[#1D4ED8] hover:underline"
          >
            Sign in here
          </Link>
        </p>
      </div>
    </div>
  );
}
