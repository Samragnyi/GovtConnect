"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  BookmarkCheck,
  Check,
  CheckCircle2,
  CheckSquare,
  Clock,
  ExternalLink,
  FileCheck2,
  FileText,
  Info,
  Landmark,
  ListOrdered,
  MapPin,
  ShieldAlert,
  ShieldCheck,
  Square,
} from "lucide-react";
import type { Scheme } from "@/lib/types";
import { getSchemeAssistantData } from "@/lib/document-assistant";
import { useApp } from "@/components/AppProvider";
import {
  localizeDocumentAssistantData,
  localizeOption,
  localizeScheme,
  localizeStateName,
} from "@/lib/locales/helpers";

interface SavedAppRef {
  referenceNumber: string;
  notes: string;
  savedAt: string;
}

export function DocumentAssistantClient({
  initialSchemes,
  initialSelectedId = "",
}: {
  initialSchemes: Scheme[];
  initialSelectedId?: string;
}) {
  const { user, notify, language, ui } = useApp();
  const isHi = language === "hi";

  const [selectedSchemeId, setSelectedSchemeId] = useState<string>(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const paramScheme = params.get("scheme");
      if (paramScheme) {
        const found = initialSchemes.find(
          (s) => s.scheme_id === paramScheme || s.slug === paramScheme
        );
        if (found) return found.scheme_id;
      }
    }
    if (
      initialSelectedId &&
      initialSchemes.some(
        (s) => s.scheme_id === initialSelectedId || s.slug === initialSelectedId
      )
    ) {
      const match = initialSchemes.find(
        (s) => s.scheme_id === initialSelectedId || s.slug === initialSelectedId
      );
      return match ? match.scheme_id : initialSchemes[0]?.scheme_id || "";
    }
    return initialSchemes[0]?.scheme_id || "";
  });

  const [activeTab, setActiveTab] = useState<"checklist" | "walkthrough">("checklist");
  const [progress, setProgress] = useState<Record<string, boolean>>({});
  const [appRefs, setAppRefs] = useState<Record<string, SavedAppRef>>({});
  const [editedRefInputs, setEditedRefInputs] = useState<
    Record<string, { ref: string; notes: string }>
  >({});
  const [refSaveSuccess, setRefSaveSuccess] = useState(false);

  // Load progress and saved application references
  useEffect(() => {
    async function loadProgress() {
      if (user) {
        try {
          const res = await fetch("/api/documents", { cache: "no-store" });
          if (res.ok) {
            const data = (await res.json()) as {
              progress: Record<string, boolean>;
            };
            setProgress(data.progress || {});
          }
        } catch {
          // Fallback to local
        }
      } else {
        try {
          const raw = localStorage.getItem("gc_guest_doc_progress");
          if (raw) setProgress(JSON.parse(raw) as Record<string, boolean>);
        } catch {
          // Ignore
        }
      }

      try {
        const rawRefs = localStorage.getItem("gc_application_references");
        if (rawRefs) {
          setAppRefs(JSON.parse(rawRefs) as Record<string, SavedAppRef>);
        }
      } catch {
        // Ignore
      }
    }

    loadProgress();
  }, [user]);

  const rawCurrentScheme = useMemo(
    () =>
      initialSchemes.find((s) => s.scheme_id === selectedSchemeId) ||
      initialSchemes[0],
    [initialSchemes, selectedSchemeId]
  );

  const currentScheme = useMemo(
    () => localizeScheme(rawCurrentScheme, language),
    [rawCurrentScheme, language]
  );

  const assistantData = useMemo(() => {
    if (!rawCurrentScheme) return null;
    const base = getSchemeAssistantData(rawCurrentScheme);
    return localizeDocumentAssistantData(rawCurrentScheme, base, language);
  }, [rawCurrentScheme, language]);

  const activeSavedRef = currentScheme ? appRefs[currentScheme.scheme_id] : undefined;
  const activeDraftRef = currentScheme ? editedRefInputs[currentScheme.scheme_id] : undefined;
  const currentRefNumber = activeDraftRef?.ref ?? (activeSavedRef?.referenceNumber || "");
  const currentRefNotes = activeDraftRef?.notes ?? (activeSavedRef?.notes || "");

  // Document progress calculation
  const totalDocs = assistantData?.documents.length || 0;
  const readyDocs = useMemo(() => {
    if (!currentScheme || !assistantData) return 0;
    return assistantData.documents.filter(
      (d) => progress[`${currentScheme.scheme_id}::${d.name}`]
    ).length;
  }, [currentScheme, assistantData, progress]);

  const docPercentage = totalDocs > 0 ? Math.round((readyDocs / totalDocs) * 100) : 0;

  // Walkthrough progress calculation
  const totalSteps = assistantData?.walkthroughSteps.length || 7;
  const completedSteps = useMemo(() => {
    if (!currentScheme || !assistantData) return 0;
    return assistantData.walkthroughSteps.filter(
      (step) => progress[`${currentScheme.scheme_id}::step::${step.stepNumber}`]
    ).length;
  }, [currentScheme, assistantData, progress]);

  const stepPercentage = totalSteps > 0 ? Math.round((completedSteps / totalSteps) * 100) : 0;

  async function toggleItem(key: string) {
    if (!currentScheme) return;
    const nextVal = !progress[key];

    setProgress((prev) => {
      const updated = { ...prev, [key]: nextVal };
      if (!user) {
        try {
          localStorage.setItem("gc_guest_doc_progress", JSON.stringify(updated));
        } catch {
          // Ignore
        }
      }
      return updated;
    });

    if (user) {
      const parts = key.split("::");
      const docName = parts.slice(1).join("::");
      try {
        await fetch("/api/documents", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            scheme_id: currentScheme.scheme_id,
            document_name: docName,
            is_ready: nextVal,
          }),
        });
      } catch {
        notify(
          isHi ? "आपके खाते के साथ स्थिति सिंक करने में समस्या हुई।" : "Failed to sync status with your account.",
          "error"
        );
      }
    }
  }

  function handleMarkAllDocs(ready: boolean) {
    if (!currentScheme || !assistantData) return;
    const updated = { ...progress };
    for (const doc of assistantData.documents) {
      updated[`${currentScheme.scheme_id}::${doc.name}`] = ready;
    }
    setProgress(updated);
    if (!user) {
      try {
        localStorage.setItem("gc_guest_doc_progress", JSON.stringify(updated));
      } catch {
        // Ignore
      }
    }
    notify(
      ready
        ? isHi
          ? `सभी ${totalDocs} दस्तावेज तैयार चिह्नित किए गए।`
          : `All ${totalDocs} documents marked as prepared.`
        : isHi
        ? `${currentScheme.name} के लिए चेकलिस्ट रीसेट की गई।`
        : `Checklist reset for ${currentScheme.name}.`,
      "success"
    );
  }

  function handleSaveReference(e: React.FormEvent) {
    e.preventDefault();
    if (!currentScheme) return;
    const trimmed = currentRefNumber.trim();
    if (!trimmed) {
      notify(
        isHi
          ? "कृपया आवेदन आईडी अथवा संदर्भ संख्या दर्ज करें।"
          : "Please enter an Application ID or Reference Number.",
        "error"
      );
      return;
    }

    const newRecord: SavedAppRef = {
      referenceNumber: trimmed,
      notes: currentRefNotes.trim(),
      savedAt: new Date().toISOString().slice(0, 10),
    };

    const updated = { ...appRefs, [currentScheme.scheme_id]: newRecord };
    setAppRefs(updated);
    try {
      localStorage.setItem("gc_application_references", JSON.stringify(updated));
      setRefSaveSuccess(true);
      setTimeout(() => setRefSaveSuccess(false), 4000);
      notify(
        isHi
          ? `${currentScheme.name} के लिए आवेदन संदर्भ सुरक्षित सहेज लिया गया।`
          : `Saved application reference for ${currentScheme.name}.`,
        "success"
      );
    } catch {
      notify(isHi ? "सहेजने में असमर्थ।" : "Failed to save reference.", "error");
    }
  }

  return (
    <div className="space-y-8">
      {/* Privacy and Anti-Misrepresentation Banner */}
      <section
        aria-label={isHi ? "सुरक्षा एवं मंच सूचना" : "Security and Platform Notice"}
        className="rounded-xl border border-blue-200 bg-[#F5F9FF] p-5 space-y-3"
      >
        <div className="flex items-start gap-3">
          <ShieldAlert className="h-5 w-5 text-[#1D4ED8] shrink-0 mt-0.5" aria-hidden="true" />
          <div className="space-y-1.5 text-xs text-slate-700 leading-relaxed">
            <p className="font-semibold text-[#0F2744]">
              {isHi
                ? "स्वतंत्र तैयारी सहायक एवं धोखाधड़ी-रोधी सूचना"
                : "Independent Preparation Assistant & Anti-Fraud Notice"}
            </p>
            <p>
              {isHi
                ? "GovtConnect एक स्वतंत्र नागरिक सूचना एवं तैयारी मार्गदर्शिका है। जब तक कोई वास्तविक अधिकृत सरकारी API एकीकरण न हो, हम आपकी ओर से आवेदन जमा करने का दावा नहीं करते। आधिकारिक आवेदन सीधे सत्यापित सरकारी पोर्टल (.gov.in / .nic.in) या अधिकृत नागरिक काउंटर (जैसे बांग्ला सहायता केंद्र) पर जमा किए जाने चाहिए।"
                : "GovtConnect is an independent citizen information and preparation guide. We do NOT claim to submit applications on your behalf unless a genuine authorized government API integration exists. Official applications must be submitted directly through the verified government portal (.gov.in / .nic.in) or an authorized public counter (e.g., Bangla Sahayata Kendra)."}
            </p>
            <p className="font-medium text-[#1D4ED8]">
              {isHi
                ? "हम कभी बैंक पासवर्ड, ओटीपी, यूपीआई पिन या अनावश्यक संवेदनशील पहचान दस्तावेज एकत्र नहीं करते। यह सहायक केवल आपकी व्यक्तिगत तैयारी का रिकॉर्ड रखता है।"
                : "We never collect bank passwords, OTPs, UPI PINs, or unnecessary sensitive identity documents. This assistant only tracks your personal preparation readiness."}
            </p>
          </div>
        </div>
      </section>

      {/* Scheme Selector & Header Strip */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="flex-1 max-w-xl">
            <label
              htmlFor="scheme-doc-select"
              className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5"
            >
              {isHi
                ? `सरकारी योजना चुनें (${initialSchemes.length} उपलब्ध)`
                : `Select Government Scheme (${initialSchemes.length} available)`}
            </label>
            <select
              id="scheme-doc-select"
              value={selectedSchemeId}
              onChange={(e) => setSelectedSchemeId(e.target.value)}
              className="w-full min-h-[44px] rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-semibold text-[#0F2744] focus:border-[#1D4ED8] focus:outline-none"
            >
              {initialSchemes.map((s) => {
                const locS = localizeScheme(s, language);
                return (
                  <option key={s.scheme_id} value={s.scheme_id}>
                    {locS.name} ({localizeOption("governmentLevel", s.government_level, language)} · {localizeStateName(s.state_coverage, language)})
                  </option>
                );
              })}
            </select>
          </div>

          {currentScheme?.official_url && (
            <div className="shrink-0">
              <a
                href={currentScheme.official_url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#0F2744] px-4 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-[#16365D] transition-colors whitespace-nowrap"
              >
                <span>{isHi ? "आधिकारिक आवेदन पोर्टल खोलें" : "Visit Official Application Portal"}</span>
                <ExternalLink className="h-4 w-4" aria-hidden="true" />
              </a>
            </div>
          )}
        </div>

        {/* Unboxed Scheme Metadata */}
        {currentScheme && (
          <div className="space-y-3 pt-4 border-t border-slate-100">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-600">
              <span className="font-semibold text-[#0F2744]">
                {localizeOption("governmentLevel", currentScheme.government_level, language)}{" "}
                {isHi ? "योजना" : "Scheme"}
              </span>
              <span aria-hidden="true" className="text-slate-300">·</span>
              <span>{currentScheme.department}</span>
              <span aria-hidden="true" className="text-slate-300">·</span>
              <span>
                {isHi ? "कवरेज:" : "Coverage:"} {localizeStateName(currentScheme.state_coverage, language)}
              </span>
              <span aria-hidden="true" className="text-slate-300">·</span>
              <span className="font-semibold text-[#1D4ED8]">
                {currentScheme.financial_assistance}
              </span>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed max-w-4xl">
              {currentScheme.description}
            </p>

            {/* Dual Progress Bars Strip */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
              <div className="rounded-lg border border-slate-200 bg-[#F7FAFC] p-3.5 space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-[#0F2744] flex items-center gap-1.5">
                    <FileCheck2 className="h-4 w-4 text-[#1D4ED8]" aria-hidden="true" />
                    <span>{isHi ? "तैयार दस्तावेज" : "Documents Prepared"}</span>
                  </span>
                  <span className="font-mono font-bold text-[#1D4ED8] tabular-nums">
                    {readyDocs} / {totalDocs} ({docPercentage}%)
                  </span>
                </div>
                <div className="w-full h-2 rounded-full bg-slate-200 overflow-hidden">
                  <div
                    className="h-full bg-[#1D4ED8] transition-all duration-300 rounded-full"
                    style={{ width: `${docPercentage}%` }}
                    role="progressbar"
                    aria-valuenow={docPercentage}
                    aria-valuemin={0}
                    aria-valuemax={100}
                  />
                </div>
              </div>

              <div className="rounded-lg border border-slate-200 bg-[#F7FAFC] p-3.5 space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-[#0F2744] flex items-center gap-1.5">
                    <ListOrdered className="h-4 w-4 text-emerald-700" aria-hidden="true" />
                    <span>{isHi ? "पूर्ण किए गए आवेदन चरण" : "Application Steps Completed"}</span>
                  </span>
                  <span className="font-mono font-bold text-emerald-700 tabular-nums">
                    {completedSteps} / {totalSteps} ({stepPercentage}%)
                  </span>
                </div>
                <div className="w-full h-2 rounded-full bg-slate-200 overflow-hidden">
                  <div
                    className="h-full bg-emerald-600 transition-all duration-300 rounded-full"
                    style={{ width: `${stepPercentage}%` }}
                    role="progressbar"
                    aria-valuenow={stepPercentage}
                    aria-valuemin={0}
                    aria-valuemax={100}
                  />
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Segmented Control */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-3">
        <div
          className="flex flex-wrap sm:inline-flex w-full sm:w-auto max-w-full items-center gap-1 rounded-lg bg-slate-100 p-1"
          role="tablist"
          aria-label={isHi ? "सहायक अनुभाग" : "Assistant Sections"}
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "checklist"}
            onClick={() => setActiveTab("checklist")}
            className={`min-h-[38px] flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 rounded-md px-3 sm:px-4 py-1.5 text-xs font-semibold transition-colors cursor-pointer text-center ${
              activeTab === "checklist"
                ? "bg-white text-[#0F2744] shadow-sm"
                : "text-slate-600 hover:text-[#0F2744]"
            }`}
          >
            <FileText className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>
              {isHi
                ? `दस्तावेज चेकलिस्ट एवं विवरण (${totalDocs})`
                : `Document Checklist & Explanations (${totalDocs})`}
            </span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "walkthrough"}
            onClick={() => setActiveTab("walkthrough")}
            className={`min-h-[38px] flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 rounded-md px-3 sm:px-4 py-1.5 text-xs font-semibold transition-colors cursor-pointer text-center ${
              activeTab === "walkthrough"
                ? "bg-white text-[#0F2744] shadow-sm"
                : "text-slate-600 hover:text-[#0F2744]"
            }`}
          >
            <ListOrdered className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>
              {isHi
                ? `7-चरणीय आवेदन प्रक्रिया (${completedSteps}/${totalSteps})`
                : `7-Step Application Walkthrough (${completedSteps}/${totalSteps})`}
            </span>
          </button>
        </div>

        {activeTab === "checklist" && totalDocs > 0 && (
          <div className="flex items-center gap-2 text-xs">
            <button
              type="button"
              onClick={() => handleMarkAllDocs(true)}
              className="font-semibold text-[#1D4ED8] hover:underline cursor-pointer"
            >
              {isHi ? "सभी तैयार चिह्नित करें" : "Mark all as prepared"}
            </button>
            <span aria-hidden="true" className="text-slate-300">·</span>
            <button
              type="button"
              onClick={() => handleMarkAllDocs(false)}
              className="text-slate-600 hover:underline cursor-pointer"
            >
              {isHi ? "चेकलिस्ट रीसेट करें" : "Reset checklist"}
            </button>
          </div>
        )}
      </div>

      {/* TAB 1: Document Checklist */}
      {activeTab === "checklist" && assistantData && (
        <section aria-labelledby="doc-checklist-heading" className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2
                id="doc-checklist-heading"
                className="font-display text-lg font-bold text-[#0F2744]"
              >
                {isHi
                  ? `${currentScheme?.name} के लिए आवश्यक दस्तावेज विवरण`
                  : `Required Document Explanations for ${currentScheme?.name}`}
              </h2>
              <p className="text-xs text-slate-600">
                {isHi
                  ? "जांचें कि प्रत्येक दस्तावेज क्यों आवश्यक है, कौन जारी करता है, कहां से प्राप्त करें, क्या नवीनीकरण चाहिए, और आधिकारिक विकल्प क्या हैं।"
                  : "Inspect why each document is required, who issues it, where to obtain it, whether it needs renewal, and officially accepted alternatives."}
              </p>
            </div>
            <span className="text-xs font-mono tabular-nums text-slate-500">
              {isHi ? `${totalDocs} में से ${readyDocs} तैयार` : `${readyDocs} of ${totalDocs} prepared`}
            </span>
          </div>

          <div className="space-y-4">
            {assistantData.documents.map((doc, idx) => {
              const itemKey = `${currentScheme?.scheme_id}::${doc.name}`;
              const isChecked = Boolean(progress[itemKey]);

              return (
                <article
                  key={doc.id || doc.name}
                  className={`rounded-xl border transition-colors p-5 space-y-4 ${
                    isChecked
                      ? "border-emerald-200 bg-emerald-50/40"
                      : "border-slate-200 bg-white"
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3 min-w-0">
                      <button
                        type="button"
                        onClick={() => void toggleItem(itemKey)}
                        aria-label={
                          isChecked
                            ? isHi ? `${doc.name} को लंबित चिह्नित करें` : `Mark ${doc.name} as pending`
                            : isHi ? `${doc.name} को तैयार चिह्नित करें` : `Mark ${doc.name} as prepared`
                        }
                        className="mt-0.5 text-slate-400 hover:text-[#1D4ED8] cursor-pointer shrink-0"
                      >
                        {isChecked ? (
                          <CheckSquare className="h-5 w-5 text-emerald-700" aria-hidden="true" />
                        ) : (
                          <Square className="h-5 w-5" aria-hidden="true" />
                        )}
                      </button>

                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs">
                          <span className="font-mono text-slate-500 tabular-nums">
                            {isHi ? `दस्तावेज ${idx + 1}` : `Doc ${idx + 1}`}
                          </span>
                          <span aria-hidden="true" className="text-slate-300">·</span>
                          <span className="font-semibold text-[#1D4ED8]">
                            {doc.categoryLabel}
                          </span>
                          <span aria-hidden="true" className="text-slate-300">·</span>
                          <span
                            className={`font-semibold ${
                              doc.mandatory ? "text-slate-900" : "text-slate-500"
                            }`}
                          >
                            {doc.mandatory
                              ? isHi ? "अनिवार्य दस्तावेज" : "Mandatory Document"
                              : isHi ? "शर्त लागू / लागू होने पर" : "Conditional / If Applicable"}
                          </span>
                          {isChecked && (
                            <>
                              <span aria-hidden="true" className="text-slate-300">·</span>
                              <span className="font-semibold text-emerald-800 inline-flex items-center gap-1">
                                <Check className="h-3 w-3" aria-hidden="true" />
                                <span>{isHi ? "तैयार एवं सत्यापित" : "Prepared & Ready"}</span>
                              </span>
                            </>
                          )}
                        </div>

                        <h3
                          className={`font-display text-base font-bold leading-snug ${
                            isChecked ? "text-emerald-950" : "text-[#0F2744]"
                          }`}
                        >
                          {doc.name}
                        </h3>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => void toggleItem(itemKey)}
                      className={`min-h-[36px] inline-flex items-center gap-1.5 rounded-lg border px-3 py-1 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer shrink-0 ${
                        isChecked
                          ? "border-emerald-300 bg-emerald-100/70 text-emerald-900"
                          : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                      }`}
                    >
                      {isChecked ? (
                        <>
                          <BookmarkCheck className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>{isHi ? "तैयार है" : "Prepared"}</span>
                        </>
                      ) : (
                        <span>{isHi ? "तैयार चिह्नित करें" : "Mark Prepared"}</span>
                      )}
                    </button>
                  </div>

                  {/* 5 Core Explanation Fields */}
                  <dl className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-3 border-t border-slate-100 text-xs">
                    <div>
                      <dt className="font-semibold text-slate-700 flex items-center gap-1.5">
                        <Info className="h-3.5 w-3.5 text-[#1D4ED8]" aria-hidden="true" />
                        <span>{isHi ? "यह क्यों आवश्यक है" : "Why It Is Required"}</span>
                      </dt>
                      <dd className="mt-1 text-slate-600 leading-relaxed">
                        {doc.whyRequired}
                      </dd>
                    </div>

                    <div>
                      <dt className="font-semibold text-slate-700 flex items-center gap-1.5">
                        <Landmark className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                        <span>{isHi ? "इसे कौन जारी करता है" : "Who Issues It"}</span>
                      </dt>
                      <dd className="mt-1 text-slate-600 leading-relaxed">
                        {doc.issuingAuthority}
                      </dd>
                    </div>

                    <div>
                      <dt className="font-semibold text-slate-700 flex items-center gap-1.5">
                        <MapPin className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                        <span>{isHi ? "इसे कहां से प्राप्त करें" : "Where to Obtain It"}</span>
                      </dt>
                      <dd className="mt-1 text-slate-600 leading-relaxed">
                        {doc.whereToObtain}
                      </dd>
                    </div>

                    <div>
                      <dt className="font-semibold text-slate-700 flex items-center gap-1.5">
                        <Clock className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                        <span>{isHi ? "क्या नवीनीकरण चाहिए" : "Whether It Needs Renewal"}</span>
                      </dt>
                      <dd className="mt-1 text-slate-600 leading-relaxed">
                        {doc.needsRenewal}
                      </dd>
                    </div>

                    <div className="md:col-span-2">
                      <dt className="font-semibold text-slate-700 flex items-center gap-1.5">
                        <ShieldCheck className="h-3.5 w-3.5 text-emerald-700" aria-hidden="true" />
                        <span>{isHi ? "आधिकारिक रूप से स्वीकृत विकल्प" : "Officially Accepted Alternatives"}</span>
                      </dt>
                      <dd className="mt-1 text-slate-600 leading-relaxed">
                        {doc.alternatives}
                      </dd>
                    </div>
                  </dl>
                </article>
              );
            })}
          </div>
        </section>
      )}

      {/* TAB 2: Step-by-Step Application Walkthrough (7 Steps) */}
      {activeTab === "walkthrough" && assistantData && (
        <section aria-labelledby="walkthrough-heading" className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2
                id="walkthrough-heading"
                className="font-display text-lg font-bold text-[#0F2744]"
              >
                {isHi
                  ? `${currentScheme?.name} के लिए आधिकारिक 7-चरणीय आवेदन गाइड`
                  : `Official Application Walkthrough for ${currentScheme?.name}`}
              </h2>
              <p className="text-xs text-slate-600">
                {isHi
                  ? "पात्रता सत्यापन से लेकर दस्तावेज तैयारी, आधिकारिक पोर्टल पर जमा करने और स्थिति ट्रैक करने तक इन 7 चरणों का पालन करें।"
                  : "Follow these 7 sequential stages from eligibility verification to document readiness, official submission, reference storage, and tracking."}
              </p>
            </div>
            <span className="text-xs font-mono tabular-nums text-slate-500">
              {isHi
                ? `${totalSteps} में से ${completedSteps} चरण पूर्ण`
                : `${completedSteps} of ${totalSteps} steps completed`}
            </span>
          </div>

          <div className="space-y-4">
            {assistantData.walkthroughSteps.map((step) => {
              const stepKey = `${currentScheme?.scheme_id}::step::${step.stepNumber}`;
              const isDone = Boolean(progress[stepKey]);

              return (
                <article
                  key={step.stepNumber}
                  className={`rounded-xl border p-5 space-y-3.5 transition-colors ${
                    isDone
                      ? "border-emerald-200 bg-emerald-50/30"
                      : "border-slate-200 bg-white"
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3 min-w-0">
                      <button
                        type="button"
                        onClick={() => void toggleItem(stepKey)}
                        aria-label={
                          isDone
                            ? isHi ? `चरण ${step.stepNumber} को अपूर्ण चिह्नित करें` : `Mark Step ${step.stepNumber} as incomplete`
                            : isHi ? `चरण ${step.stepNumber} को पूर्ण चिह्नित करें` : `Mark Step ${step.stepNumber} as completed`
                        }
                        className="mt-0.5 text-slate-400 hover:text-[#1D4ED8] cursor-pointer shrink-0"
                      >
                        {isDone ? (
                          <CheckCircle2 className="h-5 w-5 text-emerald-700" aria-hidden="true" />
                        ) : (
                          <Square className="h-5 w-5" aria-hidden="true" />
                        )}
                      </button>

                      <div>
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500">
                          <span className="font-mono font-bold text-[#1D4ED8]">
                            {isHi ? `चरण 0${step.stepNumber}` : `Stage 0${step.stepNumber}`}
                          </span>
                          <span aria-hidden="true" className="text-slate-300">·</span>
                          <span>{step.shortTitle}</span>
                          {isDone && (
                            <>
                              <span aria-hidden="true" className="text-slate-300">·</span>
                              <span className="font-semibold text-emerald-800">
                                {isHi ? "पूर्ण हुआ" : "Completed"}
                              </span>
                            </>
                          )}
                        </div>
                        <h3 className="font-display text-base font-bold text-[#0F2744] mt-0.5">
                          {step.title}
                        </h3>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => void toggleItem(stepKey)}
                      className={`min-h-[36px] inline-flex items-center gap-1.5 rounded-lg border px-3 py-1 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer shrink-0 ${
                        isDone
                          ? "border-emerald-300 bg-emerald-100/70 text-emerald-900"
                          : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                      }`}
                    >
                      {isDone
                        ? isHi ? "चरण पूर्ण" : "Step Completed"
                        : isHi ? "पूर्ण चिह्नित करें" : "Mark as Done"}
                    </button>
                  </div>

                  <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                    {step.description}
                  </p>

                  {/* Step Action Button */}
                  {step.actionLabel && step.actionHref && (
                    <div className="pt-1">
                      {step.actionIsExternal ? (
                        <a
                          href={step.actionHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-[#0F2744] px-4 py-2 text-xs font-semibold text-white hover:bg-[#16365D] transition-colors whitespace-nowrap"
                        >
                          <span>{step.actionLabel}</span>
                          <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                        </a>
                      ) : (
                        <Link
                          href={step.actionHref}
                          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-[#0F2744] px-4 py-2 text-xs font-semibold text-white hover:bg-[#16365D] transition-colors whitespace-nowrap"
                        >
                          <span>{step.actionLabel}</span>
                          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </Link>
                      )}
                    </div>
                  )}

                  {/* Special Interactive Sub-Section for Step 6 */}
                  {step.stepNumber === 6 && (
                    <div className="mt-3 rounded-lg border border-slate-200 bg-[#F7FAFC] p-4 space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-semibold text-[#0F2744]">
                          {isHi
                            ? `${currentScheme?.name} के लिए अपनी आधिकारिक आवेदन संदर्भ संख्या सुरक्षित रखें`
                            : `Store Your Official Application Reference for ${currentScheme?.name}`}
                        </p>
                        {appRefs[currentScheme?.scheme_id || ""] && (
                          <span className="text-[11px] text-slate-500 font-mono tabular-nums">
                            {isHi ? "सहेजा गया:" : "Saved on"} {appRefs[currentScheme?.scheme_id || ""].savedAt}
                          </span>
                        )}
                      </div>

                      <form onSubmit={handleSaveReference} className="space-y-3">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div>
                            <label
                              htmlFor="app-ref-number"
                              className="block text-[11px] font-medium text-slate-600 mb-1"
                            >
                              {assistantData.trackingMechanism.referenceIdentifierName}
                            </label>
                            <input
                              id="app-ref-number"
                              type="text"
                              value={currentRefNumber}
                              onChange={(e) => {
                                const val = e.target.value;
                                setEditedRefInputs((prev) => ({
                                  ...prev,
                                  [currentScheme?.scheme_id || ""]: {
                                    ref: val,
                                    notes: currentRefNotes,
                                  },
                                }));
                              }}
                              placeholder="e.g. WB/2026/1094857"
                              className="w-full min-h-[38px] rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-[#0F2744] focus:border-[#1D4ED8] focus:outline-none"
                            />
                          </div>

                          <div>
                            <label
                              htmlFor="app-ref-notes"
                              className="block text-[11px] font-medium text-slate-600 mb-1"
                            >
                              {isHi
                                ? "व्यक्तिगत टिप्पणी / काउंटर जमा तारीख"
                                : "Personal Notes / Counter Submission Date"}
                            </label>
                            <input
                              id="app-ref-notes"
                              type="text"
                              value={currentRefNotes}
                              onChange={(e) => {
                                const val = e.target.value;
                                setEditedRefInputs((prev) => ({
                                  ...prev,
                                  [currentScheme?.scheme_id || ""]: {
                                    ref: currentRefNumber,
                                    notes: val,
                                  },
                                }));
                              }}
                              placeholder={isHi ? "उदा. बारासात बीडीओ डेस्क पर जमा" : "e.g. Submitted at Barasat BDO desk"}
                              className="w-full min-h-[38px] rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-[#0F2744] focus:border-[#1D4ED8] focus:outline-none"
                            />
                          </div>
                        </div>

                        <div className="flex items-center gap-3">
                          <button
                            type="submit"
                            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-[#0F2744] px-4 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 transition-colors cursor-pointer"
                          >
                            <span>{isHi ? "संदर्भ आईडी सहेजें" : "Save Reference ID"}</span>
                          </button>
                          {refSaveSuccess && (
                            <span className="text-xs text-emerald-700 font-medium flex items-center gap-1">
                              <Check className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>{isHi ? "संदर्भ सुरक्षित सहेज लिया गया" : "Reference stored safely"}</span>
                            </span>
                          )}
                        </div>
                      </form>
                    </div>
                  )}

                  {/* Special Interactive Sub-Section for Step 7 */}
                  {step.stepNumber === 7 && (
                    <div className="mt-3 rounded-lg border border-slate-200 bg-[#F7FAFC] p-4 space-y-2 text-xs">
                      <p className="font-semibold text-[#0F2744] flex items-center gap-1.5">
                        <ShieldCheck className="h-4 w-4 text-[#1D4ED8]" aria-hidden="true" />
                        <span>{isHi ? "आधिकारिक ट्रैकिंग व्यवस्था" : "Official Tracking Mechanism"}</span>
                      </p>
                      <p className="text-slate-600 leading-relaxed">
                        {assistantData.trackingMechanism.instructions}
                      </p>
                      {assistantData.trackingMechanism.portalUrl && (
                        <div className="pt-1">
                          <a
                            href={assistantData.trackingMechanism.portalUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 font-semibold text-[#1D4ED8] hover:underline"
                          >
                            <span>
                              {isHi
                                ? `${assistantData.trackingMechanism.portalName} खोलें`
                                : `Open ${assistantData.trackingMechanism.portalName}`}
                            </span>
                            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                          </a>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Checkpoint Guidance & Common Pitfall */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-slate-100 text-xs">
                    <div>
                      <span className="font-semibold text-slate-700">
                        {isHi ? "तैयारी जांच बिंदु:" : "Preparation Checkpoint:"}
                      </span>{" "}
                      <span className="text-slate-600">{step.checkpointGuidance}</span>
                    </div>
                    <div>
                      <span className="font-semibold text-amber-800 flex items-center gap-1">
                        <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span>{isHi ? "बचने योग्य सामान्य त्रुटि:" : "Common Pitfall to Avoid:"}</span>
                      </span>{" "}
                      <span className="text-slate-600">{step.commonPitfall}</span>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
