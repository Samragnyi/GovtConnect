"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Lock, LogIn } from "lucide-react";
import { useApp } from "@/components/AppProvider";

export default function LoginPage() {
  const router = useRouter();
  const { refreshAuth, notify } = useApp();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submitLogin(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Sign in failed.");
        return;
      }
      await refreshAuth();
      notify("Signed in successfully.", "success");
      router.push(
        data.user?.role === "admin" || data.user?.role === "verifier"
          ? "/admin"
          : "/dashboard"
      );
    } finally {
      setLoading(false);
    }
  }

  function fillDemo(demoEmail: string) {
    setEmail(demoEmail);
    setPassword("DemoPass@2026");
  }

  return (
    <div className="mx-auto max-w-md px-4 py-12">
      <div className="rounded-2xl border border-blue-100 bg-white p-6 sm:p-8 shadow-sm space-y-6">
        <div className="text-center space-y-1">
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-[#1D4ED8] mb-3">
            <Lock className="h-5 w-5" />
          </div>
          <h1 className="text-2xl font-bold text-[#0F2744]">
            Sign in to GovtConnect
          </h1>
          <p className="text-xs text-slate-600">
            Access your personalized benefits dashboard, saved schemes, and application tracker.
          </p>
        </div>

        {error && (
          <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800">
            {error}
          </div>
        )}

        <form onSubmit={submitLogin} className="space-y-4">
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
              Password
            </label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#1D4ED8] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#1E40AF] disabled:opacity-50 cursor-pointer"
          >
            <LogIn className="h-4 w-4" />
            {loading ? "Signing in..." : "Sign In"}
          </button>
        </form>

        {/* Demonstration Evaluator Quick-Fill */}
        <div className="rounded-xl border border-blue-100 bg-[#F5F9FF] p-3.5 space-y-2">
          <p className="text-[11px] font-semibold text-[#0F2744]">
            Demonstration Evaluation Accounts (Password: DemoPass@2026)
          </p>
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => fillDemo("citizen@govtconnect.demo")}
              className="rounded-md bg-white border border-blue-200 px-2.5 py-1 text-[11px] font-medium text-blue-800 hover:bg-blue-50 cursor-pointer"
            >
              Demo Citizen (WB)
            </button>
            <button
              type="button"
              onClick={() => fillDemo("verifier@govtconnect.demo")}
              className="rounded-md bg-white border border-blue-200 px-2.5 py-1 text-[11px] font-medium text-blue-800 hover:bg-blue-50 cursor-pointer"
            >
              Content Verifier
            </button>
            <button
              type="button"
              onClick={() => fillDemo("admin@govtconnect.demo")}
              className="rounded-md bg-white border border-blue-200 px-2.5 py-1 text-[11px] font-medium text-blue-800 hover:bg-blue-50 cursor-pointer"
            >
              Platform Admin
            </button>
          </div>
        </div>

        <p className="text-center text-xs text-slate-600">
          New to GovtConnect?{" "}
          <Link href="/auth/register" className="font-semibold text-[#1D4ED8] hover:underline">
            Create a secure profile
          </Link>
        </p>
      </div>
    </div>
  );
}
