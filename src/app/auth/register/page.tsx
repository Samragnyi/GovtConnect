"use client";

import React, { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check, UserPlus } from "lucide-react";
import { useApp } from "@/components/AppProvider";
import { PasswordInput } from "@/components/PasswordInput";
import { LANGUAGE_OPTIONS, type SupportedLanguage } from "@/lib/i18n";
import {
  containsSensitiveGovernmentId,
  isValidEmail,
  normalizeMobileNumber,
} from "@/lib/validation";

export default function RegisterPage() {
  const router = useRouter();
  const { user, authLoading, language, setLanguage, refreshAuth, notify } = useApp();
  const pick = React.useCallback(
    (en: string, hi: string, bn: string) =>
      language === "hi" ? hi : language === "bn" ? bn : en,
    [language]
  );

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [mobileNumber, setMobileNumber] = useState("");
  const [password, setPassword] = useState("");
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
      return pick(
        "Do not enter Aadhaar or PAN numbers.",
        "आधार या पैन नंबर दर्ज न करें।",
        "আধার বা প্যান নম্বর লিখবেন না।"
      );
    }
    return isValidEmail(email)
      ? null
      : pick(
          "Please enter a valid email address.",
          "कृपया एक मान्य ईमेल पता दर्ज करें।",
          "অনুগ্রহ করে একটি বৈধ ইমেইল ঠিকানা লিখুন।"
        );
  }, [email, pick]);

  const mobileError = useMemo(() => {
    if (!mobileNumber.trim()) return null;
    if (containsSensitiveGovernmentId(mobileNumber)) {
      return pick(
        "Do not enter 12-digit Aadhaar numbers here.",
        "यहाँ 12 अंकों का आधार नंबर दर्ज न करें।",
        "এখানে ১২ সংখ্যার আধার নম্বর লিখবেন না।"
      );
    }
    return normalizeMobileNumber(mobileNumber)
      ? null
      : pick(
          "Enter a valid 10-digit Indian mobile number (e.g. 9876543210).",
          "एक मान्य 10 अंकों का भारतीय मोबाइल नंबर दर्ज करें (जैसे 9876543210)।",
          "একটি বৈধ ১০ সংখ্যার ভারতীয় মোবাইল নম্বর লিখুন (যেমন 9876543210)।"
        );
  }, [mobileNumber, pick]);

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
        {pick(
          "Redirecting to your GovtConnect account...",
          "आपके GovtConnect खाते पर भेजा जा रहा है...",
          "আপনার GovtConnect অ্যাকাউন্টে নিয়ে যাওয়া হচ্ছে..."
        )}
      </div>
    );
  }

  function handleLanguageChange(nextLang: SupportedLanguage) {
    setLanguage(nextLang);
  }

  async function submitRegister(e: React.FormEvent) {
    e.preventDefault();
    if (loading) return;
    setError("");
    setExistingAccountInfo(null);

    if (fullName.trim().length < 2) {
      setError(
        pick(
          "Please enter your full name or preferred display name (min. 2 characters).",
          "कृपया अपना पूरा नाम या पसंदीदा नाम दर्ज करें (कम से कम 2 अक्षर)।",
          "অনুগ্রহ করে আপনার পুরো নাম বা পছন্দের নাম লিখুন (কমপক্ষে ২টি অক্ষর)।"
        )
      );
      return;
    }
    if (containsSensitiveGovernmentId(fullName)) {
      setError(
        pick(
          "Do not include Aadhaar or PAN numbers in your name.",
          "अपने नाम में आधार या पैन नंबर शामिल न करें।",
          "আপনার নামে আধার বা প্যান নম্বর দেবেন না।"
        )
      );
      return;
    }
    if (!email.trim() && !mobileNumber.trim()) {
      setError(
        pick(
          "Please provide an email address, a 10-digit mobile number, or both.",
          "कृपया ईमेल पता, 10 अंकों का मोबाइल नंबर, या दोनों दर्ज करें।",
          "অনুগ্রহ করে ইমেইল ঠিকানা, ১০ সংখ্যার মোবাইল নম্বর, অথবা উভয়ই দিন।"
        )
      );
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
      setError(
        pick(
          "Password must be at least 8 characters long.",
          "पासवर्ड कम से कम 8 अक्षरों का होना चाहिए।",
          "পাসওয়ার্ড কমপক্ষে ৮ অক্ষরের হতে হবে।"
        )
      );
      return;
    }
    if (!consentAccepted) {
      setError(
        pick(
          "Please accept the Privacy Policy and Terms of Use to register.",
          "पंजीकरण के लिए कृपया गोपनीयता नीति और उपयोग की शर्तें स्वीकार करें।",
          "নিবন্ধন করতে অনুগ্রহ করে গোপনীয়তা নীতি এবং ব্যবহারের শর্তাবলি মেনে নিন।"
        )
      );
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
          preferred_language: language,
          consent_accepted: consentAccepted,
          optional_data_consent: optionalDataConsent,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(
          data.error ||
            pick(
              "Unable to create account right now.",
              "अभी खाता बनाया नहीं जा सका।",
              "এই মুহূর্তে অ্যাকাউন্ট তৈরি করা যাচ্ছে না।"
            )
        );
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
            pick(
              "Your account was created, but we could not confirm your session. Please sign in to continue.",
              "आपका खाता बन गया है, लेकिन सत्र की पुष्टि नहीं हो सकी। कृपया जारी रखने के लिए साइन इन करें।",
              "আপনার অ্যাকাউন্ট তৈরি হয়েছে, কিন্তু সেশন নিশ্চিত করা যায়নি। চালিয়ে যেতে অনুগ্রহ করে সাইন ইন করুন।"
            )
          );
          return;
        }
        notify(
          pick(
            "Account created and signed in!",
            "खाता बन गया और साइन इन हो गया!",
            "অ্যাকাউন্ট তৈরি হয়েছে এবং সাইন ইন সম্পন্ন হয়েছে!"
          ),
          "success"
        );
        router.refresh();
        router.replace(authState.user.onboarding_completed ? "/" : "/onboarding");
        return;
      }

      const targetIdentifier =
        email.trim().toLowerCase() ||
        normalizeMobileNumber(mobileNumber) ||
        mobileNumber.trim();

      notify(
        pick(
          "Account created! Please sign in to continue.",
          "खाता बन गया! जारी रखने के लिए कृपया साइन इन करें।",
          "অ্যাকাউন্ট তৈরি হয়েছে! চালিয়ে যেতে অনুগ্রহ করে সাইন ইন করুন।"
        ),
        "info"
      );
      const params = new URLSearchParams({ from: "register" });
      if (targetIdentifier) {
        params.set("identifier", targetIdentifier);
      }
      router.replace(`/auth/login?${params.toString()}`);
    } catch {
      setError(
        pick(
          "Network error while creating your account. Please check your connection and try again.",
          "खाता बनाते समय नेटवर्क त्रुटि हुई। कृपया अपना कनेक्शन जांचें और पुनः प्रयास करें।",
          "অ্যাকাউন্ট তৈরির সময় নেটওয়ার্ক ত্রুটি হয়েছে। অনুগ্রহ করে সংযোগ পরীক্ষা করে আবার চেষ্টা করুন।"
        )
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-lg px-4 py-10 sm:py-12">
      <div className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8 space-y-6">
        <div className="text-center space-y-1.5">
          <Image
            src="/images/govtconnect-emblem.png"
            alt="GovtConnect"
            width={52}
            height={52}
            className="mx-auto h-13 w-13 rounded-full object-contain mb-3"
          />
          <h1 className="font-display text-2xl font-bold tracking-tight text-[#0F2744]">
            {pick(
              "Create Your GovtConnect Account",
              "अपना GovtConnect खाता बनाएं",
              "আপনার GovtConnect অ্যাকাউন্ট তৈরি করুন"
            )}
          </h1>
          <p className="text-sm text-slate-600">
            {pick(
              "Save schemes, track official applications, and get personalized benefit matches.",
              "योजनाएं सहेजें, आधिकारिक आवेदनों को ट्रैक करें और अपने लिए उपयुक्त लाभ पाएं।",
              "প্রকল্প সংরক্ষণ করুন, সরকারি আবেদন ট্র্যাক করুন এবং আপনার উপযোগী সুবিধাসমূহ জানুন।"
            )}
          </p>
        </div>

        {/* Privacy First Assurance */}
        <div className="rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs text-slate-700 leading-relaxed">
          <strong className="text-[#0F2744]">
            {pick("Privacy Guarantee:", "गोपनीयता गारंटी:", "গোপনীয়তার নিশ্চয়তা:")}
          </strong>{" "}
          {pick(
            "No Aadhaar number, PAN, bank account, or sensitive government ID is required to create a GovtConnect account.",
            "GovtConnect खाता बनाने के लिए आधार नंबर, पैन, बैंक खाता या किसी संवेदनशील सरकारी आईडी की आवश्यकता नहीं है।",
            "GovtConnect অ্যাকাউন্ট তৈরি করতে আধার নম্বর, প্যান, ব্যাংক অ্যাকাউন্ট বা কোনো সংবেদনশীল সরকারি পরিচয়পত্রের প্রয়োজন নেই।"
          )}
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
                  href={`/auth/login${
                    existingAccountInfo.identifier
                      ? `?identifier=${encodeURIComponent(existingAccountInfo.identifier)}`
                      : ""
                  }`}
                  className="font-semibold text-[#1D4ED8] underline"
                >
                  {pick(
                    "Sign in to your existing account →",
                    "अपने मौजूदा खाते में साइन इन करें →",
                    "আপনার বিদ্যমান অ্যাকাউন্টে সাইন ইন করুন →"
                  )}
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
              {pick(
                "Full Name or Preferred Display Name",
                "पूरा नाम या पसंदीदा नाम",
                "পুরো নাম বা পছন্দের নাম"
              )}
            </label>
            <input
              id="reg-fullname"
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder={pick(
                "e.g. Ananya Sen",
                "जैसे अनन्या सेन",
                "যেমন অনন্যা সেন"
              )}
              className="w-full min-h-[44px] rounded-lg border border-slate-300 px-3.5 py-2 text-sm text-[#0F2744] focus:border-[#1D4ED8] focus:outline-none"
            />
          </div>

          <div className="rounded-lg border border-slate-200 p-3.5 space-y-3">
            <p className="text-xs font-semibold text-[#0F2744]">
              {pick("Contact Details", "संपर्क विवरण", "যোগাযোগের বিবরণ")}{" "}
              <span className="font-normal text-slate-500">
                {pick(
                  "(Provide email, mobile number, or both)",
                  "(ईमेल, मोबाइल नंबर या दोनों दर्ज करें)",
                  "(ইমেইল, মোবাইল নম্বর বা উভয়ই দিন)"
                )}
              </span>
            </p>

            <div>
              <label
                htmlFor="reg-email"
                className="block text-xs font-medium text-[#0F2744] mb-1"
              >
                {pick("Email Address", "ईमेल पता", "ইমেইল ঠিকানা")}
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
                {pick("Mobile Number (+91)", "मोबाइल नंबर (+91)", "মোবাইল নম্বর (+91)")}
              </label>
              <input
                id="reg-mobile"
                type="tel"
                autoComplete="tel"
                value={mobileNumber}
                onChange={(e) => setMobileNumber(e.target.value)}
                aria-invalid={Boolean(mobileError)}
                placeholder={pick(
                  "10-digit mobile number (e.g. 9876543210)",
                  "10 अंकों का मोबाइल नंबर (जैसे 9876543210)",
                  "১০ সংখ্যার মোবাইল নম্বর (যেমন 9876543210)"
                )}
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
              {pick("Password", "पासवर्ड", "পাসওয়ার্ড")}
            </label>
            <PasswordInput
              id="reg-password"
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={pick(
                "Create a strong password (min. 8 characters)",
                "मजबूत पासवर्ड बनाएं (कम से कम 8 अक्षर)",
                "একটি শক্তিশালী পাসওয়ার্ড দিন (কমপক্ষে ৮ অক্ষর)"
              )}
            />
            <div className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-slate-600">
              <span
                className={`inline-flex items-center gap-1 ${
                  passwordHasLength ? "text-emerald-700 font-medium" : ""
                }`}
              >
                <Check className="h-3 w-3" aria-hidden="true" />
                {pick(
                  "At least 8 characters",
                  "कम से कम 8 अक्षर",
                  "কমপক্ষে ৮টি অক্ষর"
                )}
              </span>
              <span
                className={`inline-flex items-center gap-1 ${
                  passwordHasMix ? "text-emerald-700 font-medium" : ""
                }`}
              >
                <Check className="h-3 w-3" aria-hidden="true" />
                {pick(
                  "Letters & numbers recommended",
                  "अक्षर और अंक दोनों सुझाए जाते हैं",
                  "অক্ষর ও সংখ্যা ব্যবহার করা ভালো"
                )}
              </span>
            </div>
          </div>

          <div>
            <label
              htmlFor="reg-language"
              className="block text-xs font-semibold text-[#0F2744] mb-1.5"
            >
              {pick("Preferred Language", "पसंदीदा भाषा", "পছন্দের ভাষা")}
            </label>
            <select
              id="reg-language"
              value={language}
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
                {pick(
                  "I agree to the GovtConnect ",
                  "मैं GovtConnect की ",
                  "আমি GovtConnect-এর "
                )}
                <strong className="text-[#0F2744]">
                  {pick(
                    "Privacy Policy & Terms of Use",
                    "गोपनीयता नीति और उपयोग की शर्तों",
                    "গোপনীয়তা নীতি ও ব্যবহারের শর্তাবলি"
                  )}
                </strong>
                {pick(
                  ". My profile details are processed solely to match eligible public schemes, and I can export or permanently delete my account at any time.",
                  " से सहमत हूं। मेरे प्रोफ़ाइल विवरण का उपयोग केवल पात्र सरकारी योजनाओं के मिलान के लिए होगा, और मैं कभी भी अपना खाता निर्यात या स्थायी रूप से हटा सकता/सकती हूं।",
                  "-তে সম্মত। আমার প্রোফাইল তথ্য শুধুমাত্র যোগ্য সরকারি প্রকল্প খুঁজে দিতে ব্যবহৃত হবে, এবং আমি যেকোনো সময় অ্যাকাউন্ট এক্সপোর্ট বা স্থায়ীভাবে মুছে ফেলতে পারি।"
                )}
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
                {pick(
                  "Optional: Allow using optional demographic and household attributes (such as social category or marital status) to improve scheme recommendations. You can change or withdraw this anytime in Profile Settings.",
                  "वैकल्पिक: बेहतर योजना सुझावों के लिए वैकल्पिक पारिवारिक और सामाजिक विवरण (जैसे सामाजिक श्रेणी या वैवाहिक स्थिति) के उपयोग की अनुमति दें। आप इसे कभी भी प्रोफ़ाइल सेटिंग्स में बदल सकते हैं।",
                  "ঐচ্ছিক: আরও ভালো প্রকল্প সুপারিশের জন্য ঐচ্ছিক পারিবারিক ও সামাজিক তথ্য (যেমন সামাজিক শ্রেণি বা বৈবাহিক অবস্থা) ব্যবহারের অনুমতি দিন। প্রোফাইল সেটিংস থেকে এটি যেকোনো সময় বদলানো যাবে।"
                )}
              </span>
            </label>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 rounded-lg bg-[#0F2744] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#16365D] disabled:opacity-50 cursor-pointer"
          >
            <UserPlus className="h-4 w-4" aria-hidden="true" />
            {loading
              ? pick("Creating Account...", "खाता बनाया जा रहा है...", "অ্যাকাউন্ট তৈরি হচ্ছে...")
              : pick(
                  "Create Account & Continue",
                  "खाता बनाएं और आगे बढ़ें",
                  "অ্যাকাউন্ট তৈরি করে এগিয়ে যান"
                )}
          </button>
        </form>

        <p className="text-center text-xs text-slate-600 pt-1 border-t border-slate-200">
          {pick("Already registered?", "पहले से पंजीकृत हैं?", "ইতিমধ্যেই নিবন্ধিত?")}{" "}
          <Link
            href="/auth/login"
            className="font-semibold text-[#1D4ED8] hover:underline"
          >
            {pick("Sign in here", "यहाँ साइन इन करें", "এখানে সাইন ইন করুন")}
          </Link>
        </p>
      </div>
    </div>
  );
}
