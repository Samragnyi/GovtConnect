"use client";

import React, { useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useApp } from "@/components/AppProvider";
import { ProfileSetupWizard } from "@/components/ProfileSetupWizard";

export default function OnboardingPage() {
  const router = useRouter();
  const { user, profile, authLoading } = useApp();

  useEffect(() => {
    if (!authLoading && user && user.onboarding_completed) {
      router.replace("/");
    }
  }, [authLoading, user, router]);

  if (authLoading) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12 text-sm text-slate-600">
        Loading your profile setup wizard...
      </div>
    );
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-lg px-4 py-16 text-center">
        <div className="rounded-xl border border-slate-200 bg-white p-8 space-y-4">
          <h1 className="font-display text-2xl font-bold text-[#0F2744]">
            Profile Setup Wizard
          </h1>
          <p className="text-sm text-slate-600">
            Create an account or sign in to save your guided citizen profile and receive personalized benefit recommendations.
          </p>
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <Link
              href="/auth/register"
              className="inline-flex min-h-[44px] items-center rounded-lg bg-[#1D4ED8] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#1E40AF]"
            >
              Create Account
            </Link>
            <Link
              href="/auth/login"
              className="inline-flex min-h-[44px] items-center rounded-lg border border-slate-200 px-5 py-2.5 text-sm font-semibold text-[#0F2744] hover:bg-slate-50"
            >
              Sign In
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <ProfileSetupWizard
      key={user.id}
      user={user}
      profile={profile}
    />
  );
}
