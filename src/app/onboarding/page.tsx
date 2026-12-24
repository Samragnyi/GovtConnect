"use client";

import React, { Suspense, useEffect } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useApp } from "@/components/AppProvider";
import { ProfileSetupWizard } from "@/components/ProfileSetupWizard";

function OnboardingPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, profile, authLoading, authError, language, refreshAuth } =
    useApp();
  const pick = (en: string, hi: string, bn: string) =>
    language === "hi" ? hi : language === "bn" ? bn : en;
  const isExplicitEdit = searchParams.get("edit") === "1";

  useEffect(() => {
    if (!authLoading && user && user.onboarding_completed && !isExplicitEdit) {
      router.replace("/");
    }
  }, [authLoading, user, isExplicitEdit, router]);

  if (authLoading) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12 text-sm text-slate-600">
        {pick(
          "Loading your profile setup wizard...",
          "आपका प्रोफ़ाइल सेटअप विज़ार्ड लोड हो रहा है...",
          "আপনার প্রোফাইল সেটআপ উইজার্ড লোড হচ্ছে..."
        )}
      </div>
    );
  }

  if (authError && !user) {
    return (
      <div className="mx-auto max-w-lg px-4 py-16 text-center">
        <div className="rounded-xl border border-amber-200 bg-white p-8 space-y-4">
          <h1 className="font-display text-xl font-bold text-[#0F2744]">
            {pick(
              "Unable to Load Your Profile Session",
              "आपका प्रोफ़ाइल सत्र लोड नहीं हो सका",
              "আপনার প্রোফাইল সেশন লোড করা যায়নি"
            )}
          </h1>
          <p className="text-sm text-slate-600">{authError}</p>
          <button
            type="button"
            onClick={() => void refreshAuth()}
            className="inline-flex min-h-[44px] items-center rounded-lg bg-[#0F2744] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#16365D] cursor-pointer"
          >
            {pick(
              "Retry Loading Session",
              "सत्र पुनः लोड करें",
              "সেশন পুনরায় লোড করুন"
            )}
          </button>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-lg px-4 py-16 text-center">
        <div className="rounded-xl border border-slate-200 bg-white p-8 space-y-4">
          <h1 className="font-display text-2xl font-bold text-[#0F2744]">
            {pick(
              "Profile Setup Wizard",
              "प्रोफ़ाइल सेटअप विज़ार्ड",
              "প্রোফাইল সেটআপ উইজার্ড"
            )}
          </h1>
          <p className="text-sm text-slate-600">
            {pick(
              "Create an account or sign in to save your guided citizen profile and receive personalized benefit recommendations.",
              "अपनी नागरिक प्रोफ़ाइल सहेजने और व्यक्तिगत लाभ सुझाव प्राप्त करने के लिए खाता बनाएं या साइन इन करें।",
              "আপনার নাগরিক প্রোফাইল সংরক্ষণ করতে এবং ব্যক্তিগত সুবিধার সুপারিশ পেতে একটি অ্যাকাউন্ট তৈরি করুন বা সাইন ইন করুন।"
            )}
          </p>
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <Link
              href="/auth/register"
              className="inline-flex min-h-[44px] items-center rounded-lg bg-[#0F2744] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#16365D]"
            >
              {pick("Create Account", "खाता बनाएं", "অ্যাকাউন্ট তৈরি করুন")}
            </Link>
            <Link
              href="/auth/login"
              className="inline-flex min-h-[44px] items-center rounded-lg border border-slate-200 px-5 py-2.5 text-sm font-semibold text-[#0F2744] hover:bg-slate-50"
            >
              {pick("Sign In", "साइन इन करें", "সাইন ইন করুন")}
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (user.onboarding_completed && !isExplicitEdit) {
    return (
      <div className="mx-auto max-w-lg px-4 py-16 text-center text-sm text-slate-600">
        {pick(
          "Your profile setup is already complete. Redirecting to GovtConnect homepage...",
          "आपका प्रोफ़ाइल सेटअप पहले ही पूरा हो चुका है। GovtConnect होमपेज पर भेजा जा रहा है...",
          "আপনার প্রোফাইল সেটআপ ইতিমধ্যেই সম্পূর্ণ হয়েছে। GovtConnect হোমপেজে নিয়ে যাওয়া হচ্ছে..."
        )}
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

export default function OnboardingPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-3xl px-4 py-12 text-sm text-slate-600">
          Loading...
        </div>
      }
    >
      <OnboardingPageContent />
    </Suspense>
  );
}
