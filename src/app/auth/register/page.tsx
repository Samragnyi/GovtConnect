"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ShieldCheck, UserPlus } from "lucide-react";
import { useApp } from "@/components/AppProvider";

export default function RegisterPage() {
  const router = useRouter();
  const { refreshAuth, notify } = useApp();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [consent, setConsent] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submitRegister(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (!consent) {
      setError("Please accept the privacy and data consent notice to register.");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          full_name: fullName,
          email,
          password,
          consent_accepted: consent,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to register.");
        return;
      }
      await refreshAuth();
      notify("Account created! Complete your profile to get matched.", "success");
      router.push("/profile");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-md px-4 py-12">
      <div className="rounded-2xl border border-blue-100 bg-white p-6 sm:p-8 shadow-sm space-y-6">
        <div className="text-center space-y-1">
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-[#1D4ED8] mb-3">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <h1 className="text-2xl font-bold text-[#0F2744]">
            Create GovtConnect Account
          </h1>
          <p className="text-xs text-slate-600">
            Save schemes, track applications, and export or delete your data anytime.
          </p>
        </div>

        {error && (
          <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800">
            {error}
          </div>
        )}

        <form onSubmit={submitRegister} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-[#0F2744] mb-1">
              Full Name
            </label>
            <input
              type="text"
              required
              minLength={2}
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Your name"
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#0F2744] mb-1">
              Email Address
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#0F2744] mb-1">
              Password (min. 8 characters)
            </label>
            <input
              type="password"
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Create a strong password"
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
            />
          </div>

          <div className="rounded-xl border border-blue-100 bg-[#F5F9FF] p-3.5">
            <label className="flex items-start gap-2.5 text-xs text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={consent}
                onChange={(e) => setConsent(e.target.checked)}
                className="mt-0.5 rounded border-slate-300 text-blue-600"
              />
              <span>
                I consent to GovtConnect processing my voluntarily entered profile attributes solely to discover relevant schemes. GovtConnect does NOT ask for Aadhaar numbers, OTPs, or banking credentials, and allows full JSON data export or permanent account deletion at any time.
              </span>
            </label>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#1D4ED8] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#1E40AF] disabled:opacity-50 cursor-pointer"
          >
            <UserPlus className="h-4 w-4" />
            {loading ? "Creating Account..." : "Create Account"}
          </button>
        </form>

        <p className="text-center text-xs text-slate-600">
          Already registered?{" "}
          <Link href="/auth/login" className="font-semibold text-[#1D4ED8] hover:underline">
            Sign in here
          </Link>
        </p>
      </div>
    </div>
  );
}
