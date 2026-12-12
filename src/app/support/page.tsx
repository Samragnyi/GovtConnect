"use client";

import React, { useEffect, useState } from "react";
import { HelpCircle, LifeBuoy, Send } from "lucide-react";
import type { FeedbackTicket, Scheme } from "@/lib/types";
import { useApp } from "@/components/AppProvider";

export default function SupportPage() {
  const { user, notify } = useApp();
  const [schemes, setSchemes] = useState<Scheme[]>([]);
  const [tickets, setTickets] = useState<FeedbackTicket[]>([]);
  const [ticketType, setTicketType] =
    useState<FeedbackTicket["ticket_type"]>("scheme_correction");
  const [schemeId, setSchemeId] = useState("");
  const [subject, setSubject] = useState("");
  const [description, setDescription] = useState("");
  const [contactEmail, setContactEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const paramScheme = params.get("scheme") || "";

    fetch("/api/schemes", { cache: "no-store" })
      .then((r) => r.json())
      .then((d: { schemes: Scheme[] }) => {
        setSchemes(d.schemes || []);
        if (paramScheme) setSchemeId(paramScheme);
      })
      .catch(() => {});

    if (user) {
      fetch("/api/feedback", { cache: "no-store" })
        .then((r) => r.json())
        .then((d: { tickets: FeedbackTicket[] }) => {
          setTickets(d.tickets || []);
          setContactEmail(user.email || "");
        })
        .catch(() => {});
    }
  }, [user]);

  async function submitTicket(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await fetch("/api/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ticket_type: ticketType,
          scheme_id: schemeId || null,
          subject,
          description,
          contact_email: contactEmail || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        notify(data.error || "Unable to submit report.", "error");
        return;
      }
      setSubject("");
      setDescription("");
      notify("Report submitted to the GovtConnect verification queue.", "success");
      if (user) {
        const tRes = await fetch("/api/feedback", { cache: "no-store" });
        if (tRes.ok) {
          const tData = (await tRes.json()) as { tickets: FeedbackTicket[] };
          setTickets(tData.tickets || []);
        }
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8 space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-[#0F2744] flex items-center gap-2.5">
          <LifeBuoy className="h-7 w-7 text-blue-700" />
          User Support, Feedback & Scheme Correction
        </h1>
        <p className="mt-1.5 text-sm text-slate-600 max-w-3xl">
          Help keep GovtConnect accurate. Report outdated benefit amounts, broken government URLs, missing district coverage, or ask for help using the platform.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <form
          onSubmit={submitTicket}
          className="lg:col-span-7 rounded-2xl border border-blue-100 bg-white p-6 shadow-sm space-y-4"
        >
          <h2 className="text-lg font-bold text-[#0F2744]">
            Submit Feedback or Correction Report
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="support-ticket-type"
                className="block text-xs font-semibold text-[#0F2744] mb-1"
              >
                Report Type
              </label>
              <select
                id="support-ticket-type"
                value={ticketType}
                onChange={(e) =>
                  setTicketType(e.target.value as FeedbackTicket["ticket_type"])
                }
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
              >
                <option value="scheme_correction">Scheme Rule / Data Correction</option>
                <option value="broken_link">Broken Official URL</option>
                <option value="support">Platform Help / Support</option>
                <option value="feedback">General Feedback</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="support-scheme-id"
                className="block text-xs font-semibold text-[#0F2744] mb-1"
              >
                Related Scheme (optional)
              </label>
              <select
                id="support-scheme-id"
                value={schemeId}
                onChange={(e) => setSchemeId(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
              >
                <option value="">None / General</option>
                {schemes.map((s) => (
                  <option key={s.scheme_id} value={s.scheme_id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label
              htmlFor="support-subject"
              className="block text-xs font-semibold text-[#0F2744] mb-1"
            >
              Subject
            </label>
            <input
              id="support-subject"
              type="text"
              required
              minLength={3}
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="Brief summary of the correction or question"
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label
              htmlFor="support-description"
              className="block text-xs font-semibold text-[#0F2744] mb-1"
            >
              Details (include official circular reference if reporting a scheme update)
            </label>
            <textarea
              id="support-description"
              required
              minLength={10}
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe what needs attention..."
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label
              htmlFor="support-email"
              className="block text-xs font-semibold text-[#0F2744] mb-1"
            >
              Contact Email (optional)
            </label>
            <input
              id="support-email"
              type="email"
              value={contactEmail}
              onChange={(e) => setContactEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center gap-2 rounded-xl bg-[#1D4ED8] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#1E40AF] cursor-pointer"
          >
            <Send className="h-4 w-4" />
            {submitting ? "Submitting..." : "Submit Report"}
          </button>
        </form>

        <aside className="lg:col-span-5 space-y-5">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-3">
            <h2 className="text-base font-bold text-[#0F2744] flex items-center gap-2">
              <HelpCircle className="h-5 w-5 text-blue-700" />
              Frequently Asked Questions
            </h2>
            <div className="space-y-3 text-xs text-slate-600 leading-relaxed">
              <div>
                <p className="font-semibold text-[#0F2744]">
                  Is GovtConnect an official government website?
                </p>
                <p className="mt-0.5">
                  No. GovtConnect is an independent discovery & preparation service. All final applications happen on official government portals or local facilitation centres.
                </p>
              </div>
              <div>
                <p className="font-semibold text-[#0F2744]">
                  Do I need an Aadhaar number to browse or check eligibility?
                </p>
                <p className="mt-0.5">
                  No. You never need to enter Aadhaar, PAN, OTPs, or banking credentials on GovtConnect.
                </p>
              </div>
              <div>
                <p className="font-semibold text-[#0F2744]">
                  Why are some schemes labeled Demonstration Sample or Unverified?
                </p>
                <p className="mt-0.5">
                  To protect citizen trust, GovtConnect never fabricates live government API confirmations. Every entry states its verification status and last review date transparently.
                </p>
              </div>
            </div>
          </div>

          {user && tickets.length > 0 && (
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-3">
              <h3 className="text-sm font-bold text-[#0F2744]">
                Your Submitted Tickets ({tickets.length})
              </h3>
              <div className="space-y-2">
                {tickets.map((t) => (
                  <div
                    key={t.id}
                    className="rounded-xl border border-slate-200 bg-[#F8FBFF] p-3 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-[#0F2744]">
                        {t.subject}
                      </span>
                      <span className="rounded-full bg-blue-100 px-2 py-0.5 text-[10px] font-semibold uppercase text-blue-800">
                        {t.status}
                      </span>
                    </div>
                    {t.resolution_note && (
                      <p className="mt-1 text-emerald-800">
                        Resolution: {t.resolution_note}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
